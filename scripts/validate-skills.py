#!/usr/bin/env python3
"""Validate CrewLoop skill structure, Markdown, and transition contracts."""

from __future__ import annotations

import re
import sys
from pathlib import Path
from typing import Any

import yaml


REQUIRED_FIELDS = {"name", "description"}
ROOT = Path(__file__).resolve().parent.parent
SKILLS_DIR = ROOT / "skills"
CONTRACTS_PATH = SKILLS_DIR / "_shared" / "references" / "skill-contracts.yaml"
KEBAB_CASE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
NAMESPACED = re.compile(r"^crewloop:[a-z0-9]+(?:-[a-z0-9]+)*$")
MARKDOWN_LINK = re.compile(r"\[[^\]]*\]\(([^)]+)\)")
CANONICAL_SKILLS = {
    "crewloop-plan", "crewloop-design", "crewloop-code",
    "crewloop-review", "crewloop-ship", "crewloop-docs",
    "crewloop-code-review",
}
DIRECT_TARGET_CONDITIONALS = {
    "conditional-crewloop:design-or-crewloop:code",
    "conditional-crewloop:review-or-crewloop:plan",
    "conditional-crewloop:ship-or-crewloop:code",
}


def expected_dir_name(name: str) -> str:
    """Map the logical namespaced skill name to its filesystem directory name."""
    return name.replace(":", "-")


def parse_frontmatter(content: str) -> dict[str, Any] | None:
    lines = content.splitlines()
    if not lines or lines[0] != "---":
        return {}

    try:
        end = lines.index("---", 1)
    except ValueError:
        return None

    try:
        parsed = yaml.safe_load("\n".join(lines[1:end]))
        return parsed if isinstance(parsed, dict) else {}
    except yaml.YAMLError:
        return None


def validate_fences(content: str) -> list[str]:
    active: tuple[str, int] | None = None
    for line in content.splitlines():
        match = re.match(r"^\s*(`{3,}|~{3,})(.*)$", line)
        if not match:
            continue
        marker, suffix = match.groups()
        char = marker[0]
        if active is None:
            active = (char, len(marker))
        elif char == active[0] and len(marker) >= active[1] and not suffix.strip():
            active = None
    return [] if active is None else ["Markdown code fences are not balanced"]


def content_without_fenced_code(content: str) -> str:
    output: list[str] = []
    active: tuple[str, int] | None = None
    for line in content.splitlines():
        match = re.match(r"^\s*(`{3,}|~{3,})(.*)$", line)
        if match:
            marker, suffix = match.groups()
            char = marker[0]
            if active is None:
                active = (char, len(marker))
                continue
            if char == active[0] and len(marker) >= active[1] and not suffix.strip():
                active = None
                continue
        if active is None:
            output.append(line)
    return "\n".join(output)


def structural_markdown_lines(content: str) -> list[tuple[int, str]]:
    output: list[tuple[int, str]] = []
    active: tuple[str, int] | None = None
    for index, line in enumerate(content.splitlines()):
        match = re.match(r"^\s*(`{3,}|~{3,})(.*)$", line)
        if match:
            marker, suffix = match.groups()
            char = marker[0]
            if active is None:
                active = (char, len(marker))
                continue
            if char == active[0] and len(marker) >= active[1] and not suffix.strip():
                active = None
                continue
        if active is None:
            output.append((index, line))
    return output


def validate_markdown_links(markdown_file: Path, content: str) -> list[str]:
    errors: list[str] = []
    for raw_target in MARKDOWN_LINK.findall(content_without_fenced_code(content)):
        target = raw_target.strip().split(maxsplit=1)[0].strip("<>")
        if not target or target.startswith(("http://", "https://", "mailto:", "#")):
            continue

        relative_target = target.split("#", 1)[0]
        if not relative_target:
            continue

        resolved = (markdown_file.parent / relative_target).resolve()
        if not resolved.exists():
            errors.append(f"Broken relative link: {target}")
    return errors


def validate_skill_only_markers(content: str) -> list[str]:
    skipping = False
    for line in content.splitlines():
        marker = line.strip()
        if marker in ("<!-- skill-only:start -->", "<!-- skill-only:end -->"):
            starts = marker.endswith("start -->")
            if starts == skipping:
                return ["Unbalanced skill-only markers"]
            skipping = starts
    return ["Unbalanced skill-only markers"] if skipping else []


