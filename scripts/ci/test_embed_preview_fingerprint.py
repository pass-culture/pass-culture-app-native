import json
import plistlib
import shutil
import tempfile
import unittest
import xml.etree.ElementTree as ElementTree
from pathlib import Path

import embed_preview_fingerprint

REPOSITORY = Path(__file__).resolve().parents[2]
ANDROID = "{http://schemas.android.com/apk/res/android}"


class EmbedPreviewFingerprintTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)

    def test_android_hash_is_added_to_the_manifest(self):
        manifest = self.root / embed_preview_fingerprint.ANDROID_MANIFEST
        manifest.parent.mkdir(parents=True)
        shutil.copy(REPOSITORY / embed_preview_fingerprint.ANDROID_MANIFEST, manifest)

        embed_preview_fingerprint.embed(self.root, "android", "abc123")

        meta_data = {
            item.get(f"{ANDROID}name"): item.get(f"{ANDROID}value")
            for item in ElementTree.parse(manifest).findall("application/meta-data")
        }
        self.assertEqual(meta_data["com.hotupdater.FINGERPRINT_HASH"], "abc123")
        self.assertEqual(self.read_fingerprint_json(), {"android": {"hash": "abc123"}})

    def test_ios_hash_is_added_to_the_app_plists_only(self):
        app = self.write_plist("ios/PassCulture/Info.plist")
        pod = self.write_plist("ios/Pods/Some/Info.plist")

        embed_preview_fingerprint.embed(self.root, "ios", "abc123")

        self.assertEqual(
            plistlib.loads(app.read_bytes()),
            {"CFBundleName": "app", "HOT_UPDATER_FINGERPRINT_HASH": "abc123"},
        )
        self.assertEqual(plistlib.loads(pod.read_bytes()), {"CFBundleName": "app"})
        self.assertEqual(self.read_fingerprint_json(), {"ios": {"hash": "abc123"}})

    def test_invalid_hash_is_rejected(self):
        with self.assertRaisesRegex(SystemExit, "Invalid fingerprint hash"):
            embed_preview_fingerprint.embed(self.root, "android", 'abc" />')

    def write_plist(self, path):
        plist = self.root / path
        plist.parent.mkdir(parents=True)
        plist.write_bytes(plistlib.dumps({"CFBundleName": "app"}))
        return plist

    def read_fingerprint_json(self):
        return json.loads((self.root / "fingerprint.json").read_text())


if __name__ == "__main__":
    unittest.main()
