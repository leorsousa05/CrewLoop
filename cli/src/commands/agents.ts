import type { CliOptions, CommandContext } from '../args';
import { listSupportedAgents } from '../agents';
import { displayPath } from '../output';

export function runAgents(_options: CliOptions, context: CommandContext): number {
  const rows = [
    { id: 'agent', skillsDir: 'skills dir' },
    ...listSupportedAgents().map((agent) => ({ id: agent.id, skillsDir: displayPath(agent.skillsDir) })),
  ];
  const idWidth = Math.max(...rows.map((row) => row.id.length));

  for (const row of rows) {
    context.stdout(`${row.id.padEnd(idWidth)}  ${row.skillsDir}`);
  }

  return 0;
}
