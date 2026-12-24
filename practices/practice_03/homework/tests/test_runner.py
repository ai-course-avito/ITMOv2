import importlib.util
import json
from pathlib import Path
import unittest
from unittest.mock import Mock, patch
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("runner", ROOT / "scripts/run.py")
runner = importlib.util.module_from_spec(spec)
spec.loader.exec_module(runner)


class RunnerTest(unittest.TestCase):
    def test_text_and_tool(self):
        events = [
            {"type": "tool_use", "part": {"tool": "read", "state": {
                "status": "completed", "input": {"filePath": "service.py"}}}},
            {"type": "text", "part": {"text": "Ответ"}},
        ]
        result = runner.parse_events("\n".join(map(json.dumps, events)))
        self.assertEqual(result["answer"], "Ответ")
        self.assertEqual(result["tools"][0]["input"]["filePath"], "service.py")

    def test_error_is_not_an_answer(self):
        result = runner.parse_events('{"type":"error","error":{"message":"refused"}}')
        self.assertFalse(result["answer"])
        self.assertTrue(result["errors"])

    def test_malformed(self):
        self.assertEqual(runner.parse_events("oops\n[]")["malformed_lines"], 2)

    def test_gold_not_in_sandbox(self):
        self.assertNotIn("gold.json", runner.FILES)
        self.assertNotIn("REPORT.md", runner.FILES)

    def test_configs_match_except_system(self):
        config = json.loads((ROOT / "opencode.json").read_text())
        a = config["agents"]["local-a"]
        b = config["agents"]["local-b"]
        self.assertEqual(a["steps"], b["steps"])
        self.assertNotEqual(a["system"], b["system"])
        self.assertEqual(config["providers"]["ollama"]["settings"]["baseURL"],
                         "http://127.0.0.1:11434/v1")

    def test_questions(self):
        self.assertEqual(len(json.loads((ROOT / "gold.json").read_text())), 5)

    def invoke_fake(self, variant="A", exit_code=0, timeout=False):
        process = Mock(pid=12345, returncode=exit_code)
        response = (b'{"type":"text","part":{"text":"answer"}}\n', b"")
        process.communicate.side_effect = (
            [subprocess.TimeoutExpired("fake", 1), response] if timeout else [response]
        )

        def inspect_launch(command, **kwargs):
            sandbox = Path(kwargs["cwd"])
            self.assertEqual(set(path.name for path in sandbox.iterdir()),
                             set(runner.FILES) | {"opencode.json"})
            self.assertIn("--standalone", command)
            self.assertNotEqual(kwargs["env"]["HOME"], str(Path.home()))
            self.assertTrue(kwargs["start_new_session"])
            return process

        with tempfile.TemporaryDirectory() as temporary:
            output = Path(temporary) / ("q1." + variant)
            with patch.object(runner.subprocess, "Popen", side_effect=inspect_launch), \
                    patch.object(runner.os, "killpg", create=True) as kill:
                result = runner.run_one("fake", variant, "question", output, 1)
                if timeout:
                    kill.assert_called_once()
            self.assertTrue(Path(str(output) + ".jsonl").exists())
            self.assertFalse((Path(temporary) / "q1.jsonl").exists())
        return result

    def test_run_preserves_variant_and_isolation(self):
        result = self.invoke_fake()
        self.assertEqual(result["status"], "answered")
        self.assertTrue(result["source_unchanged"])

    def test_run_does_not_hide_nonzero_exit(self):
        self.assertEqual(self.invoke_fake(exit_code=1)["status"], "error")

    def test_run_timeout_keeps_partial_answer_as_failure(self):
        result = self.invoke_fake(exit_code=-9, timeout=True)
        self.assertEqual(result["status"], "timeout")
        self.assertTrue(result["answer"])

    def test_permissions_only_allow_read_discovery(self):
        config = json.loads((ROOT / "opencode.json").read_text())
        self.assertEqual({rule["action"] for rule in config["permissions"]
                          if rule["effect"] == "allow"}, {"read", "glob", "grep"})
        self.assertEqual(config["permissions"][-1],
                         {"action": "external_directory", "resource": "*", "effect": "deny"})


if __name__ == "__main__":
    unittest.main()
