import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { CliOptions, CommandContext } from '../args';
import { runList } from '../commands/list';
import { runAgents } from '../commands/agents';
import { runDoctor, runDoctorCommand } from '../commands/doctor';
import { runInstall } from '../commands/install';

function createPackageRoot(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'crewloop-cli-test-'));
  const skills = [
    { name: 'crewloop-plan', description: 'Creates specs and plans' },
    { name: 'crewloop-code', description: 'Implements and tests software' },
  ];
  for (const skill of skills) {
    const dir = path.join(root, 'skills', skill.name);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'SKILL.md'),
      `---\nname: ${skill.name.replace('-', ':')}\ndescription: ${skill.description}\n---\n# ${skill.name}\n`
    );
  }
  return root;
}

function collect(): { lines: string[]; errors: string[]; context: (root: string) => CommandContext } {
  const lines: string[] = [];
  const errors: string[] = [];
  return {
    lines,
    errors,
    context: (root: string) => ({
      packageRoot: root,
      stdout: (line: string) => lines.push(line),
      stderr: (line: string) => errors.push(line),
    }),
  };
}

describe('commands', () => {
  let root: string;
  let cleanupDirs: string[];

  beforeEach(() => {
    root = createPackageRoot();
    cleanupDirs = [root];
  });

  afterEach(() => {
    for (const dir of cleanupDirs) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    cleanupDirs = [];
  });

  it('list prints aligned rows without a decorative heading', () => {
    const { lines, context } = collect();
    const code = runList({ command: 'list' }, context(root));
    assert.strictEqual(code, 0);
    assert.strictEqual(lines.length, 2);
    assert.ok(lines[0].startsWith('crewloop-code'));
    assert.ok(lines[0].includes('  Implements and tests software'));
    assert.ok(lines[1].startsWith('crewloop-plan'));
    assert.ok(lines[1].includes('  Creates specs and plans'));
    assert.ok(!lines.some((line) => line.includes('Available CrewLoop skills')));
  });

  it('list truncates long descriptions to the terminal width', () => {
    const longRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'crewloop-cli-test-'));
    cleanupDirs.push(longRoot);
    const dir = path.join(longRoot, 'skills', 'verbose-skill');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'SKILL.md'),
      `---\nname: verbose-skill\ndescription: ${'x'.repeat(200)}\n---\n# verbose-skill\n`
    );

    const { lines, context } = collect();
    const code = runList({ command: 'list' }, context(longRoot), 60);
    assert.strictEqual(code, 0);
    assert.strictEqual(lines.length, 1);
    assert.strictEqual(lines[0].length, 60);
    assert.ok(lines[0].endsWith('…'));
    assert.ok(lines[0].startsWith('verbose-skill  '));
  });

  it('agents prints every supported agent and its skill directory', () => {
    const { lines, context } = collect();
    const code = runAgents({ command: 'agents' }, context(root));
    assert.strictEqual(code, 0);
    assert.ok(lines[0].includes('agent'));
    for (const id of ['kimi', 'claude', 'codex', 'agy', 'opencode', 'cursor', 'windsurf']) {
      assert.ok(lines.some((line) => line.startsWith(id)), `agents should list ${id}`);
    }
  });

  function createHome(withOldHook = false): string {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), 'crewloop-home-'));
    cleanupDirs.push(home);
    if (withOldHook) {
      const config = path.join(home, '.claude', 'settings.json');
      fs.mkdirSync(path.dirname(config), { recursive: true });
      fs.writeFileSync(
        config,
        JSON.stringify({ hooks: { PreToolUse: [{ hooks: [{ command: 'crewloop-shim claude' }] }] } })
      );
    }
    return home;
  }

  it('doctor routes error findings to stderr and warnings to stdout', () => {
    const lines: string[] = [];
    const errors: string[] = [];
    const code = runDoctorCommand(
      { command: 'doctor' },
      (line) => lines.push(line),
      (line) => errors.push(line),
      () => {
        throw new Error('no root');
      },
      createHome(true)
    );
    assert.strictEqual(code, 1);
    assert.deepStrictEqual(errors, ['error package root: no root']);
    assert.deepStrictEqual(lines, ['warn hooks: claude still has old dashboard hooks (run: crewloop install)']);
  });

  it('doctor passes on a clean machine', () => {
    const report = runDoctor({ packageRoot: root, homeDir: createHome() });
    assert.strictEqual(report.exitCode, 0);
    assert.deepStrictEqual(report.checks.map((c) => c.label), ['package root', 'skills']);
  });

  it('install prints a summary', async () => {
    const target = path.join(root, 'target');
    const { lines, errors, context } = collect();
    const code = await runInstall({ command: 'install', target }, context(root), () => []);
    assert.strictEqual(code, 0);
    assert.deepStrictEqual(errors, []);
    assert.deepStrictEqual(lines, [`installed 2 skills to ${target}`]);
  });

  it('install --verbose includes per-skill detail', async () => {
    const target = path.join(root, 'target');
    const { lines, context } = collect();
    const code = await runInstall({ command: 'install', target, verbose: true }, context(root), () => []);
    assert.strictEqual(code, 0);
    assert.ok(lines.includes('+ crewloop-plan'));
    assert.ok(lines.includes('+ crewloop-code'));
  });

  it('install --dry-run does not write and previews hook cleanup', async () => {
    const target = path.join(root, 'target-dry');
    const { lines, context } = collect();
    const code = await runInstall({ command: 'install', target, dryRun: true }, context(root), (options) => {
      assert.strictEqual(options?.dryRun, true);
      return [{ agent: 'claude', status: 'removed', configPath: '/tmp/settings.json' }];
    });
    assert.strictEqual(code, 0);
    assert.deepStrictEqual(lines, [
      `dry-run: would install 2 skills to ${target}`,
      'dry-run: would remove old dashboard hooks from 1 agent',
    ]);
    assert.ok(!fs.existsSync(target));
  });

  it('install reports skipped existing skills with --force hint', async () => {
    const target = path.join(root, 'target');
    fs.mkdirSync(path.join(target, 'crewloop-plan'), { recursive: true });
    const { lines, context } = collect();
    const code = await runInstall({ command: 'install', target }, context(root), () => []);
    assert.strictEqual(code, 0);
    assert.ok(lines.includes('installed 1 skill to ' + target));
    assert.ok(lines.includes('skipped 1 existing skill (use --force to overwrite)'));
  });

  it('install fails and reports hook cleanup errors', async () => {
    const target = path.join(root, 'target');
    const { errors, context } = collect();
    const code = await runInstall({ command: 'install', target }, context(root), () => [
      { agent: 'claude', status: 'error', configPath: '/tmp/x', error: new Error('permission denied') },
    ]);
    assert.strictEqual(code, 1);
    assert.deepStrictEqual(errors, ['error: claude: permission denied']);
  });

  it('install fails when no skills match', async () => {
    const { errors, context } = collect();
    const code = await runInstall(
      { command: 'install', target: path.join(root, 't'), skills: ['missing'] },
      context(root)
    );
    assert.strictEqual(code, 1);
    assert.deepStrictEqual(errors, ['error: no matching skills found']);
  });
});
