<div align="center">

<img src="assets/images/readme-hero.png" alt="CrewLoop: role-based AI skills that take every change from plan to pull request" width="100%">

[![NPM version](https://img.shields.io/npm/v/@archznn/crewloop-skills)](https://www.npmjs.com/package/@archznn/crewloop-skills)
[![Tests](https://github.com/leorsousa05/CrewLoop/actions/workflows/validate.yml/badge.svg)](https://github.com/leorsousa05/CrewLoop/actions/workflows/validate.yml)
[![Node](https://img.shields.io/node/v/@archznn/crewloop-skills)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE.md)

[Get started](#get-started) · [The crew](#the-crew) · [CLI reference](cli/README.md)

</div>

CrewLoop gives your coding agent a team. Each role starts as a `SKILL.md` instruction set, run as a real agent on Claude Code and OpenCode and as a skill elsewhere, so a change is planned, designed when it has UI, built, reviewed and shipped instead of improvised in one pass.

- **Spec first.** Every change starts as a spec with testable acceptance criteria.
- **Separate review.** The change is reviewed in a fresh context when the agent supports subagents, and the report says so when it does not.
- **Automatic handoffs.** Each role hands off to the next. Say `stop`, `pause` or `re-analyze` to interrupt.
- **Your agent.** Works with Claude Code, Kimi Code, Codex, AGY, OpenCode, Cursor and Windsurf.

## Get started

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install -g @archznn/crewloop-skills
crewloop install --agent claude
```

Use `kimi` (the default), `claude`, `codex`, `agy`, `opencode`, `cursor` or `windsurf` as the agent. Then ask it for a change:

```text
Add a search box to the product list.
```

The crew writes the spec, designs the UI, implements and tests it, reviews the diff, then commits on a branch and opens a pull request.

On Claude Code and OpenCode the roles are real agents, run by one `crewloop` skill that asks before it pushes. To be sure it is used, start your request with `/crewloop` on Claude Code, or ask for the `crewloop` skill on OpenCode. Other agents get the seven skills.

What the host itself enforces, as opposed to what an agent is only told:

| Limit | Claude Code | OpenCode |
|-------|-------------|----------|
| Review and code-review cannot edit or run commands | Enforced | Enforced |
| Plan and design write only specs, docs only Markdown | Told | Enforced |
| Code cannot commit or push | Told | Common git and `gh` commands denied |

Command text filters are guardrails, not a sandbox. On OpenCode the agents' rules take precedence over your own `permission` settings, except that code only adds limits to yours, and it may ask once so review can read the diff from a temporary folder.
| Ship runs only a few git, `gh` and `crewloop` commands | Told | Filtered by command text; every push asks you |

### Install options

```bash
crewloop install --skill crewloop-plan --skill crewloop-code   # only some skills (not claude or opencode)
crewloop install --target /path/to/skills                      # any directory
crewloop install --force                                       # overwrite installed skills
crewloop install --agent claude --force                        # move old role skills to a backup (also opencode)
```

The backup is a `crewloop-backup-<time>` folder beside your skills folder, normally in `~/.claude/` or `~/.config/opencode/`. If your skills folder is a link shared with another tool, the tool loses those skills too.

> [!NOTE]
> Upgrading from 0.23 or earlier: run `crewloop install --force` (add `--agent <id>` for each other agent you had installed). Those versions added agent hooks for a dashboard that has since been removed. Installing removes the hooks and keeps a backup of each file it changes.

## The crew

<img src="assets/images/readme-workflow.png" alt="Workflow: plan, then design for UI changes, then code, review and ship. A failed review goes back to code. The docs and code-review skills run on demand." width="100%">

| Skill | Responsibility |
|-------|----------------|
| [`crewloop:plan`](skills/crewloop-plan/SKILL.md) | Discovery, feature specs, architecture, routing |
| [`crewloop:design`](skills/crewloop-design/SKILL.md) | UI/UX direction and design specs |
| [`crewloop:code`](skills/crewloop-code/SKILL.md) | Implementation, tests, verification |
| [`crewloop:review`](skills/crewloop-review/SKILL.md) | Review of the pending change |
| [`crewloop:ship`](skills/crewloop-ship/SKILL.md) | Commit, branch, push, PR, spec closing |
| [`crewloop:docs`](skills/crewloop-docs/SKILL.md) | Documentation (on demand) |
| [`crewloop:code-review`](skills/crewloop-code-review/SKILL.md) | Whole-codebase audit (on demand) |

The full rules are in [workflow.md](skills/_shared/references/workflow.md).

## Development

```bash
npm install
npm test
python3 scripts/validate-skills.py   # needs PyYAML
python3 -m unittest scripts.tests.test_validate_skills scripts.tests.test_automated_workflow
```

| Path | Contents |
|------|----------|
| `cli/` | The `crewloop` command (TypeScript) |
| `skills/` | The seven skills, `_orchestrator/` for Claude Code and OpenCode, plus `_shared/` references, templates and agent roles |
| `specs/` | Feature specs, RFCs, ADRs and project memory |
| `scripts/` | Skill validator, test runner, README image source |
| `assets/` | README images |
