import { it } from 'node:test';
import assert from 'node:assert';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

it('crewloop-shim swallows its input and exits cleanly', () => {
  const bin = path.resolve(__dirname, '../../bin/crewloop-shim.js');
  const result = spawnSync(process.execPath, [bin, 'claude'], { input: 'x'.repeat(1 << 20), encoding: 'utf8' });

  assert.strictEqual(result.error, undefined);
  assert.strictEqual(result.status, 0);
  assert.strictEqual(result.stdout, '');
});
