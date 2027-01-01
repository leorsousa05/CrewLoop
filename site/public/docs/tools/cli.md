# CLI

| Command | Description |
|---------|-------------|
| `crewloop install` | Install the skills and remove old dashboard hooks |
| `crewloop list` | List available skills |
| `crewloop agents` | List supported agents and skill directories |
| `crewloop doctor` | Check the package and look for leftover hooks |
| `crewloop validate-specs` | Check the `specs/` tree |
| `crewloop version` | Show the version |
| `crewloop help [command]` | Show help |

## install options

| Option | Description |
|--------|-------------|
| `--target <dir>` | Custom directory |
| `--skill <name>` | One skill only (repeatable) |
| `--agent <agent>` | `kimi`, `claude`, `codex`, `agy`, `opencode`, `cursor`, `windsurf` |
| `--symlink` | Link instead of copy |
| `--force` | Overwrite existing skills |
| `--dry-run` | Preview only |
| `--verbose` | Show details |

Exit codes: `0` success, `1` failure, `2` usage error.
