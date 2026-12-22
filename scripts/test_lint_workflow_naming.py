import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import lint_workflow_naming as lint


CI_ENTRY = "name: 1 [CI] PR checks\n\non:\n  pull_request:\n"
CI_REUSABLE = "name: 3 [CI] Lint and type checks\n\non:\n  workflow_call:\n"
SLACK_REUSABLE = "name: 3 [Slack] Post message\n\non:\n  workflow_call:\n"


class LintWorkflowNamingTest(unittest.TestCase):
    def messages(self, filename, content):
        return [finding.message for finding in lint.lint_workflow(filename, content)]

    def test_valid_ci_entry_workflow(self):
        self.assertEqual(self.messages("ci_check_pr.yml", CI_ENTRY), [])

    def test_valid_quoted_cd_title(self):
        content = "name: '1 [CD] Deploy PR preview'\n\non:\n  pull_request:\n"
        self.assertEqual(self.messages("cd_deploy_pr_preview.yml", content), [])

    def test_valid_reusable_ci_workflow(self):
        self.assertEqual(self.messages("ci_sub_lint.yml", CI_REUSABLE), [])

    def test_valid_reusable_slack_workflow(self):
        self.assertEqual(self.messages("slack_sub_post_message.yml", SLACK_REUSABLE), [])

    def test_reusable_ci_workflow_requires_sub_prefix(self):
        content = "name: 1 [CI] Lint and type checks\n\non:\n  workflow_call:\n"
        self.assertEqual(
            self.messages("ci_lint.yml", content),
            ["reusable workflows must use the ci_sub_ prefix"],
        )

    def test_sub_prefix_requires_workflow_call(self):
        content = "name: 3 [CI] Lint and type checks\n\non:\n  pull_request:\n"
        self.assertEqual(
            self.messages("ci_sub_lint.yml", content),
            ["ci_sub_ workflows must be triggered by workflow_call"],
        )

    def test_reusable_slack_workflow_requires_sub_prefix(self):
        content = "name: 4 [Slack] Post message\n\non:\n  workflow_call:\n"
        self.assertEqual(
            self.messages("slack_post_message.yml", content),
            ["reusable workflows must use the slack_sub_ prefix"],
        )

    def test_title_tag_must_match_filename_category(self):
        content = "name: 1 [CD] PR checks\n\non:\n  pull_request:\n"
        self.assertEqual(
            self.messages("ci_check_pr.yml", content),
            ["title tag must be [CI]"],
        )

    def test_entry_ci_title_must_use_entry_numbers(self):
        content = "name: 3 [CI] PR checks\n\non:\n  pull_request:\n"
        self.assertEqual(
            self.messages("ci_check_pr.yml", content),
            ["title must start with 0 or 1 or 2"],
        )

    def test_reusable_ci_title_must_start_with_3(self):
        content = "name: 1 [CI] Lint and type checks\n\non:\n  workflow_call:\n"
        self.assertEqual(
            self.messages("ci_sub_lint.yml", content),
            ["title must start with 3"],
        )

    def test_slack_entry_title_must_start_with_4(self):
        content = "name: 1 [Slack] Post message\n\non:\n  workflow_dispatch:\n"
        self.assertEqual(
            self.messages("slack_post_message.yml", content),
            ["title must start with 4"],
        )

    def test_filename_must_be_snake_case(self):
        self.assertEqual(
            self.messages("ci-check-pr.yml", CI_ENTRY),
            [
                "filename must be snake_case, for example ci_check_pr.yml",
                "filename must start with one of: ci, cd, slack, docker, test",
            ],
        )

    def test_unknown_filename_is_an_error(self):
        content = "name: '2 [pull/pr] Initiate workflow'\n\non:\n  push:\n"
        self.assertEqual(
            self.messages("dev_on_push_workflow_main.yml", content),
            ["filename must start with one of: ci, cd, slack, docker, test"],
        )

    def test_missing_name_is_an_error(self):
        self.assertEqual(
            self.messages("ci_check_pr.yml", "on:\n  pull_request:\n"),
            ["workflow is missing a name field"],
        )

    def test_all_errors_are_reported(self):
        self.assertEqual(
            self.messages("dev_on_pull_request_semgrep.yml", "name: Semgrep\n\non:\n  pull_request:\n"),
            [
                "filename must start with one of: ci, cd, slack, docker, test",
                'title must match "{number} [{tag}] {description}"',
            ],
        )

    def test_inline_workflow_call_is_detected(self):
        workflow = lint.parse_workflow("name: 3 [CI] Compute changes\n\non: workflow_call\n")
        self.assertTrue(workflow.is_reusable)

    def test_workflow_call_list_is_detected(self):
        workflow = lint.parse_workflow("name: 3 [CI] Compute changes\n\non: [push, workflow_call]\n")
        self.assertTrue(workflow.is_reusable)

    def test_name_after_on_block_is_parsed(self):
        workflow = lint.parse_workflow("on:\n  workflow_call:\n\nname: 3 [CI] Compute changes\n")
        self.assertEqual(workflow.name, "3 [CI] Compute changes")
        self.assertTrue(workflow.is_reusable)

    def test_workflow_call_inside_a_job_script_is_ignored(self):
        content = "name: 1 [CI] PR checks\n\non:\n  pull_request:\n\njobs:\n  lint:\n    steps:\n      - run: |\n          workflow_call:\n"
        workflow = lint.parse_workflow(content)
        self.assertFalse(workflow.is_reusable)


if __name__ == "__main__":
    unittest.main()
