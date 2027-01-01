# CrewLoop

[![NPM version](https://img.shields.io/npm/v/@archznn/crewloop-skills)](https://www.npmjs.com/package/@archznn/crewloop-skills)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE.md)
[![Tests](https://github.com/leorsousa05/CrewLoop/actions/workflows/validate.yml/badge.svg)](https://github.com/leorsousa05/CrewLoop/actions/workflows/validate.yml)

CrewLoop is a set of role-based AI skills. Each skill is a `SKILL.md` instruction set that an agent loads and follows, so that every change goes through planning, design (when there is UI), implementation, review and shipping.

Documentation: <https://leorsousa05.github.io/CrewLoop/>

## Install

```bash
npm install -g @archznn/crewloop-skills
crewloop install
```

```bash
crewloop install --skill crewloop-plan --skill crewloop-code   # only some skills
crewloop install --agent claude                                # another agent's skill directory
crewloop install --target /path/to/skills                      # any directory
crewloop install --force                                       # overwrite installed skills
```

Supported agents: `kimi` (default), `claude`, `codex`, `agy`, `opencode`, `cursor`, `windsurf`.

> [!NOTE]
> Upgrading from 0.23 or earlier: run `crewloop install --force` (add `--agent <id>` for each other agent you had installed). Those versions added agent hooks for a dashboard that has since been removed. Installing removes the hooks and keeps a backup of each file it changes.

See [cli/README.md](cli/README.md) for every command.

## The crew

| Skill | Responsibility |
|-------|----------------|
| [`crewloop:plan`](skills/crewloop-plan/SKILL.md) | Discovery, feature specs, architecture, routing |
| [`crewloop:design`](skills/crewloop-design/SKILL.md) | UI/UX direction and design specs |
| [`crewloop:code`](skills/crewloop-code/SKILL.md) | Implementation, tests, verification |
| [`crewloop:review`](skills/crewloop-review/SKILL.md) | Review of the pending change |
| [`crewloop:ship`](skills/crewloop-ship/SKILL.md) | Commit, branch, push, PR, spec closing |
| [`crewloop:docs`](skills/crewloop-docs/SKILL.md) | Documentation (on demand) |
| [`crewloop:code-review`](skills/crewloop-code-review/SKILL.md) | Whole-codebase audit (on demand) |

## Workflow

```mermaid
flowchart LR
    P[plan] -->|UI| D[design] --> C[code]
    P -->|no UI| C
    C --> R[review]
    R -->|pass| S[ship] --> done
    R -->|fail| C
```

Skills hand off automatically. Say `stop`, `pause` or `re-analyze` to interrupt. The full rules are in [workflow.md](skills/_shared/references/workflow.md).

## Repository layout

```text
cli/        The crewloop command (TypeScript)
skills/     The seven skills, plus _shared/ references and templates
site/       Documentation site (Vite + React), deployed to GitHub Pages
specs/      Feature specs, RFCs, ADRs and project memory
scripts/    Skill validation, test runner and their tests
assets/     Images for this README and the site
```

## Development

```bash
npm install
npm test
python3 scripts/validate-skills.py
python3 -m unittest scripts.tests.test_validate_skills scripts.tests.test_automated_workflow
```

The Python checks need `PyYAML`.

## Releasing

Merging a `package.json` version bump into `main` creates the `vX.Y.Z` tag and publishes `@archznn/crewloop-skills` to npm.

## License

[MIT](LICENSE.md)
