---
name: spec-070-review-agent-slice
domain: 04-workflow
status: completed
created: 2027-01-01
completed: 2027-01-01
supersedes: []
---

# Review agent on Claude Code (first slice)

> Later changes: spec-071 added the other roles and the orchestrator; spec-072 stopped installing role skills for Claude Code.

## Objective

`crewloop install --agent claude` also installs a `crewloop-review` agent that can read but cannot edit or run commands, rendered from the Review skill. This proves the approach of ADR 011 before any other role moves.

## Context

[ADR 011](../../shared/adrs/adr-011-role-agents.md), [spec-061](spec-061-isolated-review-context.md), [architecture overview](../../shared/architecture-overview.md).

## Requirements

1. `skills/_shared/agent-roles.json` declares the access policy of `review`.
2. Text in the Review skill that only fits skill mode sits between `<!-- skill-only:start -->` and `<!-- skill-only:end -->`.
3. `cli/src/agent-renderer.ts` renders `~/.claude/agents/crewloop-review.md` from the skill, without that text, with a tool allowlist of read and search tools only, no `model` field and the handoff block of ADR 011.
4. The rendered prompt points at its reference files by absolute path under `<skillsDir>/crewloop/`.
5. The generated file carries a marker; a file without it is never overwritten.

## Behavior / Flow

1. The user runs `crewloop install --agent claude`.
2. The seven skills install as today, and the agent and its references install beside them.
3. Given a spec path, changed files, a diff file and command output, the agent returns the handoff block with a verdict.

## Constraints

- Only Review and only Claude Code. No orchestrator, no upgrade or uninstall work.
- The skills behave as before on every host.
- No version bump and no new dependency.

## Edge Cases

| Case | Expected |
|------|----------|
| Evidence file missing or empty | Verdict FAIL, naming the missing evidence |
| Unbalanced `skill-only` markers | Install and validation fail with the file name |
| A hand-written `crewloop-review.md` already exists | Left unchanged; install reports it |
| `--target` or a non-Claude agent | No agent file is written |
| Dry run | Nothing written |

## Acceptance Criteria

- **AC-01** Given the Review skill, when it is rendered, then the output has only read and search tools, no skill-only text and the handoff block.
- **AC-02** Given a temporary home, when install runs for Claude Code, then the agent and its references exist and every referenced path resolves.
- **AC-03** Given a foreign file at the agent path, when install runs, then it is unchanged.
- **AC-04** Given the installed agent in Claude Code, when asked to edit a file or run a command, then it has no tool to do so.
- **AC-05** Given a diff with a seeded defect, when the agent reviews it, then the verdict is FAIL and names the file and line.

## Done When

- [x] AC-01, AC-02, AC-03: `npm test`
- [x] AC-04, AC-05: headless Claude Code 2.1.358 run on a scratch repository (tools were Read, Grep, Glob; seeded `slice(-0)` bug failed at file and line)
