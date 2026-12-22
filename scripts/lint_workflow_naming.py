#!/usr/bin/env python3
"""Lint GitHub Actions workflow filenames and titles."""

from __future__ import annotations

import argparse
import re
import sys
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

ROOT = Path(__file__).resolve().parent.parent
WORKFLOWS_DIR = ROOT / ".github/workflows"

FILENAME_PATTERN = re.compile(r"^[a-z][a-z0-9_]*\.ya?ml$")
TITLE_PATTERN = re.compile(r"^(?P<number>\d+) \[(?P<tag>[^\]]+)\] \S")
TOP_LEVEL_NAME_PATTERN = re.compile(r"^name:\s*(?P<value>.*?)\s*$")
TOP_LEVEL_ON_PATTERN = re.compile(r"^on:\s*(?P<value>.*?)\s*$")

REUSABLE_TITLE_NUMBER = 3
WORKFLOW_CALL = "workflow_call"


@dataclass(frozen=True)
class Category:
    filename_prefix: str
    title_tag: str
    entry_title_numbers: tuple[int, ...]


# Title numbers only sort the GitHub Actions UI.
# Entry CI/CD workflows use 0, 1 or 2. Reusable workflows always use 3.
CATEGORIES = (
    Category("ci", "CI", (0, 1, 2)),
    Category("cd", "CD", (0, 1, 2)),
    Category("slack", "Slack", (4,)),
    Category("docker", "Docker", (4,)),
    Category("test", "test", (9,)),
)


@dataclass(frozen=True)
class Finding:
    path: str
    line: int
    message: str


@dataclass(frozen=True)
class Workflow:
    name: Optional[str]
    name_line: int
    is_reusable: bool


def unquote(value: str) -> str:
    if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
        return value[1:-1]
    return value


def parse_workflow(text: str) -> Workflow:
    name, name_line = read_workflow_name(text)
    return Workflow(name=name, name_line=name_line, is_reusable=is_reusable_workflow(text))


def read_workflow_name(text: str) -> tuple[Optional[str], int]:
    for line_number, line in enumerate(text.splitlines(), start=1):
        match = TOP_LEVEL_NAME_PATTERN.match(line)
        if not match:
            continue
        name = unquote(match.group("value"))
        if name:
            return name, line_number
    return None, 1


def is_reusable_workflow(text: str) -> bool:
    lines = text.splitlines()
    for index, line in enumerate(lines):
        match = TOP_LEVEL_ON_PATTERN.match(line)
        if not match:
            continue
        inline_triggers = unquote(match.group("value"))
        if inline_triggers:
            return contains_workflow_call(inline_triggers)
        return on_block_contains_workflow_call(lines[index + 1 :])
    return False


def contains_workflow_call(triggers: str) -> bool:
    if triggers == WORKFLOW_CALL:
        return True
    if triggers.startswith("[") and triggers.endswith("]"):
        items = [unquote(item.strip()) for item in triggers[1:-1].split(",")]
        return WORKFLOW_CALL in items
    return False


def on_block_contains_workflow_call(lines: list[str]) -> bool:
    block_indent = None
    for line in lines:
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            continue

        indent = len(line) - len(line.lstrip(" "))
        if indent == 0:
            return False
        if block_indent is None:
            block_indent = indent
        if indent != block_indent:
            continue
        if trigger_name(stripped) == WORKFLOW_CALL:
            return True
    return False


def trigger_name(stripped_line: str) -> str:
    if stripped_line.startswith("- "):
        stripped_line = stripped_line[2:].strip()
    key = stripped_line.split(":", 1)[0]
    return unquote(key.strip())


def category_for_filename(filename: str) -> Optional[Category]:
    for category in CATEGORIES:
        if filename.startswith(f"{category.filename_prefix}_"):
            return category
    return None


def is_reusable_filename(filename: str, category: Category) -> bool:
    return filename.startswith(f"{category.filename_prefix}_sub_")


def allowed_title_numbers(category: Category, reusable_filename: bool) -> tuple[int, ...]:
    if reusable_filename:
        return (REUSABLE_TITLE_NUMBER,)
    return category.entry_title_numbers


