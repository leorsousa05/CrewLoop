import path from 'node:path';
import os from 'node:os';

export type LegacyHookFormat = 'toml' | 'json' | 'plugin';

/** Where CrewLoop <= 0.23 wrote dashboard hooks, so they can be removed. */
export interface LegacyHookConfig {
  configPath: string;
  format: LegacyHookFormat;
}

export interface AgentConfig {
  id: string;
  skillsDir: string;
  legacyHooks?: LegacyHookConfig;
}

const SUPPORTED_AGENTS: AgentConfig[] = [
  {
    id: 'kimi',
    skillsDir: path.join(os.homedir(), '.agents', 'skills'),
    legacyHooks: { configPath: path.join(os.homedir(), '.kimi-code', 'config.toml'), format: 'toml' },
  },
  {
    id: 'claude',
    skillsDir: path.join(os.homedir(), '.claude', 'skills'),
    legacyHooks: { configPath: path.join(os.homedir(), '.claude', 'settings.json'), format: 'json' },
  },
  {
    id: 'codex',
    skillsDir: path.join(os.homedir(), '.codex', 'skills'),
    legacyHooks: { configPath: path.join(os.homedir(), '.codex', 'hooks.json'), format: 'json' },
  },
  {
    id: 'agy',
    skillsDir: path.join(os.homedir(), '.agy', 'skills'),
    legacyHooks: { configPath: path.join(os.homedir(), '.gemini', 'config', 'hooks.json'), format: 'json' },
  },
  {
    id: 'opencode',
    skillsDir: path.join(os.homedir(), '.config', 'opencode', 'skills'),
    legacyHooks: { configPath: path.join(os.homedir(), '.config', 'opencode', 'plugins', 'crewloop.js'), format: 'plugin' },
  },
  {
    id: 'cursor',
    skillsDir: path.join(os.homedir(), '.cursor', 'rules'),
  },
  {
    id: 'windsurf',
    skillsDir: path.join(os.homedir(), '.windsurf', 'rules'),
  },
];

export function listSupportedAgents(): AgentConfig[] {
  return SUPPORTED_AGENTS.map((a) => ({ ...a }));
}

export function resolveAgentDir(agentId?: string): string {
  if (!agentId) {
    return SUPPORTED_AGENTS[0].skillsDir;
  }

  const agent = SUPPORTED_AGENTS.find((a) => a.id === agentId);
  if (!agent) {
    const known = SUPPORTED_AGENTS.map((a) => a.id).join(', ');
    throw new Error(`Unknown agent "${agentId}". Supported agents: ${known}`);
  }

  return agent.skillsDir;
}
