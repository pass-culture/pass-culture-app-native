#!/usr/bin/env python3
"""Summarize maestro-runner shard reports as Markdown for the GitHub step summary."""

import argparse
import glob
import json
import math
import os
import sys

# Public list prices of the standard GitHub-hosted runners used by the shards, in USD per minute.
# Standard runners are free for public repositories: this is only shown as a reference.
LIST_PRICE_PER_MINUTE = {"android": 0.006, "ios": 0.062}


def load_json(path: str):
    with open(path, encoding="utf-8") as file:
        return json.load(file)


def format_duration(seconds: float) -> str:
    seconds = int(round(seconds))
    return f"{seconds // 60} min {seconds % 60:02d} s"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--platform", required=True)
    parser.add_argument("--reports-dir", required=True)
    parser.add_argument("--selection", help="JSON output of maestro_runner_flows.py --json")
    args = parser.parse_args()

    shards, flows = [], []
    for timing_path in sorted(glob.glob(os.path.join(args.reports_dir, "**", "timing.json"), recursive=True)):
        timing = load_json(timing_path)
        report_path = os.path.join(os.path.dirname(timing_path), "report.json")
        report_flows = load_json(report_path).get("flows", []) if os.path.exists(report_path) else []
        timing["passed"] = sum(1 for flow in report_flows if flow.get("status") == "passed")
        timing["failed"] = sum(1 for flow in report_flows if flow.get("status") != "passed")
        shards.append(timing)
        for flow in report_flows:
            flows.append({**flow, "shard": timing["shard"]})

    lines = [f"## maestro-runner · {args.platform}", ""]
    if not shards:
        lines.append("Aucun rapport de shard trouvé.")
        print("\n".join(lines))
        return 0

    shards.sort(key=lambda shard: shard["shard"])
    passed = [flow for flow in flows if flow.get("status") == "passed"]
    failed = [flow for flow in flows if flow.get("status") != "passed"]
    flaky = [flow for flow in passed if flow.get("attempts", 0) > 1]

    first_start = min(shard["job_start"] for shard in shards)
    last_end = max(shard["test_end"] for shard in shards)
    runner_minutes = sum(math.ceil((shard["test_end"] - shard["job_start"]) / 60) for shard in shards)
    list_price = runner_minutes * LIST_PRICE_PER_MINUTE.get(args.platform, 0)

    lines += [
        f"**{len(passed)}/{len(flows)} flows OK** · {len(failed)} en échec · {len(flaky)} OK après retry",
        "",
        "| Indicateur | Valeur |",
        "|---|---|",
        f"| Shards (1 device chacun) | {len(shards)} |",
        f"| Durée phase test (du 1er shard démarré au dernier terminé) | {format_duration(last_end - first_start)} |",
        f"| Shard le plus long (setup + tests) | {format_duration(max(s['test_end'] - s['job_start'] for s in shards))} |",
        f"| Minutes runner cumulées (hors build) | {runner_minutes} min |",
        f"| Coût | 0 $ (runners standards gratuits pour un repo public) · prix catalogue : {list_price:.2f} $ |",
        "",
        "| Shard | Flows | OK | KO | Setup (boot + install) | Tests | Code retour |",
        "|---|---|---|---|---|---|---|",
    ]
    for shard in shards:
        lines.append(
            f"| {shard['shard']} | {shard['flows']} | {shard['passed']} | {shard['failed']} "
            f"| {format_duration(shard['test_start'] - shard['job_start'])} "
            f"| {format_duration(shard['test_end'] - shard['test_start'])} | {shard['exit_code']} |"
        )

    if failed:
        lines += ["", "### Flows en échec", "", "| Flow | Shard | Erreur |", "|---|---|---|"]
        for flow in sorted(failed, key=lambda item: item.get("sourceFile", "")):
            error = (flow.get("error") or "").replace("|", "\\|").replace("\n", " ")[:200]
            lines.append(f"| `{flow.get('sourceFile', flow.get('name'))}` | {flow['shard']} | {error} |")

    if flaky:
        lines += ["", "### Flows OK après retry", ""]
        lines += [f"- `{flow.get('sourceFile')}` ({flow.get('attempts')} tentatives)" for flow in flaky]

    if args.selection and os.path.exists(args.selection):
        skipped = load_json(args.selection).get("skipped", [])
        if skipped:
            lines += ["", "### Flows non exécutés (commandes non supportées par maestro-runner)", ""]
            lines += [f"- `{item['flow']}` : {', '.join(item['reasons'])}" for item in skipped]

    print("\n".join(lines))
    return 0


if __name__ == "__main__":
    sys.exit(main())
