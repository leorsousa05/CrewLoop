import path from 'node:path';
import type { CliOptions, CommandContext } from '../args';
import { resolveSkills } from '../resolver';
import { resolveAgentDir } from '../agents';
import { installSkills } from '../installer';
import { installAgents } from '../agent-renderer';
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

/** Agents exist for Claude Code only so far; a custom target gets skills alone. */
function installRoleAgents(options: CliOptions, context: CommandContext, targetDir: string): number {
  if (options.agent !== 'claude' || options.target) return 0;
  // A partial team breaks the loop.
  if (options.skills?.length) return 0;
  try {
    const { installed, skipped } = installAgents(context.packageRoot, targetDir, options.dryRun);
    if (installed.length > 0) {
      const verb = options.dryRun ? 'dry-run: would install' : 'installed';
      context.stdout(`${verb} ${pluralize(installed.length, 'agent')} and the crewloop skill`);
    }
    for (const file of skipped) {
      context.stdout(`skipped agent: ${displayPath(file)} was not created by crewloop`);
    }
    return 0;
  } catch (error) {
    context.stderr(`error: ${error instanceof Error ? error.message : String(error)}`);
    return 1;
  }
}

export async function runInstall(
  options: CliOptions,
  context: CommandContext,
  removeHooksFn: typeof removeLegacyHooks = removeLegacyHooks
): Promise<number> {
  const { stdout, stderr } = context;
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

    const agents = installRoleAgents(options, context, targetDir);
    return reportLegacyHooks(removeHooksFn({ dryRun: true }), options, context) || agents;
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

  const agents = installRoleAgents(options, context, targetDir);
  return reportLegacyHooks(removeHooksFn(), options, context) || agents;
}