def load_contracts(path: Path) -> dict[str, dict[str, Any]]:
    try:
        parsed = yaml.safe_load(path.read_text(encoding="utf-8"))
    except (OSError, yaml.YAMLError) as error:
        raise ValueError(f"Cannot load skill contracts: {error}") from error

    if not isinstance(parsed, dict) or parsed.get("version") != 3:
        raise ValueError("Skill contracts must be a version 3 mapping")
    skills = parsed.get("skills")
    if not isinstance(skills, dict):
        raise ValueError("Skill contracts must define a skills mapping")

    allowed_recommendations = {"always", "conditional", "never"}
    allowed_strategies = {"invoker"}
    for name, contract in skills.items():
        if not isinstance(name, str) or not isinstance(contract, dict):
            raise ValueError("Each skill contract must be a named mapping")
        if contract.get("kind") not in {"core", "supporting"}:
            raise ValueError(f"Contract {name} has an invalid kind")
        if not isinstance(contract.get("prefix"), str):
            raise ValueError(f"Contract {name} must define a string prefix")
        if not isinstance(contract.get("interactive"), bool):
            raise ValueError(f"Contract {name} must define interactive as a boolean")
        if not isinstance(contract.get("afk_target"), str):
            raise ValueError(f"Contract {name} must define an AFK target")
        menu = contract.get("menu")
        direct_target = contract.get("direct_target")
        if contract["interactive"]:
            if not isinstance(menu, dict) or not menu:
                raise ValueError(f"Interactive contract {name} must define a menu")
            always_count = 0
            conditions: set[str] = set()
            for key, route in menu.items():
                if not isinstance(key, str) or not re.fullmatch(r"[A-Z]", key):
                    raise ValueError(f"Contract {name} has an invalid menu key")
                if not isinstance(route, dict) or not isinstance(route.get("target"), str):
                    raise ValueError(f"Contract {name} has an invalid menu route")
                recommendation = route.get("recommended")
                if recommendation not in allowed_recommendations:
                    raise ValueError(f"Contract {name} has an invalid recommendation")
                if recommendation == "always":
                    always_count += 1
                if recommendation == "conditional":
                    condition = route.get("condition")
                    if not isinstance(condition, str) or not condition:
                        raise ValueError(f"Contract {name} has a conditional route without a condition")
                    if condition in conditions:
                        raise ValueError(f"Contract {name} has a duplicate recommendation condition")
                    conditions.add(condition)
            if always_count > 1:
                raise ValueError(f"Contract {name} has multiple always-recommended routes")
        elif not isinstance(direct_target, str):
            raise ValueError(f"Non-interactive contract {name} must define a direct target")
        if contract["afk_target"] != "crewloop:plan":
            raise ValueError(f"Contract {name} must return to crewloop:plan in AFK mode")
        if contract["kind"] == "supporting":
            if not isinstance(contract.get("default_invoker"), str):
                raise ValueError(f"Supporting contract {name} must define a default invoker")
            if contract.get("return_strategy") not in allowed_strategies:
                raise ValueError(f"Supporting contract {name} has an invalid return strategy")

    contract_names = set(skills)
    if {expected_dir_name(n) for n in contract_names} == CANONICAL_SKILLS:
        if skills["crewloop:plan"].get("direct_target") != "conditional-crewloop:design-or-crewloop:code":
            raise ValueError("CrewLoop Plan must route conditionally to crewloop:design or crewloop:code")
        if skills["crewloop:design"].get("direct_target") != "crewloop:code":
            raise ValueError("CrewLoop Design must route directly to crewloop:code")
        if skills["crewloop:ship"].get("direct_target") != "done":
            raise ValueError("CrewLoop Ship must end with direct_target done")
    for name, contract in skills.items():
        invoker = contract.get("default_invoker")
        if invoker is not None and invoker not in contract_names:
            raise ValueError(f"Contract {name} has an unknown default invoker: {invoker}")
        allowed_targets = contract_names | {"invoker", "continue", "done"}
        for route in (contract.get("menu") or {}).values():
            if route["target"] not in allowed_targets:
                raise ValueError(f"Contract {name} has an unknown menu target: {route['target']}")
        direct_target = contract.get("direct_target")
        if direct_target is not None and direct_target not in allowed_targets | DIRECT_TARGET_CONDITIONALS:
            raise ValueError(f"Contract {name} has an unknown direct target: {direct_target}")
        if contract["afk_target"] not in contract_names:
            raise ValueError(f"Contract {name} has an unknown AFK target: {contract['afk_target']}")

    return skills


