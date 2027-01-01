import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { removeLegacyHooks } from '../legacy-hooks';

describe('legacy hook removal', () => {
  let home: string;

  beforeEach(() => {
    home = fs.mkdtempSync(path.join(os.tmpdir(), 'crewloop-hooks-'));
  });

  afterEach(() => {
    fs.rmSync(home, { recursive: true, force: true });
  });

  function write(relative: string, content: string): string {
    const file = path.join(home, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
    return file;
  }

  function read(file: string): string {
    return fs.readFileSync(file, 'utf8');
  }

  const shim = { type: 'command', command: 'crewloop-shim claude --default-skill crewloop-plan' };
  const own = { type: 'command', command: 'my-linter' };

  it('removes shim hooks from JSON and keeps the user\'s own', () => {
    const file = write('.claude/settings.json', JSON.stringify({
      theme: 'dark',
      hooks: {
        PreToolUse: [{ matcher: '*', hooks: [shim] }, { matcher: 'Bash', hooks: [own, shim] }],
        SessionStart: [{ matcher: '*', hooks: [shim] }],
      },
    }));

    const result = removeLegacyHooks({ homeDir: home }).find((r) => r.agent === 'claude');

    assert.strictEqual(result?.status, 'removed');
    assert.ok(result.backupPath && fs.existsSync(result.backupPath));
    assert.deepStrictEqual(JSON.parse(read(file)), {
      theme: 'dark',
      hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [own] }] },
    });
  });

  it('removes shim blocks from Kimi TOML and keeps other tables', () => {
    const file = write('.kimi-code/config.toml', [
      'model = "k2"',
      '',
      '[[hooks]]',
      'event = "PreToolUse"',
      'command = "crewloop-shim kimi"',
      '',
      '[[hooks]]',
      'event = "Stop"',
      'command = "notify"',
      '',
      '[ui]',
      'theme = "dark"',
    ].join('\n'));

    removeLegacyHooks({ homeDir: home });

    const content = read(file);
    assert.ok(!content.includes('crewloop-shim'));
    for (const kept of ['model = "k2"', 'command = "notify"', '[ui]', 'theme = "dark"']) {
      assert.ok(content.includes(kept), `should keep ${kept}`);
    }
  });

  it('deletes the generated OpenCode plugin but not a hand-written file', () => {
    const generated = write('.config/opencode/plugins/crewloop.js', '// CREWLOOP-PLUGIN v1\n');
    removeLegacyHooks({ homeDir: home });
    assert.ok(!fs.existsSync(generated));

    const handWritten = write('.config/opencode/plugins/crewloop.js', 'export const Mine = 1;\n');
    removeLegacyHooks({ homeDir: home });
    assert.ok(fs.existsSync(handWritten));
  });

  it('changes nothing on a dry run', () => {
    const content = JSON.stringify({ crewloop: { PreToolUse: [{ hooks: [shim] }] } });
    const file = write('.gemini/config/hooks.json', content);

    const result = removeLegacyHooks({ homeDir: home, dryRun: true }).find((r) => r.status === 'removed');

    assert.strictEqual(result?.agent, 'agy');
    assert.strictEqual(read(file), content);
    assert.strictEqual(fs.readdirSync(path.dirname(file)).length, 1);
  });

  it('reports malformed JSON that mentions the shim and leaves it alone', () => {
    const file = write('.codex/hooks.json', '{ crewloop-shim');
    const result = removeLegacyHooks({ homeDir: home }).find((r) => r.agent === 'codex');
    assert.strictEqual(result?.status, 'error');
    assert.strictEqual(read(file), '{ crewloop-shim');
  });
});
