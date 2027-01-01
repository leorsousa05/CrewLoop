# 2027-01-01: Roles become agents on Claude Code

## Done
- ADR 011 and specs 070-072: seven role agents and a `crewloop` orchestrator; Claude Code installs no role skills. Merged as PR 87.
- Spec 073: fixes from the PR 87 review (linked skills folder warning, repository text treated as data, evidence secrets, push summary, docs).

## Decisions
- Review and code-review get no shell; the orchestrator runs the checks and hands them the output.
- All agents inherit the chat model. Ship asks before pushing.
- `SKILL.md` stays the single source; `skill-only` markers drop skill-mode text from agents.

## Checked
- `npm test`, `validate-specs`, skill validator; one headless plan-to-ship run before PR 87.

## Open
- Not released. OpenCode, Codex, uninstall, `doctor`.
- Guards do not watch other refs or hash untracked files.
- Never run live: push step, review FAIL loop, design, docs and code-review agents.