def expected_contract_lines(contract: dict[str, Any]) -> list[str]:
    lines = [f'- **Role prefix:** `{contract["prefix"]}`']
    default_invoker = contract.get("default_invoker")
    if default_invoker:
        lines.append(f'- **Default invoker:** `{default_invoker}`')
        strategy = contract.get("return_strategy")
        if strategy == "invoker":
            lines.append("- **Invoker rule:** outside AFK, return to the actual invoking skill.")

    direct_target = contract.get("direct_target")
    menu = contract.get("menu")
    if isinstance(menu, dict):
        routes = "; ".join(f'`[{key}]` -> `{route["target"]}`' for key, route in menu.items())
        lines.append(f"- **Interactive routes:** {routes}")
        recommendations = "; ".join(
            f'`[{key}]` -> `{route["recommended"]}'
            f'{":" + route["condition"] if route["recommended"] == "conditional" else ""}`'
            for key, route in menu.items()
        )
        lines.append(f"- **Recommendation rules:** {recommendations}")
        lines.append(
            "- **Post-selection:** load the selected skill directly without asking for a typed command."
        )
    elif isinstance(direct_target, str):
        lines.append(f'- **Direct route:** `{direct_target}`')

    lines.append(
        '- **AFK route:** skip the menu and return to `crewloop:plan`; the Plan skill evaluates state and loads the next phase.'
    )
    return lines


def extract_transition_contract(content: str) -> list[str] | None:
    lines = content.splitlines()
    structural_lines = structural_markdown_lines(content)
    headings = [index for index, line in structural_lines if line.strip() == "## TRANSITION CONTRACT"]
    if len(headings) != 1:
        return None
    start = headings[0] + 1
    end = next(
        (
            index
            for index, line in structural_lines
            if index >= start and (line.startswith("## ") or line.strip() == "---")
        ),
        len(lines),
    )
    return [line for line in lines[start:end] if line.strip()]


