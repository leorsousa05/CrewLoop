import os from 'node:os';
import type { CliOptions } from '../args';
import { resolveSkills } from '../resolver';
import { removeLegacyHooks } from '../legacy-hooks';

export type DoctorLevel = 'ok' | 'warn' | 'error';

export interface DoctorCheckResult {
  level: DoctorLevel;
  label: string;
  detail: string;
}

export interface DoctorReport {
  checks: DoctorCheckResult[];
  exitCode: 0 | 1;
}

export interface DoctorContext {
  packageRoot?: string;
  resolvePackageRoot?: () => string;
  homeDir?: string;
}

function resolveRoot(context: DoctorContext): string {
  if (context.packageRoot) return context.packageRoot;
  if (!context.resolvePackageRoot) throw new Error('package root unavailable');
  return context.resolvePackageRoot();
}

function checkSkills(context: DoctorContext): DoctorCheckResult[] {
  let root: string;
  try {
    root = resolveRoot(context);
  } catch (error) {
    return [{ level: 'error', label: 'package root', detail: (error as Error).message }];
  }

  const checks: DoctorCheckResult[] = [{ level: 'ok', label: 'package root', detail: root }];
  try {
    const skills = resolveSkills(root);
    checks.push(
      skills.length === 0
        ? { level: 'error', label: 'skills', detail: 'no skills found' }
        : { level: 'ok', label: 'skills', detail: `${skills.length} found` }
    );
  } catch (error) {
    checks.push({ level: 'error', label: 'skills', detail: (error as Error).message });
  }
  return checks;
}

function checkLegacyHooks(homeDir: string): DoctorCheckResult[] {
  return removeLegacyHooks({ dryRun: true, homeDir })
    .filter((result) => result.status !== 'absent')
    .map((result) => ({
      level: 'warn',
      label: 'hooks',
      detail:
        result.status === 'error'
          ? `${result.agent} unreadable: ${result.error?.message ?? 'unknown error'}`
          : `${result.agent} still has old dashboard hooks (run: crewloop install)`,
    }));
}

export function runDoctor(context: DoctorContext): DoctorReport {
  const checks = [...checkSkills(context), ...checkLegacyHooks(context.homeDir ?? os.homedir())];
  const exitCode = checks.some((check) => check.level === 'error') ? 1 : 0;
  return { checks, exitCode };
}

export function runDoctorCommand(
  _options: CliOptions,
  stdout: (line: string) => void,
  stderr: (line: string) => void,
  resolvePackageRoot: () => string,
  homeDir?: string
): number {
  const report = runDoctor({ resolvePackageRoot, homeDir });
  for (const check of report.checks) {
    const line = `${check.level} ${check.label}: ${check.detail}`;
    if (check.level === 'error') {
      stderr(line);
    } else {
      stdout(line);
    }
  }
  return report.exitCode;
}
