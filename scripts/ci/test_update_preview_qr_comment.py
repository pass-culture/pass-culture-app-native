import os
import unittest
from unittest.mock import patch
from urllib.parse import quote_plus, urlencode

import update_preview_qr_comment as preview

DOWNLOAD_URL = "https://appdistribution.firebase.google.com/testerapps/android"


def state_with_android_ready():
    return {**preview.read_state(""), "android": {"status": "ready", "url": DOWNLOAD_URL}}


class PreviewQrCommentTest(unittest.TestCase):
    def test_native_ready_build_shows_its_download_link(self):
        body = preview.render_comment(state_with_android_ready(), "abcdef1234567")

        self.assertIn(f'<a href="{DOWNLOAD_URL}">Lien App Distribution (Android)</a>', body)

    def test_native_ready_build_shows_a_qr_code_opening_the_preview_app(self):
        body = preview.render_comment(state_with_android_ready(), "abcdef1234567")

        deeplink = "passculturepreview://preview-install?platform=android&downloadUrl="
        self.assertIn(urlencode({"text": deeplink + quote_plus(DOWNLOAD_URL)}), body)

    def test_native_ready_build_shows_a_fallback_qr_code_to_the_download_link(self):
        body = preview.render_comment(state_with_android_ready(), "abcdef1234567")

        self.assertIn(urlencode({"text": DOWNLOAD_URL}), body)

    def test_native_ready_build_puts_channel_and_fingerprint_in_the_deeplink(self):
        state = {
            **preview.read_state(""),
            "android": {
                "status": "ready",
                "url": DOWNLOAD_URL,
                "channel": "pc-1",
                "fingerprint": "abc",
            },
        }

        body = preview.render_comment(state, "abcdef1234567")

        deeplink = preview.deeplink("android", DOWNLOAD_URL, "pc-1", "abc")
        self.assertIn(urlencode({"text": deeplink}), body)

    def test_install_fallback_is_omitted_without_a_native_build(self):
        body = preview.render_comment(preview.read_state(""), "abcdef1234567")

        self.assertNotIn("<details>", body)

    def test_native_ready_build_requires_channel_and_fingerprint(self):
        env = {
            "PR_NUMBER": "1",
            "PLATFORM": "android",
            "STATUS": "ready",
            "DOWNLOAD_URL": DOWNLOAD_URL,
            "GITHUB_SERVER_URL": "https://github.com",
            "GITHUB_REPOSITORY": "owner/repo",
            "GITHUB_RUN_ID": "1",
        }

        with patch.dict(os.environ, env, clear=True), patch.object(preview, "github", return_value=[]):
            with self.assertRaisesRegex(SystemExit, "PREVIEW_CHANNEL and FINGERPRINT"):
                preview.main()

    def test_state_is_read_back_from_the_rendered_comment(self):
        state = state_with_android_ready()

        body = preview.render_comment(state, "abcdef1234567")

        self.assertEqual(preview.read_state(body), state)


if __name__ == "__main__":
    unittest.main()
