# Installation

You need Node.js 18 or newer.

```bash
npm install -g @archznn/crewloop-skills
crewloop install
```

By default the skills go to `~/.agents/skills`. Use `--agent` or `--target` for another place:

```bash
crewloop install --agent claude
crewloop install --target /path/to/skills
crewloop install --skill crewloop-plan --skill crewloop-code
```

## Upgrading from 0.23 or earlier

Run `crewloop install --force` (add `--agent <id>` for each other agent you had installed). Those versions added agent hooks for a dashboard that has since been removed. Installing removes the hooks and keeps a backup of each file it changes. `crewloop doctor` shows whether any are left.
