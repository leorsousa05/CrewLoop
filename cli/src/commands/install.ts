import fs from 'node:fs';
import path from 'node:path';
import type { CliOptions, CommandContext } from '../args';
import { resolveSkills } from '../resolver';
import { resolveAgentDir } from '../agents';
import { installSkills } from '../installer';
import { installAgents, type AgentHost } from '../agent-renderer';
import { removeLegacyHooks, type LegacyHookResult } from '../legacy-hooks';
import { displayPath, pluralize } from '../output';

function reportLegacyHooks(
  results: LegacyHookResult[],
  options: CliOptions,
  context: CommandContext
): number {
  const removed = results.filter((r) => r.status === 'removed');
  const errors = results.filter((r) => r.status === 'error');

  if (removed.length > 0) {
    const verb = options.dryRun ? 'dry-run: would remove' : 'removed';
    context.stdout(`${verb} old dashboard hooks from ${pluralize(removed.length, 'agent')}`);
    if (options.verbose) {
      for (const result of removed) {
        context.stdout(`hook: ${result.agent} ${displayPath(result.configPath)}`);
      }
    }
  }
  for (const result of errors) {
    context.stderr(`error: ${result.agent}: ${result.error?.message ?? 'unknown error'}`);
  }

  return errors.length > 0 ? 1 : 0;
}

