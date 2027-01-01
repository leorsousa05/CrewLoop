# Specs

A feature spec is the source of truth for one task. Completed specs stay where they are, so a later session starts from real context.

```text
specs/
├── features/<NN-domain>/spec-NNN-name.md   one spec per task
├── changes/                                RFCs under discussion
├── memory/                                 project state, session logs, decisions
├── shared/                                 glossary, stack, ADRs
├── templates/                              blank specs, RFCs, ADRs
└── archive/                                rejected proposals
```

## Full spec or micro-spec

Low-risk fixes and small tweaks may use a micro-spec: Objective, Edge Cases, Acceptance Criteria, Done When. Everything else uses the full template, which adds Context, Requirements, Behavior and Constraints.

## Checking

```bash
crewloop validate-specs
```
