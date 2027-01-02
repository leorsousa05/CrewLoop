---
adr: 011
title: ADR 011: Run the CrewLoop roles as agents
status: accepted
date: 2027-01-01
---

# ADR 011: Run the CrewLoop roles as agents

- **Status:** accepted
- **Date:** 2027-01-01
- **Related spec:** [spec-070](../../features/04-workflow/spec-070-review-agent-slice.md)
- **Supersedes in part:** the skill-to-skill handoff of [ADR 002](adr-002-direct-skill-routing.md) and [ADR 008](adr-008-automatic-routing-and-plan-merge.md), on hosts that get agents

## Decision

Accepted by the owner, with these choices:

- Review and code-review get no shell; the main chat runs the tests and hands them the raw output.
- Codex keeps skills until Claude Code and OpenCode work.
- All roles inherit the chat's model.
- The orchestrator asks for confirmation before Ship pushes and opens a pull request.

Where the tables below still mention Codex agents, they apply once Codex is taken up.

> Step 6 note (2027-01-01): the released OpenCode is 1.x and its V2 beta reads 1.x agent files, so agents use the 1.x `permission` map, not the V2 list described below (spec-074).

## Problem

Every role is a `SKILL.md` that the same agent reads and promises to follow. Nothing separates the roles: the context that wrote the code can talk itself into passing it, and "Review never writes code" is only a sentence. The owner wants real agents whose limits the host enforces.

## Proposal

Each role becomes an agent definition (prompt, tool access, model, fixed report format). One orchestrator skill in the main chat dispatches them. Shared rules stay as reference files. No runtime application and no SDK runner. First hosts: Claude Code, OpenCode, Codex.

### How much each host can enforce

Read from official docs on 2027-01-01 through a summarizing fetch tool. Nothing was run on any host, so steps 1, 6 and 7 must confirm field names and real denials.

| | Claude Code | OpenCode V2 | Codex |
|---|---|---|---|
| Agent file | `~/.claude/agents/*.md` | `~/.config/opencode/agents/*.md` | `~/.codex/agents/*.toml` |
| Restriction | Tool allowlist | Ordered permissions per action and path | None per agent: inherits the parent's sandbox |
| Read-only shell | Not reliably | No | Only if the whole session is read-only |
| Review cannot write | Enforced, if it gets no shell | Enforced, if it gets no shell | Instruction only |