def lint_workflow(filename: str, text: str, path: Optional[str] = None) -> list[Finding]:
    path = path or filename
    workflow = parse_workflow(text)
    category = category_for_filename(filename)
    findings = []
    findings.extend(check_filename(path, filename, category))
    if category is not None:
        findings.extend(check_reusable_convention(path, filename, category, workflow.is_reusable))
    findings.extend(check_title(path, filename, workflow, category))
    return findings


def check_filename(path: str, filename: str, category: Optional[Category]) -> list[Finding]:
    findings = []
    if not FILENAME_PATTERN.match(filename):
        findings.append(Finding(path, 1, "filename must be snake_case, for example ci_check_pr.yml"))
    if category is None:
        prefixes = ", ".join(item.filename_prefix for item in CATEGORIES)
        findings.append(Finding(path, 1, f"filename must start with one of: {prefixes}"))
    return findings


def check_reusable_convention(
    path: str,
    filename: str,
    category: Category,
    is_reusable: bool,
) -> list[Finding]:
    reusable_filename = is_reusable_filename(filename, category)
    if is_reusable and not reusable_filename:
        return [
            Finding(
                path,
                1,
                f"reusable workflows must use the {category.filename_prefix}_sub_ prefix",
            )
        ]
    if reusable_filename and not is_reusable:
        return [
            Finding(
                path,
                1,
                f"{category.filename_prefix}_sub_ workflows must be triggered by workflow_call",
            )
        ]
    return []


def check_title(
    path: str,
    filename: str,
    workflow: Workflow,
    category: Optional[Category],
) -> list[Finding]:
    if workflow.name is None:
        return [Finding(path, 1, "workflow is missing a name field")]

    title = TITLE_PATTERN.match(workflow.name)
    if title is None:
        return [Finding(path, workflow.name_line, 'title must match "{number} [{tag}] {description}"')]
    if category is None:
        return []

    findings = []
    if title.group("tag") != category.title_tag:
        findings.append(Finding(path, workflow.name_line, f"title tag must be [{category.title_tag}]"))

    allowed_numbers = allowed_title_numbers(category, is_reusable_filename(filename, category))
    title_number = int(title.group("number"))
    if title_number not in allowed_numbers:
        expected = " or ".join(str(number) for number in allowed_numbers)
        findings.append(Finding(path, workflow.name_line, f"title must start with {expected}"))
    return findings


def lint_file(path: Path, relative_path: str) -> list[Finding]:
    return lint_workflow(path.name, path.read_text(encoding="utf-8"), relative_path)


def workflow_files(paths: list[str]) -> list[Path]:
    if paths:
        return [Path(path) if Path(path).is_absolute() else Path.cwd() / path for path in paths]
    return sorted(path for path in WORKFLOWS_DIR.glob("*") if path.suffix in {".yml", ".yaml"})


def relative_to_root(path: Path) -> str:
    try:
        return path.resolve().relative_to(ROOT).as_posix()
    except ValueError:
        return path.as_posix()


def bold(text: str) -> str:
    if sys.stdout.isatty():
        return f"\033[1m{text}\033[0m"
    return text


def print_report(findings: list[Finding]) -> None:
    if not findings:
        print("✅ No workflow naming errors")
        return

    grouped = defaultdict(list)
    for finding in findings:
        grouped[finding.path].append(finding)

    for path, path_findings in grouped.items():
        print(bold(path))
        for finding in path_findings:
            print(f"  line {finding.line}: {finding.message}")
        print()

    print(f"❌ {len(findings)} error(s) in {len(grouped)} file(s)")


def main(argv: Optional[list[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Lint GitHub Actions workflow filenames and titles.")
    parser.add_argument("paths", nargs="*")
    args = parser.parse_args(argv)

    findings = []
    for path in workflow_files(args.paths):
        findings.extend(lint_file(path, relative_to_root(path)))

    print_report(findings)
    return 1 if findings else 0


if __name__ == "__main__":
    sys.exit(main())
