# What is CrewLoop?

CrewLoop is a set of seven AI skills that work as a role-separated development workflow. Each skill is a `SKILL.md` file that an agent loads and follows. It owns one phase and leaves the others alone.

## Why

Agents tend to go straight to code: no written requirements, no design decision, and the same context that wrote the change approves it. CrewLoop makes each of those a separate, visible step.

## The crew

| Skill | Role | Never does |
|-------|------|------------|
| `crewloop:plan` | Discovery, specs, architecture, routing | Implementation, git |
| `crewloop:design` | UI/UX direction and design specs | Implementation, git |
| `crewloop:code` | Implementation and tests | Git, self-review |
| `crewloop:review` | Reviews the pending change | Writing code, git |
| `crewloop:ship` | Commit, branch, push, pull request | Implementation, review |
| `crewloop:docs` | Documentation, on demand | Implementation, git |
| `crewloop:code-review` | Whole-codebase audit, on demand | Reviewing pending diffs, writing code |

## Next

[Install it](./installation), then try [a first task](./first-task).
