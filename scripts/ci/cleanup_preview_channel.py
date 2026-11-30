#!/usr/bin/env python3
"""Delete Hot Updater preview channel bundles (Firestore) then prune orphaned Storage."""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from typing import Any

CHANNEL_RE = re.compile(r"^PC-\d+$")
PLATFORMS = ("ios", "android")
DEFAULT_LIST_LIMIT = "100"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--channel", required=True, help="Preview channel (PC-XXXXX)")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="List actions without deleting bundles or pruning storage",
    )
    parser.add_argument(
        "--protect-newer-than",
        default="1h",
        help="storage prune protection window (default: 1h)",
    )
    return parser.parse_args()


def assert_preview_channel(channel: str) -> None:
    if not CHANNEL_RE.fullmatch(channel):
        raise SystemExit(
            f"Refusing cleanup: channel must match PC-<digits>, got {channel!r}"
        )


def run_hot_updater(args: list[str], *, check: bool = True) -> subprocess.CompletedProcess[str]:
    env = os.environ.copy()
    env.setdefault("NODE_ENV", "preview")
    # Prefer the local binary so Yarn does not wrap/pollute JSON stdout.
    command = ["yarn", "--silent", "hot-updater", *args]
    print("+", " ".join(command), flush=True)
    completed = subprocess.run(
        command,
        check=False,
        capture_output=True,
        text=True,
        env=env,
    )
    if check and completed.returncode != 0:
        details = (completed.stderr or completed.stdout or "").strip()
        raise SystemExit(
            f"hot-updater {' '.join(args)} failed ({completed.returncode}): {details}"
        )
    return completed


def extract_json_payload(text: str) -> Any:
    """Parse JSON that may be preceded by the Hot Updater CLI banner."""
    stripped = text.strip()
    if not stripped:
        return None
    try:
        return json.loads(stripped)
    except json.JSONDecodeError:
        pass
    for index, char in enumerate(stripped):
        if char not in "[{":
            continue
        try:
            return json.loads(stripped[index:])
        except json.JSONDecodeError:
            continue
    raise SystemExit(f"hot-updater output did not contain JSON:\n{stripped}")


def parse_bundle_list(stdout: str) -> list[dict[str, Any]]:
    payload = extract_json_payload(stdout)
    if payload is None:
        return []
    if isinstance(payload, list):
        return [item for item in payload if isinstance(item, dict)]
    if isinstance(payload, dict):
        for key in ("data", "bundles", "items"):
            value = payload.get(key)
            if isinstance(value, list):
                return [item for item in value if isinstance(item, dict)]
    raise SystemExit(f"Unexpected bundle list JSON shape: {type(payload).__name__}")


def bundle_id(bundle: dict[str, Any]) -> str | None:
    for key in ("id", "bundleId", "bundle_id"):
        value = bundle.get(key)
        if isinstance(value, str) and value:
            return value
    return None


def list_bundle_ids(channel: str) -> list[str]:
    ids: list[str] = []
    seen: set[str] = set()
    for platform in PLATFORMS:
        completed = run_hot_updater(
            [
                "bundle",
                "list",
                "--channel",
                channel,
                "--platform",
                platform,
                "--limit",
                DEFAULT_LIST_LIMIT,
                "--json",
            ]
        )
        for bundle in parse_bundle_list(completed.stdout):
            current_id = bundle_id(bundle)
            if current_id and current_id not in seen:
                seen.add(current_id)
                ids.append(current_id)
        if completed.stderr.strip():
            print(completed.stderr, file=sys.stderr, end="", flush=True)
    return ids


def delete_bundles(bundle_ids: list[str], *, dry_run: bool) -> None:
    if not bundle_ids:
        return
    if dry_run:
        print(f"Dry run: would delete {len(bundle_ids)} bundle(s): {', '.join(bundle_ids)}")
        return
    completed = run_hot_updater(["bundle", "delete", *bundle_ids, "--yes"])
    if completed.stdout.strip():
        print(completed.stdout, end="", flush=True)
    if completed.stderr.strip():
        print(completed.stderr, file=sys.stderr, end="", flush=True)


def prune_storage(*, dry_run: bool, protect_newer_than: str) -> None:
    args = ["storage", "prune", f"--protect-newer-than={protect_newer_than}"]
    if dry_run:
        args.append("--dry-run")
        print(f"Dry run: would run hot-updater {' '.join(args)}")
        completed = run_hot_updater(args, check=False)
    else:
        args.append("--yes")
        completed = run_hot_updater(args)
    if completed.stdout.strip():
        print(completed.stdout, end="", flush=True)
    if completed.stderr.strip():
        print(completed.stderr, file=sys.stderr, end="", flush=True)
    if completed.returncode != 0:
        raise SystemExit(completed.returncode)


def main() -> None:
    args = parse_args()
    assert_preview_channel(args.channel)
    bundle_ids = list_bundle_ids(args.channel)
    if not bundle_ids:
        print(f"No Hot Updater bundles on channel {args.channel}; nothing to clean.")
        return
    print(f"Found {len(bundle_ids)} bundle(s) on {args.channel}")
    delete_bundles(bundle_ids, dry_run=args.dry_run)
    prune_storage(dry_run=args.dry_run, protect_newer_than=args.protect_newer_than)
    print(f"Cleanup finished for channel {args.channel}")


if __name__ == "__main__":
    main()
