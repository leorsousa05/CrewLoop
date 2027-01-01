---
name: spec-068-remove-dashboard-and-restructure
domain: 04-workflow
status: active
created: 2027-01-01
completed: null
supersedes: []
---

## Objective

Remove the dashboard, flatten the repository, fix problems found in the seven skills and delete dead material. The seven skills stay.

## Context

See [architecture overview](../../shared/architecture-overview.md). Requested by the owner, who chose a flat layout, and a slimmed specs tree. The owner later asked to delete the docs site, to be redone afterwards (last copy in commit `bd49500`).

## Requirements

1. No dashboard code, CLI command, dependency or hook registration remains.
2. Layout: `cli/`, `skills/` (with `_shared/`), `specs/`, `scripts/`, `assets/` (README images); one root package; spec templates live only in the Plan skill.
3. Upgrading users lose the old hooks without losing their own configuration. Until they run `crewloop install`, a no-op `crewloop-shim` keeps the old hooks harmless (one release).
4. Skills do not depend on removed tooling and do not link outside their installed folder.

## Behavior / Flow

`crewloop install` installs skills, then removes hooks that run `crewloop-shim` and reports how many agents changed.

## Constraints

- Do not rename the skills.
- Do not bump the package version; releasing is the owner's call.

## Edge Cases

| Case | Expected |
|------|----------|
| Agent config mixes user hooks with CrewLoop hooks | Only CrewLoop hooks are removed |
| Malformed config that mentions the shim | Error reported, file unchanged |
| Hand-written OpenCode plugin | Left in place |
| Dry run | Nothing written |
| TOML header followed by a comment | Table kept |
| `crewloop-shim` mentioned outside `hooks` or `crewloop` keys | Left unchanged |
| Hand-copied `crewloop-dashboard.js` plugin | Removed, with a backup |

## Acceptance Criteria

- **AC-01** Given the new tree, when `npm test` runs, then it passes with no dashboard code present.
- **AC-02** Given configs written by 0.23.1, when `crewloop install` runs, then no `crewloop-shim` entry remains and user settings are kept.
- **AC-03** Given an installed skill, when its links are followed, then shared files resolve under `_crewloop/`.
- **AC-04** Given the skills, when `python3 scripts/validate-skills.py` runs, then all seven pass.

## Done When

- [x] AC-01: `npm test`
- [x] AC-02: `cli/src/tests/legacy-hooks.test.ts`, plus a manual upgrade from the 0.23.1 install in a temporary HOME
- [x] AC-03: `cli/src/tests/installer.test.ts`
- [x] AC-04: `python3 scripts/validate-skills.py`
