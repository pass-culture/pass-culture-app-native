#!/usr/bin/env python3
"""List the Maestro flows to run with maestro-runner, optionally for one shard.

Flows come from `.maestro/tests/config.yaml` (same selection as Maestro Cloud).
Web flows and flows using commands maestro-runner does not support (directly or
through a nested runFlow) are left out and reported.
"""

from __future__ import annotations

import argparse
import glob
import json
import os
import re
import sys

TESTS_DIR = ".maestro/tests"
UNSUPPORTED_PATTERNS = {
    "extractTextWithAI": re.compile(r"^\s*-?\s*extractTextWithAI\s*:", re.MULTILINE),
    "assertWithAI": re.compile(r"^\s*-?\s*assertWithAI\s*:", re.MULTILINE),
    "assertNoDefectsWithAI": re.compile(r"^\s*-?\s*assertNoDefectsWithAI\b", re.MULTILINE),
    "faker": re.compile(r"\$\{\s*faker\."),
}
NESTED_FLOW_PATTERN = re.compile(r"(?:runFlow|file)\s*:\s*['\"]?([^'\"\s#]+\.ya?ml)")


def read(path: str) -> str:
    with open(path, encoding="utf-8") as file:
        return file.read()


def config_globs(tests_dir: str) -> list[str]:
    patterns, in_flows = [], False
    for line in read(os.path.join(tests_dir, "config.yaml")).splitlines():
        if re.match(r"^flows\s*:", line):
            in_flows = True
            continue
        if in_flows:
            item = re.match(r"^\s+-\s*['\"]?([^'\"#]+?)['\"]?\s*$", line)
            if item:
                patterns.append(item.group(1))
            elif line.strip() and not line.startswith(" "):
                in_flows = False
    return patterns


def header(content: str) -> str:
    return content.split("\n---", 1)[0]


def tags_of(content: str) -> set[str]:
    tags, in_tags = set(), False
    for line in header(content).splitlines():
        if re.match(r"^tags\s*:", line):
            in_tags = True
            continue
        if in_tags:
            item = re.match(r"^\s+-\s*['\"]?([^'\"#]+?)['\"]?\s*$", line)
            if item:
                tags.add(item.group(1))
            elif line.strip():
                in_tags = False
    return tags


def unsupported_reasons(path: str, seen: set[str] | None = None) -> set[str]:
    seen = seen if seen is not None else set()
    path = os.path.normpath(path)
    if path in seen or not os.path.exists(path):
        return set()
    seen.add(path)
    content = read(path)
    reasons = {name for name, pattern in UNSUPPORTED_PATTERNS.items() if pattern.search(content)}
    for nested in NESTED_FLOW_PATTERN.findall(content):
        reasons |= unsupported_reasons(os.path.join(os.path.dirname(path), nested), seen)
    return reasons


def split_tags(value: str) -> set[str]:
    return {tag for tag in re.split(r"[,\s]+", value or "") if tag}


def select_flows(tests_dir: str, include_tags: set[str], exclude_tags: set[str]):
    flows = sorted(
        {
            path
            for pattern in config_globs(tests_dir)
            for path in glob.glob(os.path.join(tests_dir, pattern))
            if path.endswith((".yml", ".yaml"))
        }
    )
    selected, skipped = [], []
    for path in flows:
        content = read(path)
        tags = tags_of(content)
        if re.search(r"^url\s*:", header(content), re.MULTILINE):
            continue
        if include_tags and not tags & include_tags:
            continue
        if tags & exclude_tags:
            continue
        reasons = unsupported_reasons(path)
        if reasons:
            skipped.append({"flow": path, "reasons": sorted(reasons)})
        else:
            selected.append(path)
    return selected, skipped


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--tests-dir", default=TESTS_DIR)
    parser.add_argument("--include-tags", default="", help="Comma or space separated tags")
    parser.add_argument("--exclude-tags", default="", help="Comma or space separated tags")
    parser.add_argument("--shard-index", type=int, default=1, help="1-based shard index")
    parser.add_argument("--shard-total", type=int, default=1)
    parser.add_argument("--json", action="store_true", help="Print the whole selection as JSON")
    args = parser.parse_args()

    if not 1 <= args.shard_index <= args.shard_total:
        parser.error("--shard-index must be between 1 and --shard-total")

    selected, skipped = select_flows(
        args.tests_dir, split_tags(args.include_tags), split_tags(args.exclude_tags)
    )

    if args.json:
        json.dump({"selected": selected, "skipped": skipped}, sys.stdout, indent=2)
        print()
        return 0

    # Round-robin over the sorted list spreads each feature folder across shards
    for path in selected[args.shard_index - 1 :: args.shard_total]:
        print(path)
    return 0


if __name__ == "__main__":
    sys.exit(main())
