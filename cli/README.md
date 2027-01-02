# CrewLoop CLI

The `crewloop` command installs the [CrewLoop](https://github.com/leorsousa05/CrewLoop#readme) skills into your agent's skill directory. It ships in `@archznn/crewloop-skills` and needs Node.js 18 or newer.

```bash
npm install -g @archznn/crewloop-skills
```

## Commands

| Command | Description |
|---------|-------------|
| `crewloop install` | Install the skills and remove hooks left by version 0.23 or earlier. With `--agent claude` or `--agent opencode` it installs an agent per role and the `crewloop` skill that runs them, instead of the role skills |
| `crewloop list` | List available skills |
| `crewloop agents` | List supported agents and their skill directories |
| `crewloop doctor` | Check the package and look for leftover hooks (read-only) |
| `crewloop validate-specs` | Check the `specs/` tree (read-only) |
| `crewloop version` | Show the version |
| `crewloop help [command]` | Show help |

### install options

| Option | Description |
|--------|-------------|
| `--target <dir>` | Install to a custom directory |
| `--skill <name>` | Install only this skill (repeatable) |
| `--agent <agent>` | `kimi`, `claude`, `codex`, `agy`, `opencode`, `cursor` or `windsurf` |
| `--symlink` | Link skill files instead of copying (for development) |
| `--force` | Overwrite existing skills. With `claude` or `opencode`, move old role skills to a `crewloop-backup-<time>` folder beside the skills folder |
| `--dry-run` | Preview without writing |
| `--verbose` | Show each skill and changed config file |

Each installed skill keeps its own `references/`. Shared files go under a reserved `_crewloop/` folder so they cannot collide:

```text
<target>/<skill>/
├── SKILL.md
├── references/
└── _crewloop/
    ├── references/
    └── templates/
```

### validate-specs

```bash
crewloop validate-specs
crewloop validate-specs --changed specs/features/01-cli/spec-001-example.md --json
```

With `--changed`, only errors in the listed files fail; others are warnings.

## Exit codes

| Code | Meaning |
|------|---------|
| `0` | Success |
| `1` | Runtime failure or unknown command |
| `2` | Usage error, or missing `specs/` for `validate-specs` |
