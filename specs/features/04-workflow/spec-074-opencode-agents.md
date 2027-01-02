---
name: spec-074-opencode-agents
domain: 04-workflow
status: completed
created: 2027-01-01
completed: 2027-01-01
supersedes: []
---

# Role agents on OpenCode

## Objective

`crewloop install --agent opencode` installs the seven role agents and the `crewloop` orchestrator (step 6 of ADR 011).

## Context

[ADR 011](../../shared/adrs/adr-011-role-agents.md). OpenCode 1.19.6 is the released version; its V2 beta reads V1 agent files. Facts come from its docs and source (`permission/index.ts`, `util/wildcard.ts`, `tool/edit.ts`).

## Requirements

1. Agents go to `~/.config/opencode/agents/`, as `mode: subagent` with a V1 `permission` map that denies everything first.
2. Review and code-review cannot edit or run commands. Plan, design, docs and ship edit only their paths. No role edits the installed team or agent config. Code's common git writes are denied. Ship runs a short command list and every push asks. These command filters are guardrails, not a sandbox. Code keeps the user's own rules.
3. Every agent may read its reference files and none may spawn agents, load skills or ask.
4. Old role skills behave as for Claude Code. The installer warns about role skills OpenCode also reads from `~/.claude/skills` and `~/.agents/skills`.

## Behavior / Flow

Same orchestrator and roles as Claude Code.

## Constraints

- No change to what Claude Code gets. No version bump, no new dependency. `doctor` and `uninstall` are later steps.

## Edge Cases

| Case | Expected |
|------|----------|
| `--skill` or `--symlink` | Rejected |
| Foreign agent file | Nothing installed |
| Role skills in a folder OpenCode shares | Warned, not moved |
| Nested `specs/` folder | Plan may write it |

## Acceptance Criteria

- **AC-01** Given a temporary home, when installing for OpenCode, then the agents and orchestrator exist and no role skill does.
- **AC-02** Given each agent's rules evaluated as OpenCode does (last match wins), then requirements 2 and 3 hold.
- **AC-03** Given role skills in `~/.agents/skills`, then install warns and leaves them.

## Done When

- [x] AC-02: `opencode debug agent <role> --tool` on OpenCode 1.19.6 (Windows): forbidden edit, shell, redirect and `.env` calls were refused. No model run.
- [x] AC-01, AC-02, AC-03: `npm test`