Sources: [Claude subagents](https://code.claude.com/docs/en/sub-agents), [Claude permissions](https://code.claude.com/docs/en/permissions), [OpenCode agents](https://opencode.ai/docs/agents/), [OpenCode permissions](https://opencode.ai/docs/permissions/), [Codex subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents).

### Source layout

- `skills/crewloop-*/SKILL.md` stays the single prompt source per role. Text that only fits skill mode (transition contract, "load the next skill", Code dispatching Review) sits between `<!-- skill-only:start -->` and `<!-- skill-only:end -->`. The renderer strips it and appends the handoff format.
- `skills/_shared/agent-roles.json`: access policy and optional model per role.
- `skills/_orchestrator/SKILL.md`: installed as skill `crewloop`, on agent hosts only.
- `cli/src/agent-renderer.ts`: one render function per host.
- References install under `<skillsDir>/crewloop/`, outside the agents folder, and prompts use absolute paths.

### Roles

| Role | Edit | Shell | Claude Code | OpenCode |
|---|---|---|---|---|
| plan, design | `specs/**` | none | path not enforced | path enforced |
| code | project | yes | git ban is prompt plus HEAD check | common git writes denied by text match |
| review, code-review | none | none | enforced | enforced |
| docs | `*.md` | none | path not enforced | path enforced |
| ship | specs, manifests | git, gh, crewloop | not enforced | allowlist by command text |

No role can spawn agents or ask the user. On Codex every limit is an instruction plus an after-the-fact check. OpenCode rules start with deny `*` and repeat the `.env` protections after allowing `read`.

### Orchestrator

1. Passes the request verbatim to Plan, since agents do not see the chat.
2. Routes plan → design (UI only) → code ⇄ review → ship; calls docs and code-review on demand.
3. Runs `validate-specs` after Plan.
4. Before Review, runs the spec's verification commands and saves the diff and raw output to temporary files. Review reads those and the changed files, never Code's reasoning.
5. Records HEAD, branch and a content fingerprint around each role; an unexpected change stops the run.
6. Allows one correction round, then returns to Plan. A malformed handoff gets one retry.
7. Is the only one that asks the user.

### Handoff

Every agent ends with one block: `status` (done, failed, blocked, needs_input), `spec`, `files`, `checks`, `verdict` and `findings` (review only), `question`, `next`.

### Installing and upgrading

- Kimi, AGY, Cursor, Windsurf and `--target` keep today's skills.
- If old role skills exist, plain `install` changes nothing and asks for `--force`, which moves them to a backup. Left in place, the main chat would play the roles itself.
- Generated files carry a marker; a file without it is never overwritten.
- `--skill` is rejected on agent hosts, because a partial team breaks the loop.
- New `crewloop uninstall --agent <id>` removes only marked files and CrewLoop skill folders.

### Step plan

Nothing publishes until the version is bumped.

| # | Work | Done when | Test |
|---|---|---|---|
| 0 | Approve this RFC; write the ADR (superseding the direct routing of ADR 002 and 008) and feature spec | Owner approves | `validate-specs` |
| 1 | Thin slice, Review on Claude Code: markers, `agent-roles.json`, `agent-renderer.ts`, `agents.ts`, `installer.ts`; installed beside current skills | `crewloop-review` returns a valid handoff from supplied evidence | Renderer unit test; live: edit and shell tools are absent, references load |
| 2 | Orchestrator for code → evidence → review: `skills/_orchestrator/`, `resolver.ts` | A seeded bug goes FAIL → fix → PASS | Contract tests, live run |
| 3 | Other six roles on Claude Code, full routing | A small task goes from plan to PR | Render test per role; run in a scratch repo |
| 4 | `validate-skills.py` and `scripts/tests/` | Bad markers, a missing role or leaked routing fail CI | Negative tests |
| 5 | Upgrade, backup, `uninstall`, `doctor` | Old installs upgrade cleanly; user files survive | Temporary-home tests: fresh, old, symlinked, foreign file, dry run |
| 6 | OpenCode renderer and V2 check | Denials hold on the installed version | Rule-order test; live denied edit, shell and `.env` read |
| 7 | Codex renderer; settle skill path and nesting | Loop runs; install output says limits are instructions only | TOML escaping test; live fingerprint catch |
| 8 | READMEs, AGENTS.md, workflow, conventions; release | Docs state the enforcement level per host | CI; install from `npm pack` |

### Risks

- A strict Review cannot run tests itself. Giving it a shell restores that and loses enforcement.
- The fingerprint detects changes, it does not prevent them, and misses ignored files and anything outside the repository.
- OpenCode V1 may ignore V2 permission fields, so the installer requires V2.
- OpenCode reads `~/.claude/skills` and `~/.agents/skills`, and Codex reads the latter, so old role skills can leak across hosts. `doctor` should warn.
- Codex docs list `~/.agents/skills`; whether `~/.codex/skills`, where we install today, still works is unverified.
- Claude Code may prompt before reading files outside the project; step 1 settles it.
- Cost: at least four fresh contexts per task and two more per failed review. Review alone loads about 8k tokens of rules before the spec and code.

## Alternatives Considered

| Alternative | Why not chosen |
|-------------|----------------|
| Thin agent files that preload the current skills | Own context, but the role is still advice |
| `crewloop` runs the agents through an SDK | Turns the package into an application tied to API billing and likely one vendor |
| A neutral `agents/<role>.md` that generates skills too | Cleaner, but rewrites all seven sources, the validator and the tests |
| Hand-written agent files per host | 21 files that drift |

## Impact

`skills/`, `cli/src/`, `scripts/`, `specs/shared/adrs/`, `README.md`, `cli/README.md`, `AGENTS.md`.
