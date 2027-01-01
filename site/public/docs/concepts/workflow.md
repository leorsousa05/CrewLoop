# Workflow

```mermaid
flowchart TD
    P[crewloop:plan] -->|UI| D[crewloop:design]
    P -->|no UI| C[crewloop:code]
    D --> C
    C --> R[crewloop:review]
    R -->|PASS| S[crewloop:ship]
    R -->|FAIL| C
    S --> E[done]
```

## Rules

- Every change gets a feature spec before implementation, one-line fixes included.
- Skills hand off automatically. There are no menus.
- `crewloop:code` never commits or reviews its own work.
- `crewloop:ship` is the only skill that touches git.
- `crewloop:docs` and `crewloop:code-review` run on demand and return to whoever called them.

## Interrupting

`stop`, `pause`, `volta`, `voltar` and `re-analyze` halt the flow and return to `crewloop:plan`.

## AFK mode

Say `AFK` to have every skill return to `crewloop:plan`, which loads the next one. The order of phases stays the same.
