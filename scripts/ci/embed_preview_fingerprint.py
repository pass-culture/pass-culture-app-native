#!/usr/bin/env python3
"""Embed the fingerprint computed by the prepare job in the native project, so the app and the QR code always share it."""

import json
import os
import plistlib
import re
import sys
from pathlib import Path

ANDROID_MANIFEST = Path("android/app/src/main/AndroidManifest.xml")


def embed_android(root, fingerprint):
    manifest = root / ANDROID_MANIFEST
    content = manifest.read_text()
    if content.count("</application>") != 1 or "com.hotupdater.FINGERPRINT_HASH" in content:
        raise SystemExit(f"Cannot embed the fingerprint hash in {manifest}")
    meta_data = f'<meta-data android:name="com.hotupdater.FINGERPRINT_HASH" android:value="{fingerprint}" />'
    manifest.write_text(content.replace("</application>", f"  {meta_data}\n  </application>"))


def embed_ios(root, fingerprint):
    ios = root / "ios"
    plists = [
        path
        for path in ios.rglob("Info.plist")
        if not {"Pods", "build"} & set(path.relative_to(ios).parts)
    ]
    if not plists:
        raise SystemExit("No iOS Info.plist to embed the fingerprint hash")
    for path in plists:
        info = plistlib.loads(path.read_bytes())
        info["HOT_UPDATER_FINGERPRINT_HASH"] = fingerprint
        path.write_bytes(plistlib.dumps(info, sort_keys=False))


EMBED = {"android": embed_android, "ios": embed_ios}


def embed(root, platform, fingerprint):
    if not re.fullmatch(r"[A-Za-z0-9_-]+", fingerprint):
        raise SystemExit("Invalid fingerprint hash")
    EMBED[platform](root, fingerprint)
    (root / "fingerprint.json").write_text(json.dumps({platform: {"hash": fingerprint}}) + "\n")


if __name__ == "__main__":
    embed(Path.cwd(), sys.argv[1], os.environ["FINGERPRINT_HASH"])
