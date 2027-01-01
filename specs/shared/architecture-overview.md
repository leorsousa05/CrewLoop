# Architecture Overview

> Current architecture of the CrewLoop project. Read before designing anything that touches an existing domain.

## 1. Workflow

CrewLoop is a 7-skill role-separated workflow:

| Skill | Role | Never does |
|-------|------|-----------|
| `crewloop:plan` | Discovery, brief synthesis, spec creation, architecture, and routing | Implementation, git, review |
| `crewloop:design` | UI/UX aesthetic direction and design specs | Implementation, git |
| `crewloop:code` | Implementation, tests, and verification | Git, review, architecture |
| `crewloop:review` | Code review, quality gate, security scan | Writing code, git |
| `crewloop:ship` | Git commit, branch creation, push, and PR | Reviewing code, writing implementation |
| `crewloop:docs` | Documentation authoring | Implementation, git, architecture |

### Auto-Routing Flow

```
User request → crewloop:plan → crewloop:design (if UI) → crewloop:code → crewloop:review → crewloop:ship → done
                                  └──── no UI ────────┘
                                       ↑______ FAIL _______|
                                       |__ FAIL (after one fix) __→ crewloop:plan
```

- `crewloop:plan` evaluates the change and routes to `crewloop:design` if the spec touches UI, otherwise to `crewloop:code`.
- `crewloop:code` routes to `crewloop:review` when verification passes. If a build fails and cannot be fixed, it routes back to `crewloop:plan` with the error context.
- `crewloop:review` routes to `crewloop:ship` on PASS and back to `crewloop:code` on FAIL with the review findings.
- `crewloop:ship` routes to `done` after a successful push.
- `crewloop:docs` is invoked on demand and returns to its invoker (default `crewloop:plan`).

### User Interrupts

The user can halt the auto-route flow with explicit commands: `stop`, `pause`, `volta` / `voltar`, `re-analyze`. When any of these are detected, the current skill returns to `crewloop:plan`.

### AFK Mode

When AFK mode is active:

1. Every skill performs its task and returns control to `crewloop:plan` automatically.
2. `crewloop:plan` evaluates the workflow state and loads the next appropriate skill per the transition contract.
3. The standard phase order still applies: `crewloop:plan` → `crewloop:design` (if UI) → `crewloop:code` → `crewloop:review` → `crewloop:ship`.
4. No end-of-skill menus are presented.

### Transition Contract

The canonical transition contract lives in `skills/_shared/references/skill-contracts.yaml`. Each `SKILL.md` contains an inline `## TRANSITION CONTRACT` capsule that must match the YAML contract.

### Spec Rules

- Every change gets a feature spec in `specs/features/<domain>/` before implementation, even a 1-line bug fix.
- Completed feature specs **stay** in `specs/features/` as the source of truth (no archiving).
- Architecture proposals go through the RFC lifecycle in `specs/changes/` (approved → ADR in `specs/shared/adrs/`; rejected → `specs/archive/`).

## 2. CLI

`cli/` holds the `crewloop` command: `install`, `list`, `agents`, `doctor`, `validate-specs`, `version`, `help`. Output is plain text; errors go to stderr starting with `error:`. Exit codes: `0` success, `1` runtime failure or unknown command, `2` usage error.

- `src/cli.ts` dispatches, `src/args.ts` parses, `src/commands/` holds one file per command.
- `src/installer.ts` copies or links skills.
- `src/legacy-hooks.ts` removes the agent hooks that versions up to 0.23 added for the removed dashboard. It only removes commands that run `crewloop-shim` and the generated OpenCode plugin, and backs up every file it changes.

### Skill installation layout

Installed skills keep `SKILL.md` at the skill root. Files from `skills/_shared/` are placed under the reserved `_crewloop/` namespace, and `../_shared/` links in `SKILL.md` are rewritten to match (ADR 004).

## 3. Docs site

`site/` is a Vite + React + Tailwind SPA with hash routing. Pages are Markdown in `site/public/docs/`, listed in `site/src/sidebarConfig.ts`. It deploys to GitHub Pages from `site/dist`.

## 4. Distribution

One public npm package, `@archznn/crewloop-skills`, built from the repository root: `skills/` and `cli/`. A version bump merged into `main` is tagged by `release-tag.yml` and published by `publish-npm.yml`.
