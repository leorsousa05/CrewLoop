/**
 * CrewLoop <= 0.23 registered agent hooks that called `crewloop-shim` to feed a
 * dashboard. Both are gone, so this module only removes what those versions
 * wrote, leaving every other entry in the agent's config untouched.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { listSupportedAgents, type LegacyHookFormat } from './agents';

const SHIM = 'crewloop-shim';
const PLUGIN_MARKER = '// CREWLOOP-PLUGIN';
// The example plugin users copied by hand has no marker.
const PLUGIN_SPAWN = `spawn('${SHIM}'`;
const HOOK_KEYS = ['hooks', 'crewloop'];

export interface LegacyHookResult {
  agent: string;
  status: 'removed' | 'absent' | 'error';
  configPath: string;
  backupPath?: string;
  error?: Error;
}

export interface RemoveLegacyHooksOptions {
  dryRun?: boolean;
  homeDir?: string;
}

/** Returns the cleaned content, or null when the whole file should be deleted. */
type Cleaner = (content: string) => string | null;

// Quoted keys may hold brackets or `#`, e.g. [projects."/app/[id]"].
const TABLE_HEADER = /^\s*(\[\[?(?:"(?:\\.|[^"\\])*"|'[^']*'|[^[\]"'#])+\]\]?)\s*(?:#.*)?$/;

/** Drops `[[hooks]]` blocks (and the older `[hooks]` table) that run the shim. */
const cleanToml: Cleaner = (content) => {
  const sections: string[][] = [[]];
  for (const line of content.split('\n')) {
    if (TABLE_HEADER.test(line)) sections.push([]);
    sections[sections.length - 1].push(line);
  }

  const kept = sections.filter((lines) => {
    const header = TABLE_HEADER.exec(lines[0] ?? '')?.[1];
    if (header !== '[[hooks]]' && header !== '[hooks]') return true;
    return !lines.some((line) => !line.trim().startsWith('#') && line.includes(SHIM));
  });

  return kept.length === sections.length ? content : kept.flat().join('\n');
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function runsShim(value: unknown): boolean {
  if (typeof value === 'string') return value.includes(SHIM);
  if (!isObject(value)) return false;
  const args = Array.isArray(value.args) ? value.args : [];
  return [value.command, ...args].some((part) => typeof part === 'string' && part.includes(SHIM));
}

/** Removes shim commands and any containers that only existed to hold them. */
function stripShim(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.flatMap((item) => {
      if (runsShim(item)) return [];
      const stripped = stripShim(item);
      const emptiedBlock =
        isObject(item) && Array.isArray(item.hooks) && item.hooks.length > 0 &&
        isObject(stripped) && stripped.hooks === undefined;
      return emptiedBlock ? [] : [stripped];
    });
  }
  if (!isObject(value)) return value;

  const result: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    if (runsShim(child)) continue;
    const stripped = stripShim(child);
    const emptied =
      (Array.isArray(child) && child.length > 0 && (stripped as unknown[]).length === 0) ||
      (isObject(child) && Object.keys(child).length > 0 && Object.keys(stripped as object).length === 0);
    if (!emptied) result[key] = stripped;
  }
  return result;
}

const cleanJson: Cleaner = (content) => {
  if (!content.includes(SHIM)) return content;
  const raw: unknown = JSON.parse(content);
  if (!isObject(raw)) return content;
  // Only the keys those versions wrote to; a mention elsewhere is the user's.
  const ours = Object.fromEntries(Object.entries(raw).filter(([key]) => HOOK_KEYS.includes(key)));
  const cleaned = stripShim(ours) as Record<string, unknown>;
  const stripped = Object.fromEntries(
    Object.entries(raw).flatMap(([key, value]) => {
      if (!HOOK_KEYS.includes(key)) return [[key, value]];
      return key in cleaned ? [[key, cleaned[key]]] : [];
    })
  );
  return JSON.stringify(raw) === JSON.stringify(stripped)
    ? content
    : JSON.stringify(stripped, null, 2) + '\n';
};

const cleanPlugin: Cleaner = (content) =>
  content.startsWith(PLUGIN_MARKER) || content.includes(PLUGIN_SPAWN) ? null : content;

const CLEANERS: Record<LegacyHookFormat, Cleaner> = {
  toml: cleanToml,
  json: cleanJson,
  plugin: cleanPlugin,
};

function cleanFile(
  agent: string,
  configPath: string,
  format: LegacyHookFormat,
  dryRun: boolean
): LegacyHookResult {
  try {
    if (!fs.existsSync(configPath)) return { agent, status: 'absent', configPath };

    const content = fs.readFileSync(configPath, 'utf8');
    const cleaned = CLEANERS[format](content);
    if (cleaned === content) return { agent, status: 'absent', configPath };
    if (dryRun) return { agent, status: 'removed', configPath };

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = `${configPath}.crewloop-backup-${timestamp}`;
    fs.copyFileSync(configPath, backupPath);
    if (cleaned === null) {
      fs.unlinkSync(configPath);
    } else {
      fs.writeFileSync(configPath, cleaned, 'utf8');
    }
    return { agent, status: 'removed', configPath, backupPath };
  } catch (error) {
    return {
      agent,
      status: 'error',
      configPath,
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }
}

export function removeLegacyHooks(options: RemoveLegacyHooksOptions = {}): LegacyHookResult[] {
  const homeDir = options.homeDir ?? os.homedir();
  const rebase = (configPath: string) => path.join(homeDir, path.relative(os.homedir(), configPath));

  const targets = listSupportedAgents().flatMap((agent) =>
    agent.legacyHooks
      ? [{ agent: agent.id, ...agent.legacyHooks, configPath: rebase(agent.legacyHooks.configPath) }]
      : []
  );
  targets.push({
    agent: 'opencode',
    format: 'plugin',
    configPath: path.join(homeDir, '.config', 'opencode', 'plugins', 'crewloop-dashboard.js'),
  });
  // AGY builds older than 0.13 wrote here.
  targets.push({ agent: 'agy', format: 'json', configPath: path.join(homeDir, '.agy', 'config.json') });

  return targets.map(({ agent, configPath, format }) =>
    cleanFile(agent, configPath, format, Boolean(options.dryRun))
  );
}