/** Role skills from an earlier install. The main chat would play the roles itself if they stayed. */
function findRoleSkills(skillsDir: string): string[] {
  const roleFrontmatter = /^\uFEFF?---\r?\n(?:(?!---)[^\n]*\n)*?name:\s*["']?crewloop:/;
  if (!fs.existsSync(skillsDir)) return [];
  // Every `crewloop-*` folder, so roles retired since that install are found too.
  return fs.readdirSync(skillsDir).filter((name) => {
    const file = path.join(skillsDir, name, 'SKILL.md');
    return name.startsWith('crewloop-') && fs.existsSync(file) && roleFrontmatter.test(fs.readFileSync(file, 'utf8'));
  });
}

/** Moves the folders beside the real skills directory: same drive, and outside what hosts load. */
export function backUpRoleSkills(context: CommandContext, skillsDir: string, names: string[], dryRun?: boolean): number {
  const backup = path.join(path.dirname(fs.realpathSync(skillsDir)), `crewloop-backup-${Date.now()}`);
  let moved = 0;
  try {
    if (!dryRun) {
      fs.mkdirSync(backup);
      for (const name of names) {
        fs.renameSync(path.join(skillsDir, name), path.join(backup, name));
        moved += 1;
      }
    }
  } catch (error) {
    context.stderr(`error: moved ${moved} of ${names.length} old role skills to ${displayPath(backup)}`);
    context.stderr(`${error instanceof Error ? error.message : String(error)}. Close what uses them and run again.`);
    return 1;
  }
  const verb = dryRun ? 'dry-run: would move' : 'moved';
  context.stdout(`${verb} ${pluralize(names.length, 'old role skill')} to ${displayPath(backup)}`);
  return 0;
}

/** OpenCode also loads skills from these folders; they belong to other tools, so they are only reported. */
function warnSharedRoleSkills(context: CommandContext): void {
  for (const dir of [resolveAgentDir('claude'), resolveAgentDir('kimi')]) {
    if (findRoleSkills(dir).length > 0) {
      context.stderr(`warning: OpenCode also reads ${displayPath(dir)}, whose old role skills compete with the crewloop skill`);
    }
  }
}

/** These hosts get the orchestrator and agents only (ADR 011); a partial team breaks the loop. */
function installTeam(host: AgentHost, options: CliOptions, context: CommandContext): number {
  const { stdout, stderr } = context;
  if (options.skills?.length || options.symlink) {
    stderr(`error: --skill and --symlink are not supported for ${host}: agents are generated as a full team`);
    return 1;
  }

  const skillsDir = resolveAgentDir(host);
  const old = findRoleSkills(skillsDir);
  if (old.length > 0 && fs.realpathSync(skillsDir) !== path.resolve(skillsDir)) {
    stderr(`warning: ${displayPath(skillsDir)} is a link to ${fs.realpathSync(skillsDir)}; other tools reading it lose the old role skills too`);
  }
  if (old.length > 0 && !options.force) {
    stderr(`error: ${pluralize(old.length, 'old role skill')} in ${displayPath(skillsDir)}; nothing changed`);
    stderr('Run again with --force to move them to a backup and install the agents.');
    return 1;
  }

  // Preflight: install the whole team or nothing.
  let result = installAgents(context.packageRoot, skillsDir, true, host);
  const blocked = result.skipped.length > 0;
  if (!blocked && !options.dryRun) result = installAgents(context.packageRoot, skillsDir, false, host);

  for (const file of result.skipped) {
    stdout(`skipped agent: ${displayPath(file)} was not created by crewloop`);
  }
  if (blocked) {
    stderr('error: nothing changed; move the files above, then run again');
    return 1;
  }

  const prefix = options.dryRun ? 'dry-run: would install' : 'installed';
  if (result.installed.length > 0) {
    stdout(`${prefix} ${pluralize(result.installed.length, 'agent')} and the crewloop skill`);
  }
  if (host === 'opencode') warnSharedRoleSkills(context);
  return old.length > 0 ? backUpRoleSkills(context, skillsDir, old, options.dryRun) : 0;
}

export async function runInstall(
  options: CliOptions,
  context: CommandContext,
  removeHooksFn: typeof removeLegacyHooks = removeLegacyHooks
): Promise<number> {
  const { stdout, stderr } = context;

  if ((options.agent === 'claude' || options.agent === 'opencode') && !options.target) {
    const status = installTeam(options.agent, options, context);
    // A refused or failed install leaves everything else alone too.
    if (status !== 0) return status;
    return reportLegacyHooks(removeHooksFn({ dryRun: options.dryRun }), options, context);
  }

  const skills = resolveSkills(context.packageRoot, options.skills);

  if (skills.length === 0) {
    stderr('error: no matching skills found');
    return 1;
  }

  const sharedRoot = path.join(context.packageRoot, 'skills', '_shared');
  const targetDir = options.target || resolveAgentDir(options.agent);

  if (options.dryRun) {
    const preview = installSkills(
      skills,
      targetDir,
      {
        target: options.target,
        skills: options.skills,
        agent: options.agent,
        symlink: options.symlink,
        force: options.force,
        dryRun: true,
      },
      sharedRoot
    );

    stdout(`dry-run: would install ${pluralize(preview.installed.length, 'skill')} to ${targetDir}`);
    if (preview.skipped.length > 0) {
      stdout(`dry-run: would skip ${pluralize(preview.skipped.length, 'existing skill')}`);
    }
    if (options.verbose) {
      for (const name of preview.installed) stdout(`+ ${name}`);
      for (const name of preview.skipped) stdout(`- ${name} (existing)`);
    }

    return reportLegacyHooks(removeHooksFn({ dryRun: true }), options, context);
  }

  const result = installSkills(
    skills,
    targetDir,
    {
      target: options.target,
      skills: options.skills,
      agent: options.agent,
      symlink: options.symlink,
      force: options.force,
      dryRun: false,
    },
    sharedRoot
  );

  stdout(`installed ${pluralize(result.installed.length, 'skill')} to ${targetDir}`);
  if (options.verbose) {
    for (const name of result.installed) stdout(`+ ${name}`);
    for (const name of result.skipped) stdout(`- ${name} (existing)`);
  }
  if (result.skipped.length > 0) {
    stdout(`skipped ${pluralize(result.skipped.length, 'existing skill')} (use --force to overwrite)`);
  }

  if (result.errors.length > 0) {
    for (const error of result.errors) {
      stderr(`error: ${error.message}`);
    }
    return 1;
  }

  return reportLegacyHooks(removeHooksFn(), options, context);
}
