# Tech Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| Skills | Markdown + YAML frontmatter | Portable across agents |
| CLI | TypeScript, Node.js 18+ | No runtime dependencies |
| Docs site | Vite + React + Tailwind | Versions in `site/package.json` |
| Scripts | Python 3 (needs PyYAML) | Skill validation and contract tests |
| Tests | Node test runner, unittest | `npm test` |
| CI/CD | GitHub Actions | Validation, Pages, npm publish |
