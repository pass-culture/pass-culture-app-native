#!/usr/bin/env python3
"""Create or update the sticky PR comment with Web/iOS/Android preview QR codes."""

import json
import os
import re
import urllib.error
import urllib.request
from urllib.parse import urlencode

MARKER = "<!-- sticky-preview-builds -->"
STATE_PATTERN = re.compile(r"<!-- preview-state (.*?) -->")
SPINNER_URL = "https://cdnjs.cloudflare.com/ajax/libs/lightbox2/2.12.0/images/loading.gif"
PLATFORM_LABELS = {"web": "Web", "ios": "iOS", "android": "Android"}
IDLE = {"status": "idle", "url": ""}


def github(method, path, body=None):
    request = urllib.request.Request(
        f"https://api.github.com/repos/{os.environ['GITHUB_REPOSITORY']}/{path}",
        data=json.dumps(body).encode() if body else None,
        method=method,
        headers={
            "Accept": "application/vnd.github+json",
            "Authorization": f"Bearer {os.environ['GITHUB_TOKEN']}",
        },
    )
    try:
        # nosemgrep: python.lang.security.audit.dynamic-urllib-use-detected.dynamic-urllib-use-detected -- URL always starts with https://api.github.com
        with urllib.request.urlopen(request) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        details = error.read().decode(errors="replace")
        raise SystemExit(f"GitHub API {method} {path} failed: {error.code} {details}") from error


def find_sticky_comment(pr_number):
    page = 1
    while comments := github("GET", f"issues/{pr_number}/comments?per_page=100&page={page}"):
        for comment in comments:
            if MARKER in comment["body"]:
                return comment
        page += 1
    return None


def read_state(comment_body):
    match = STATE_PATTERN.search(comment_body)
    try:
        saved = json.loads(match.group(1)) if match else {}
    except json.JSONDecodeError:
        saved = {}
    return {platform: saved.get(platform, IDLE) for platform in PLATFORM_LABELS}


def image(src, alt, size):
    return f'<img src="{src}" alt="{alt}" width="{size}" height="{size}" />'


def qr_code(payload, alt):
    query = urlencode({"text": payload, "size": "220", "margin": "2", "ecLevel": "M"})
    return image(f"https://quickchart.io/qr?{query}", alt, 180)


def deeplink(platform, download_url, channel="", fingerprint=""):
    params = {"platform": platform, "downloadUrl": download_url}
    if channel:
        params["channel"] = channel
    if fingerprint:
        params["fingerprint"] = fingerprint
    return f"passculturepreview://preview-install?{urlencode(params)}"


def table_row(contents, valign="middle", height=None):
    height_attribute = f' height="{height}"' if height else ""
    cells = [
        f'<td align="center" valign="{valign}" width="220"{height_attribute}>{content}</td>'
        for content in contents
    ]
    return "\n".join(["<tr>", *cells, "</tr>"])


def table(*rows):
    return "\n".join(["<table>", *rows, "</table>"])


def label_row(platforms):
    return table_row(f"<strong>{PLATFORM_LABELS[platform]}</strong>" for platform in platforms)


def render_platform(platform, build):
    label, status, url = PLATFORM_LABELS[platform], build["status"], build["url"]
    if status == "building":
        spinner = image(SPINNER_URL, f"Build {label} en cours", 24)
        return spinner, f'<em>Build {label} en cours…</em><br/><a href="{url}">Voir le job</a>'
    if status == "ready" and platform == "web":
        return qr_code(url, f"QR {label}"), f'<a href="{url}">Ouvrir la preview ({label})</a>'
    if status == "ready":
        qr = qr_code(
            deeplink(platform, url, build.get("channel", ""), build.get("fingerprint", "")),
            f"QR {label}",
        )
        return qr, f'<a href="{url}">Lien App Distribution ({label})</a>'
    if status == "failed":
        return "&nbsp;", f"❌ Build {label} échoué"
    return "&nbsp;", f"_En attente du label `preview {platform}`_"


def render_install_fallback(state):
    ready = [platform for platform in ("ios", "android") if state[platform]["status"] == "ready"]
    if not ready:
        return ""
    qr_codes = [
        qr_code(state[platform]["url"], f"QR App Distribution {PLATFORM_LABELS[platform]}")
        for platform in ready
    ]
    return "\n".join(
        [
            "<details>",
            "<summary>App de preview pas encore installée ?</summary>",
            "",
            table(label_row(ready), table_row(qr_codes, height=180)),
            "",
            "</details>",
        ]
    )


def render_comment(state, commit_sha):
    visuals, descriptions = zip(*(render_platform(*platform) for platform in state.items()))
    rows = [label_row(state)]
    if any(visual != "&nbsp;" for visual in visuals):
        rows.append(table_row(visuals, height=180))
    rows.append(table_row(descriptions, valign="top"))
    return "\n".join(
        [
            MARKER,
            f"<!-- preview-state {json.dumps(state)} -->",
            "## Preview builds",
            "",
            '<div align="center">',
            "",
            table(*rows),
            "",
            render_install_fallback(state),
            "",
            f"_Commit: `{commit_sha[:7]}`_",
            "",
            "</div>",
            "",
        ]
    )


def main():
    env = os.environ
    pr_number, platform, status = env["PR_NUMBER"], env.get("PLATFORM"), env.get("STATUS")
    download_url = env.get("DOWNLOAD_URL", "")
    if status == "ready" and not download_url:
        raise SystemExit("DOWNLOAD_URL is required when STATUS is ready")

    comment = find_sticky_comment(pr_number)
    if not platform and not comment:
        return
    state = read_state(comment["body"] if comment else "")

    if platform:
        run_url = "{GITHUB_SERVER_URL}/{GITHUB_REPOSITORY}/actions/runs/{GITHUB_RUN_ID}".format(**env)
        urls = {"building": run_url, "ready": download_url, "failed": ""}
        entry = {"status": status, "url": urls[status]}
        if status == "ready" and platform in ("ios", "android"):
            channel, fingerprint = env.get("PREVIEW_CHANNEL", ""), env.get("FINGERPRINT", "")
            if not channel or not fingerprint:
                raise SystemExit("PREVIEW_CHANNEL and FINGERPRINT are required when STATUS is ready")
            entry["channel"] = channel
            entry["fingerprint"] = fingerprint
        state[platform] = entry

    labels = {label["name"] for label in github("GET", f"issues/{pr_number}/labels?per_page=100")}
    for name, build in state.items():
        if build["status"] == "building" and f"preview {name}" not in labels:
            state[name] = IDLE

    body = {"body": render_comment(state, env["GITHUB_SHA"])}
    if comment:
        github("PATCH", f"issues/comments/{comment['id']}", body)
    else:
        github("POST", f"issues/{pr_number}/comments", body)


if __name__ == "__main__":
    main()
