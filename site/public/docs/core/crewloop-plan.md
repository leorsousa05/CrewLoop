# crewloop:plan

The entry point for every task. Reads project memory and code, resolves open choices with defaults backed by the repository, and writes the feature spec.

**Produces:** A feature spec, or an RFC for architecture changes

**Hands off to:** `crewloop:design` if there is UI, otherwise `crewloop:code`

The full instructions are in [SKILL.md](https://github.com/leorsousa05/CrewLoop/blob/main/skills/crewloop-plan/SKILL.md).
