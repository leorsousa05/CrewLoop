# AGENTS.md

Guide for AI agents working in this repository.

## What this is

**CrewLoop** is a set of seven role-based AI skills (plan, design, code, review, ship, docs, code-review) plus a small CLI that installs them. On Claude Code and OpenCode the CLI renders them into agents run by an orchestrator skill. The skills are the product. There is no server or runtime application.

## Layout

| Path | Contents |
|------|----------|
| `skills/crewloop-<slug>/` | One skill: `SKILL.md` and its own `references/` |
| `skills/_orchestrator/` | The `crewloop` skill that dispatches the agents on Claude Code and OpenCode |
| `skills/_shared/` | References and templates shared by all skills; installed as `_crewloop/` inside each skill |
| `cli/` | `crewloop` command: `src/`, `src/tests/`, `bin/` |
| `specs/` | Feature specs, RFCs, ADRs, project memory. Start with `specs/memory/project-state.md` |
| `scripts/` | Skill validator, Node test runner, Python tests, README image source |
| `assets/` | Images for the README |

There is one `package.json` for the CLI and the published package.

## Commands

| Task | Command |
|------|---------|
| Build and test the CLI | `npm test` |
| Validate skills | `python3 scripts/validate-skills.py` |
| Test workflow contracts | `python3 -m unittest scripts.tests.test_validate_skills scripts.tests.test_automated_workflow` |
| Validate specs | `node cli/bin/crewloop.js validate-specs` |

## Workflow

`crewloop:plan` → `crewloop:design` (if UI) → `crewloop:code` ⇄ `crewloop:review` → `crewloop:ship`

- Every change gets a feature spec in `specs/features/<domain>/spec-NNN-name.md` before implementation. Low-risk fixes may use `skills/crewloop-plan/references/templates/micro-spec.md`.
- `crewloop:code` never does git operations and never reviews its own code.
- Review runs in an isolated context when the host supports subagents; otherwise the report says `same-context (not isolated)`.
- `crewloop:ship` is the only skill that commits, pushes and opens PRs, and the single owner of task-closing memory.

Full rules: `skills/_shared/references/workflow.md` and `skills/_shared/references/conventions.md`.

## Editing skills

- Keep the `name` and `description` frontmatter and the `## TRANSITION CONTRACT` block, which must match `skills/_shared/references/skill-contracts.yaml`.
- Link shared files as `../_shared/...` from `SKILL.md`. The installer rewrites that prefix. A skill must not link outside its own folder or `_shared/`.
- Text only for skill mode goes between `<!-- skill-only:start -->` and `<!-- skill-only:end -->`; agents are rendered without it. Each role's tools and extra rules are in `skills/_shared/agent-roles.json`.
- New skills start from `skills/_shared/templates/skill-template.md`.

## Conventions

- Commits: `<type>(<scope>): <description>`, imperative, at most 72 characters.
- Branches: `<type>/<short-description>` in kebab-case.
- Project documentation is in English.
- Never commit secrets, `.env` files, `node_modules/` or `dist/`.
- A version bump in `package.json` merged to `main` publishes to npm, so bump only when releasing.
