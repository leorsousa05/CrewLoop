import { describe, it } from 'node:test';
import assert from 'node:assert';
import { getHelpTopic, listHelpTopics, printCommandHelp, printHelp } from '../help';

const COMMANDS = ['install', 'list', 'agents', 'doctor', 'validate-specs', 'version', 'help'] as const;

describe('help', () => {
  it('top-level help lists every command', () => {
    const help = printHelp();
    for (const command of COMMANDS) {
      assert.ok(help.includes(command), `help should include ${command}`);
    }
  });

  it('top-level help explains the hook cleanup on upgrade', () => {
    const help = printHelp();
    assert.ok(help.includes('Upgrading:'));
    assert.ok(help.includes('Examples:'));
  });

  it('top-level examples include new commands', () => {
    const help = printHelp();
    assert.ok(help.includes('crewloop agents'));
    assert.ok(help.includes('crewloop doctor'));
    assert.ok(help.includes('crewloop install --dry-run'));
    assert.ok(help.includes('crewloop --version'));
    assert.ok(help.includes('crewloop install --skill crewloop-plan --skill crewloop-code'));
  });

  it('has a help topic for every public command', () => {
    const topics = listHelpTopics();
    assert.strictEqual(topics.length, COMMANDS.length);
    for (const command of COMMANDS) {
      assert.ok(getHelpTopic(command));
      assert.ok(printCommandHelp(command).includes('crewloop'));
    }
  });

  it('install help documents all install options', () => {
    const help = printHelp('install');
    for (const flag of ['--target', '--skill', '--agent', '--symlink', '--force', '--dry-run', '--verbose']) {
      assert.ok(help.includes(flag), `install help should include ${flag}`);
    }
  });

  it('install help documents skill-vs-agent examples', () => {
    const help = printHelp('install');
    assert.ok(help.includes('crewloop install --skill crewloop-plan --skill crewloop-code'));
    assert.ok(help.includes('crewloop install --agent claude --force'));
  });

  it('validate-specs help documents its flags and an example', () => {
    const help = printHelp('validate-specs');
    for (const flag of ['--root', '--changed', '--json']) {
      assert.ok(help.includes(flag), `validate-specs help should include ${flag}`);
    }
    assert.ok(help.includes('crewloop validate-specs --changed'));
    assert.ok(printHelp().includes('crewloop validate-specs --changed'));
  });

  it('does not include unplanned commands', () => {
    // validate-specs is planned by spec-064; other validation commands are not.
    const help = printHelp();
    const commandLines = help.split('Upgrading:')[0];
    assert.ok(!/^\s+validate\s/m.test(commandLines));
    assert.ok(!help.includes('uninstall'));
  });
});