def validate_instruction_precedence(content: str, contract: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    for line in content.splitlines():
        lowered = line.lower()
        if "present the navigation menu and wait" in lowered and "outside afk" not in lowered:
            errors.append(f"Menu instruction is not scoped outside AFK: {line.strip()}")
        if "when done" in lowered and "navigation options" in lowered and "outside afk" not in lowered:
            errors.append(f"Navigation instruction is not scoped outside AFK: {line.strip()}")
        if "always show the menu" in lowered:
            errors.append(f"Menu instruction overrides AFK: {line.strip()}")
        if "mandatory:" in lowered and ("handoff directly" in lowered or "hand off directly" in lowered):
            if "outside afk" not in lowered or "in afk" not in lowered:
                errors.append(f"Mandatory handoff does not define AFK precedence: {line.strip()}")
        if (line.lstrip().startswith("When ") or line.lstrip().startswith("Once ")) and "hand off directly" in lowered:
            if "outside afk" not in lowered:
                errors.append(f"Direct handoff is not scoped outside AFK: {line.strip()}")
    return errors


def validate_contract(content: str, contract: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    actual_lines = extract_transition_contract(content)
    if actual_lines is None:
        errors.append("Expected exactly one TRANSITION CONTRACT section")
        return errors
    expected_lines = expected_contract_lines(contract)
    if actual_lines != expected_lines:
        errors.append("TRANSITION CONTRACT lines do not exactly match the manifest")
    errors.extend(validate_instruction_precedence(content, contract))
    return errors


def validate_skill(skill_dir: Path, contract: dict[str, Any] | None = None) -> list[str]:
    errors: list[str] = []
    skill_name = skill_dir.name
    skill_file = skill_dir / "SKILL.md"

    if not skill_file.exists():
        return [f"Missing {skill_file}"]

    content = skill_file.read_text(encoding="utf-8")
    frontmatter = parse_frontmatter(content)
    if frontmatter is None:
        return ["Frontmatter is present but is not valid YAML"]

    missing = REQUIRED_FIELDS - set(frontmatter.keys())
    if missing:
        errors.append(f"Missing frontmatter fields: {', '.join(sorted(missing))}")

    name = frontmatter.get("name")
    if name is not None and not isinstance(name, str):
        errors.append("Frontmatter name must be a string")
    elif isinstance(name, str):
        if expected_dir_name(name) != skill_name:
            errors.append(f"Frontmatter name '{name}' maps to directory '{expected_dir_name(name)}', not '{skill_name}'")
        if not (NAMESPACED.fullmatch(name) or KEBAB_CASE.fullmatch(name)):
            errors.append("Frontmatter name must be lowercase kebab-case or a crewloop:* namespace name")

    description = frontmatter.get("description")
    if description is not None and not isinstance(description, str):
        errors.append("Frontmatter description must be a string")
    elif isinstance(description, str) and len(description) < 20:
        errors.append("Description is too short (< 20 characters)")

    errors.extend(validate_fences(content))
    errors.extend(validate_skill_only_markers(content))
    errors.extend(validate_markdown_links(skill_file, content))
    if contract is not None:
        errors.extend(validate_contract(content, contract))
    return errors


def validate_repository(skills_dir: Path, contracts_path: Path) -> list[str]:
    try:
        contracts = load_contracts(contracts_path)
    except ValueError as error:
        return [str(error)]

    if not skills_dir.exists():
        return [f"Skills directory not found: {skills_dir}"]

    skill_names = {path.name for path in skills_dir.iterdir() if path.is_dir() and not path.name.startswith("_")}
    contract_dirs = {expected_dir_name(name) for name in contracts}
    errors = [f"Expected {len(CANONICAL_SKILLS)} skill contracts, found {len(contracts)}"] if len(contracts) != len(CANONICAL_SKILLS) else []

    for name in sorted(skill_names - contract_dirs):
        errors.append(f"Skill has no contract: {name}")
    for name in sorted(contract_dirs - skill_names):
        errors.append(f"Contract has no skill directory: {name}")
    if skill_names != CANONICAL_SKILLS:
        errors.append("Skill directories do not match the canonical skill inventory")
    for name in sorted(skill_names & contract_dirs):
        logical_name = next(n for n in contracts if expected_dir_name(n) == name)
        errors.extend(f"{name}: {error}" for error in validate_skill(skills_dir / name, contracts[logical_name]))
    return errors


def main() -> int:
    if not SKILLS_DIR.exists():
        print(f"Skills directory not found: {SKILLS_DIR}", file=sys.stderr)
        return 1

    try:
        contracts = load_contracts(CONTRACTS_PATH)
    except ValueError as error:
        print(f"FAIL repository\n   - {error}")
        return 1

    skill_dirs = sorted((path for path in SKILLS_DIR.iterdir() if path.is_dir() and not path.name.startswith("_")), key=lambda path: path.name)
    inventory_errors = []
    if len(contracts) != len(CANONICAL_SKILLS):
        inventory_errors.append(f"Expected {len(CANONICAL_SKILLS)} skill contracts, found {len(contracts)}")
    if {expected_dir_name(n) for n in contracts} != CANONICAL_SKILLS:
        inventory_errors.append("Skill contracts do not match the canonical skill inventory")
    if {path.name for path in skill_dirs} != CANONICAL_SKILLS:
        inventory_errors.append("Skill directories do not match the canonical skill inventory")
    if {path.name for path in skill_dirs} != {expected_dir_name(n) for n in contracts}:
        inventory_errors.append("Skill directories do not match the contract inventory")

    all_ok = not inventory_errors
    if inventory_errors:
        print("FAIL repository")
        for error in inventory_errors:
            print(f"   - {error}")

    dir_to_logical = {expected_dir_name(n): n for n in contracts}
    for skill_dir in skill_dirs:
        logical_name = dir_to_logical.get(skill_dir.name)
        errors = validate_skill(skill_dir, contracts.get(logical_name) if logical_name else None)
        if errors:
            all_ok = False
            print(f"FAIL {skill_dir.name}")
            for error in errors:
                print(f"   - {error}")
        else:
            print(f"PASS {skill_dir.name}")

    return 0 if all_ok else 1


if __name__ == "__main__":
    sys.exit(main())
