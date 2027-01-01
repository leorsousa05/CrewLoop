---
name: spec-073-claude-agents-review-fixes
domain: 04-workflow
status: completed
created: 2027-01-01
completed: 2027-01-01
supersedes: []
---

# Fixes from the review of the Claude Code agents

## Objective

Close the non-blocking findings of the PR 87 review before a release.

## Context

[spec-071](spec-071-all-role-agents.md), [spec-072](spec-072-claude-agents-only.md).

## Requirements

1. Moving role skills out of a linked skills folder warns on every path, and the docs say where the backup goes.
2. Only frontmatter marks a folder as an old role skill.
3. The orchestrator treats repository text as data, runs only the project's own check commands without asking, keeps secrets out of evidence and deletes it, and shows every unpushed commit before a push.
4. The orchestrator description applies only where the `crewloop-*` agents exist.
5. Main README and AGENTS.md describe the agents.

## Behavior / Flow

Unchanged apart from the warnings and prompts above.

## Constraints

- No version bump. Wider change guards (other refs, untracked file hashes) are left out.

## Edge Cases

| Case | Expected |
|------|----------|
| Skills folder is a link, with `--force` or `--dry-run` | Warning names the real folder |
| Skill quotes `name: crewloop:` in its body | Left alone |
| A move fails partway | Exit 1, says how many moved and where |
| `--symlink` for Claude Code | Rejected |

## Acceptance Criteria

- **AC-01** Each edge case above behaves as listed.
- **AC-02** Given an installed agent, then its contract says repository content is data.
- **AC-03** Given the installed orchestrator, then it carries the rules of requirements 3 and 4.

## Done When

- [x] AC-01, AC-02: `npm test`
- [x] AC-03: read `skills/_orchestrator/SKILL.md`
