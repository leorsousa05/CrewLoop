---
name: spec-072-claude-agents-only
domain: 04-workflow
status: completed
created: 2027-01-01
completed: 2027-01-01
supersedes: []
---

# Claude Code gets agents only

## Objective

`crewloop install --agent claude` leaves the `crewloop` orchestrator and the agents, with no role skills competing with them.

## Context

[ADR 011](../../shared/adrs/adr-011-role-agents.md) install rules. Replaces the constraint in [spec-071](spec-071-all-role-agents.md) that role skills stay installed.

## Requirements

1. A Claude Code install writes no role skills.
2. With old role skills present, a plain install changes nothing and asks for `--force`.
3. `--force` installs, then moves the old role skills to `~/.claude/crewloop-backup-<time>/`.
4. `--skill` is rejected.

## Behavior / Flow

Install checks for old role skills and foreign files, writes the agents, then moves the old skills.

## Constraints

- Other agents and `--target` are unchanged. No uninstall or `doctor` changes.

## Edge Cases

| Case | Expected |
|------|----------|
| Folder named like a role skill but not CrewLoop's | Left alone |
| Foreign `crewloop` folder or agent file while old skills exist | Nothing changes, error |
| `--dry-run` | Nothing written or moved |

## Acceptance Criteria

- **AC-01** Given an empty home, when installing for Claude Code, then no `crewloop-*` skill folder exists and the agents do.
- **AC-02** Given old role skills, when installing without `--force`, then nothing changes and the exit code is 1.
- **AC-03** Given old role skills, when installing with `--force`, then they are in the backup folder with their files.

## Done When

- [x] AC-01, AC-02, AC-03: `npm test`
