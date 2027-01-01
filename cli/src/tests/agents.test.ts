import { describe, it } from 'node:test';
import assert from 'node:assert';
import path from 'node:path';
import { resolveAgentDir, listSupportedAgents } from '../agents';

describe('agents', () => {
  it('returns default agent directory when no agent is specified', () => {
    const dir = resolveAgentDir();
    assert.ok(dir.includes('.agents'));
  });

  it('resolves known agents', () => {
    const dir = resolveAgentDir('claude');
    assert.ok(dir.includes('.claude'));
  });

  it('throws for unknown agents', () => {
    assert.throws(() => resolveAgentDir('unknown'), /Unknown agent/);
  });

  it('lists supported agents', () => {
    const agents = listSupportedAgents();
    assert.ok(agents.length > 0);
    assert.ok(agents.some((a: { id: string }) => a.id === 'kimi'));
    assert.ok(agents.some((a: { id: string }) => a.id === 'opencode'));
  });

  it('includes opencode with its skill directory and old plugin path', () => {
    const opencode = listSupportedAgents().find((a) => a.id === 'opencode');
    assert.ok(opencode);
    assert.ok(opencode.skillsDir.includes(path.join('.config', 'opencode', 'skills')));
    assert.strictEqual(opencode.legacyHooks?.format, 'plugin');
    assert.ok(opencode.legacyHooks.configPath.endsWith(path.join('plugins', 'crewloop.js')));
  });
});
