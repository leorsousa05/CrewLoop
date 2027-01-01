---
name: spec-071-all-role-agents
domain: 04-workflow
status: completed
created: 2027-01-01
completed: 2027-01-01
supersedes: []
---

# All roles as agents on Claude Code, with an orchestrator

> Later changes: spec-072 stopped installing role skills for Claude Code.

## Objective

`crewloop install --agent claude` installs an agent for each of the seven roles and a `crewloop` skill that dispatches them from plan to ship (steps 2 and 3 of ADR 011, built together at the owner's request).

## Context

[ADR 011](../../shared/adrs/adr-011-role-agents.md), [spec-070](spec-070-review-agent-slice.md).

## Requirements

1. `agent-roles.json` declares description, tools and extra rules for all seven roles. Only code and ship have a shell; review and code-review cannot edit; no role can spawn agents.
2. Rendered agents carry no skill-mode routing and end with the handoff block.
3. `skills/_orchestrator/SKILL.md` installs as `<skillsDir>/crewloop/SKILL.md`. It dispatches the agents, gathers evidence for Review, allows one correction round and asks before Ship pushes.
4. Directories starting with `_` are never installed as role skills.

## Behavior / Flow

1. The user invokes the `crewloop` skill with a request.
2. Plan, design (UI only), code, review and ship run as agents; the main chat passes each the previous handoff.

## Constraints

- Claude Code only. Role skills stay installed; upgrade, uninstall and other hosts are later steps.
- No version bump and no new dependency.

## Edge Cases

| Case | Expected |
|------|----------|
| `--skill` filter given | No agents or orchestrator installed |
| Foreign `crewloop` folder | Nothing written there, agents skipped |
| Malformed handoff | One retry, then stop |
| Second review failure | Back to plan |
| User declines publishing | Commit stays local |

## Acceptance Criteria

- **AC-01** Given a temporary home, when install runs for Claude Code, then seven agents and the orchestrator exist with the declared tools.
- **AC-02** Given any rendered agent, then it has no instruction to load another skill.
- **AC-03** Given a scratch repository, when the orchestrator is asked for a small change, then it goes through plan, code, review and a local commit without pushing unasked.

## Done When

- [x] AC-01, AC-02: `npm test`
- [x] AC-03: headless Claude Code 2.1.358 run on a scratch repository: plan, code, review (PASS), ship, one local commit, nothing pushed (no remote configured)
