# Repository structure

```text
cli/        The crewloop command (src, tests, bin)
skills/     Seven skills, plus _shared/ references and templates
site/       This documentation site
specs/      Feature specs, RFCs, ADRs, project memory
scripts/    Skill validator, test runner, Python tests
assets/     Images for the README and this site
```

## Development

```bash
npm install
npm test
python3 scripts/validate-skills.py
```
