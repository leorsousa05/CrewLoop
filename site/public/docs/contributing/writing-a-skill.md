# Writing a skill

1. Copy `skills/_shared/templates/skill-template.md` to `skills/crewloop-<slug>/SKILL.md`.
2. Set `name: crewloop:<slug>` and a description that says what the skill does and when to use it.
3. Add its transition contract to `skills/_shared/references/skill-contracts.yaml` and copy the matching block into the skill.
4. Put long material in the skill's own `references/`. Link shared files as `../_shared/...`.
5. Run `python3 scripts/validate-skills.py`.

The validator keeps a fixed list of the seven skills, so adding one also means updating `CANONICAL_SKILLS` in `scripts/validate-skills.py`.
