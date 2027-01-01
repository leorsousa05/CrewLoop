# Your first task

Ask your agent for a change, for example: *"Add a search box to the product list."*

1. **`crewloop:plan`** reads the project memory and the code, picks defaults for anything you didn't specify, and writes a feature spec in `specs/features/<domain>/` with testable acceptance criteria.
2. **`crewloop:design`** runs because there is UI. It records colors, type, states and layout in a design section of the spec.
3. **`crewloop:code`** implements the spec, writes tests and runs them.
4. **`crewloop:review`** checks the diff against the spec, in a separate context when the agent supports subagents. A failure goes back to `crewloop:code`.
5. **`crewloop:ship`** marks the spec completed, updates project memory, commits on a branch and opens a pull request.

You don't type anything between steps. Say `stop`, `pause` or `re-analyze` to interrupt.
