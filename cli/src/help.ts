import type { CommandName } from './args';

export interface HelpTopic {
  name: CommandName;
  usage: string;
  summary: string;
  options: string[];
  examples: string[];
}

const HELP_TOPICS: HelpTopic[] = [
  {
    name: 'install',
    usage: 'crewloop install [options]',
    summary: 'Install CrewLoop skills (and remove old dashboard hooks).',
    options: [
      '  --target <dir>       Install to a custom directory',
      '  --skill <name>       Install only a specific skill (repeatable)',
      '  --agent <agent>      Target agent convention (kimi, claude, codex, agy, opencode, cursor, windsurf)',
      '  --symlink            Link skill payloads inside a safe installed wrapper',
      '  --force              Overwrite existing skills; claude, opencode: move old role skills to a backup',
      '  --dry-run            Print actions without installing',
      '  --verbose            Show per-skill and per-hook details',
    ],
    examples: [
      '  crewloop install',
      '  crewloop install --skill crewloop-plan --skill crewloop-code',
      '  crewloop install --agent claude --force',
      '  crewloop install --dry-run --verbose',
    ],
  },
  {
    name: 'list',
    usage: 'crewloop list',
    summary: 'List available skills',
    options: [],
    examples: ['  crewloop list'],
  },
  {
    name: 'agents',
    usage: 'crewloop agents',
    summary: 'List supported agents and their skill directories',
    options: [],
    examples: ['  crewloop agents'],
  },
  {
    name: 'doctor',
    usage: 'crewloop doctor',
    summary: 'Diagnose the package and leftover dashboard hooks (read-only)',
    options: [],
    examples: ['  crewloop doctor'],
  },
  {
    name: 'validate-specs',
    usage: 'crewloop validate-specs [--root <dir>] [--changed <path>]... [--json]',
    summary: 'Validate the specs/ tree against CrewLoop spec conventions (read-only)',
    options: [
      '  --root <dir>         Project root containing specs/ (default: current directory)',
      '  --changed <path>     Only errors in these files fail (repeatable); others become warnings',
      '  --json               Print a JSON report',
    ],
    examples: [
      '  crewloop validate-specs',
      '  crewloop validate-specs --changed specs/features/01-cli/spec-001-example.md',
      '  crewloop validate-specs --json',
    ],
  },
  {
    name: 'version',
    usage: 'crewloop version',
    summary: 'Show version',
    options: [],
    examples: ['  crewloop version', '  crewloop --version'],
  },
  {
    name: 'help',
    usage: 'crewloop help [command]',
    summary: 'Show help for all commands or one command',
    options: [],
    examples: ['  crewloop help', '  crewloop help install'],
  },
];

export function listHelpTopics(): HelpTopic[] {
  return HELP_TOPICS.map((topic) => ({ ...topic }));
}

export function getHelpTopic(name: CommandName): HelpTopic {
  const topic = HELP_TOPICS.find((t) => t.name === name);
  if (!topic) {
    throw new Error(`No help topic for command "${name}"`);
  }
  return topic;
}

export function printCommandHelp(topic: CommandName): string {
  const { usage, summary, options, examples } = getHelpTopic(topic);
  const sections = [usage, '', summary];
  if (options.length > 0) {
    sections.push('', 'Options:', ...options);
  }
  if (examples.length > 0) {
    sections.push('', 'Examples:', ...examples);
  }
  return `${sections.join('\n')}\n`;
}

export function printHelp(topic?: CommandName): string {
  if (topic) {
    return printCommandHelp(topic);
  }

  return `crewloop <command> [options]

Commands:
  install              Install CrewLoop skills
  list                 List available skills
  agents               List supported agents and skill directories
  doctor               Diagnose the package and leftover dashboard hooks
  validate-specs       Validate the specs/ tree (read-only)
  version              Show version
  help                 Show this help message

Upgrading:
  Older versions registered agent hooks for a dashboard that no longer exists.
  "crewloop install" removes those hooks and keeps a backup of each changed file.

Options:
  --target <dir>       Install to a custom directory
  --skill <name>       Install only a specific skill (repeatable)
  --agent <agent>      Target agent convention (kimi, claude, codex, agy, opencode, cursor, windsurf)
  --symlink            Link skill payloads inside a safe installed wrapper
  --force              Overwrite existing skills; claude, opencode: move old role skills to a backup
  --dry-run            Print actions without installing
  --verbose            Show per-skill and per-hook details
  -v, --version        Show version
  -h, --help           Show help

Examples:
  crewloop install
  crewloop install --skill crewloop-plan --skill crewloop-code
  crewloop install --agent claude --force
  crewloop install --dry-run
  crewloop list
  crewloop agents
  crewloop doctor
  crewloop validate-specs --changed specs/features/01-cli/spec-001-example.md
  crewloop --version
`;
}
