#!/usr/bin/env python3
"""Delete Hot Updater preview channel bundles (Storage then Firestore).

firebaseStorage in Hot Updater 0.36.x does not implement listObjects, so
`storage prune` is unavailable. Cleanup deletes the gs:// objects referenced by
each bundle record, then deletes the Firestore records (which also GC empty
channels / target_app_versions).
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from typing import Any

CHANNEL_RE = re.compile(r"^PC-\d+$")
GS_URI_RE = re.compile(r"^gs://[^/\s]+/.+")
PLATFORMS = ("ios", "android")
DEFAULT_LIST_LIMIT = "100"
STORAGE_URI_KEYS = (
    "storageUri",
    "storage_uri",
    "manifestStorageUri",
    "manifest_storage_uri",
    "patchStorageUri",
    "patch_storage_uri",
    "assetBaseStorageUri",
    "asset_base_storage_uri",
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--channel", required=True, help="Preview channel (PC-XXXXX)")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="List actions without deleting bundles or storage objects",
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
    # Same invocation as deploy workflows. Avoid `yarn --silent hot-updater`:
    # Yarn 4 treats that as an unknown built-in command.
    command = ["yarn", "hot-updater", *args]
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


def storage_uris_from_bundle(bundle: dict[str, Any]) -> list[str]:
    uris: list[str] = []
    for key in STORAGE_URI_KEYS:
        value = bundle.get(key)
        if isinstance(value, str) and GS_URI_RE.fullmatch(value):
            uris.append(value)
    return uris


def list_bundles(channel: str) -> list[dict[str, Any]]:
    bundles: list[dict[str, Any]] = []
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
            if current_id and current_id in seen:
                continue
            if current_id:
                seen.add(current_id)
            bundles.append(bundle)
        if completed.stderr.strip():
            print(completed.stderr, file=sys.stderr, end="", flush=True)
    return bundles


def delete_storage_uris(uris: list[str], *, dry_run: bool) -> None:
    unique_uris = list(dict.fromkeys(uris))
    if not unique_uris:
        print("No Storage URIs found on bundle records; skipping GCS delete.")
        return
    for uri in unique_uris:
        if dry_run:
            print(f"Dry run: would delete storage object(s) at {uri}")
            continue
        # Match firebaseStorage.delete(): treat the key as a prefix.
        command = ["gcloud", "storage", "rm", "-r", "--quiet", uri]
        print("+", " ".join(command), flush=True)
        completed = subprocess.run(command, check=False, capture_output=True, text=True)
        if completed.stdout.strip():
            print(completed.stdout, end="", flush=True)
        if completed.stderr.strip():
            print(completed.stderr, file=sys.stderr, end="", flush=True)
        # 1 = not found is fine (already gone / concurrent cleanup).
        if completed.returncode not in (0, 1):
            raise SystemExit(
                f"gcloud storage rm failed for {uri} ({completed.returncode})"
            )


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


def main() -> None:
    args = parse_args()
    assert_preview_channel(args.channel)
    bundles = list_bundles(args.channel)
    if not bundles:
        print(f"No Hot Updater bundles on channel {args.channel}; nothing to clean.")
        return

    bundle_ids = [bundle_id(bundle) for bundle in bundles]
    resolved_ids = [current_id for current_id in bundle_ids if current_id]
    storage_uris = [
        uri for bundle in bundles for uri in storage_uris_from_bundle(bundle)
    ]

    print(f"Found {len(resolved_ids)} bundle(s) on {args.channel}")
    delete_storage_uris(storage_uris, dry_run=args.dry_run)
    delete_bundles(resolved_ids, dry_run=args.dry_run)
    print(f"Cleanup finished for channel {args.channel}")


if __name__ == "__main__":
    main()
