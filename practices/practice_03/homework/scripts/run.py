"""Real, isolated OpenCode A/B runs. Standard library only; no silent retries."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import platform
import shutil
import subprocess
import tempfile
import time
import urllib.request
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[1]
FILES = ("service.py", "test_service.py", "README.md", "Makefile")


def api(path, payload=None):
    data = None if payload is None else json.dumps(payload).encode()
    request = urllib.request.Request(
        "http://127.0.0.1:11434/api/" + path,
        data=data, headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(request, timeout=15) as response:
        return json.load(response)


def parse_events(text):
    """Parse current JSONL text events; errors never become model answers."""
    answers, calls, errors = [], [], []
    malformed = 0
    for line in text.splitlines():
        if not line.strip():
            continue
        try:
            event = json.loads(line)
        except json.JSONDecodeError:
            malformed += 1
            continue
        if not isinstance(event, dict):
            malformed += 1
            continue
        part = event.get("part") or {}
        if event.get("type") == "text":
            value = part.get("text") or event.get("text")
            if isinstance(value, str) and value.strip():
                answers.append(value.strip())
        if event.get("type") == "tool_use":
            state = part.get("state") or {}
            calls.append({"tool": part.get("tool"), "status": state.get("status"),
                          "input": state.get("input"), "error": state.get("error")})
        if event.get("type") == "error":
            errors.append(event.get("error") or event)
    return {"answer": "\n\n".join(answers), "tools": calls,
            "errors": errors, "malformed_lines": malformed}


def hashes(directory):
    return {name: hashlib.sha256((directory / name).read_bytes()).hexdigest()
            for name in FILES}


def environment(binary):
    version = subprocess.check_output([binary, "--version"], text=True).strip()
    tags = api("tags")["models"]
    return {"measured_at_utc": datetime.now(timezone.utc).isoformat(),
            "python": platform.python_version(), "platform": platform.platform(),
            "opencode": version, "ollama": api("version"),
            "model": api("show", {"model": "itmo-practice3"}),
            "model_tags": [tag for tag in tags if tag["name"] in
                           ("itmo-practice3:latest", "qwen3.5:2b")],
            "cpu": subprocess.check_output(["lscpu"], text=True),
            "memory": subprocess.check_output(["free", "-h"], text=True),
            "source_sha256": hashes(ROOT / "demo_b")}


def run_one(binary, variant, question, output, timeout):
    # Outside git repo: no ancestor opencode.json, no gold/report/results.
    with tempfile.TemporaryDirectory(prefix="itmo-p3-") as temporary:
        base = Path(temporary)
        workspace = base / "project"
        workspace.mkdir()
        for name in FILES:
            shutil.copy2(ROOT / "demo_b" / name, workspace / name)
        config = json.loads((ROOT / "opencode.json").read_text())
        agent = "local-" + variant.lower()
        config["default_agent"] = agent
        (workspace / "opencode.json").write_text(json.dumps(config, ensure_ascii=False))
        env = os.environ.copy()
        for key in list(env):
            if key.startswith(("OPENCODE_", "OPENAI_", "ANTHROPIC_", "OLLAMA_")):
                env.pop(key)
        # Separate config/data/state; the user's credentials/MCP/plugins are not loaded.
        for kind in ("CONFIG", "DATA", "STATE", "CACHE"):
            env["XDG_" + kind + "_HOME"] = str(base / kind.lower())
        env["HOME"] = str(base / "home")
        Path(env["HOME"]).mkdir()
        command = [binary, "run", "--standalone", "--agent", agent,
                   "--model", "ollama/itmo-practice3", "--format", "json", question]
        before = hashes(workspace)
        start = time.monotonic()
        timed_out = False
        # A process group includes the private server; timeout kills the whole group.
        process = subprocess.Popen(command, cwd=workspace, env=env,
                                   stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                   start_new_session=True)
        try:
            stdout, stderr = process.communicate(timeout=timeout)
        except subprocess.TimeoutExpired:
            import signal
            timed_out = True
            os.killpg(process.pid, signal.SIGKILL)
            stdout, stderr = process.communicate()
        elapsed = time.monotonic() - start
        stdout = stdout.decode("utf-8", errors="replace")
        stderr = stderr.decode("utf-8", errors="replace")
        # Keep originals locally. Publish normalized output, without ephemeral paths/IDs.
        Path(str(output) + ".jsonl").write_text(stdout)
        Path(str(output) + ".stderr.txt").write_text(stderr)
        parsed = parse_events(stdout)
        parsed = json.loads(json.dumps(parsed).replace(str(base), "<sandbox>"))
        parsed.update({"variant": variant, "question": question,
                       "exit_code": process.returncode, "timed_out": timed_out,
                       "wall_seconds": round(elapsed, 3),
                       "source_unchanged": before == hashes(workspace)})
        parsed["status"] = (
            "timeout" if timed_out else
            "error" if process.returncode or parsed["errors"] else
            "no_answer" if not parsed["answer"] else
            "answered"
        )
        return parsed


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--timeout", type=int, default=300)
    parser.add_argument("--demo", help="One arbitrary question, using B")
    args = parser.parse_args()
    binary = os.environ.get("OPENCODE") or shutil.which("opencode")
    if not binary:
        raise SystemExit("OpenCode not found; set OPENCODE to a native Linux binary")
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    output = ROOT / "results" / stamp
    raw = output / "raw"
    raw.mkdir(parents=True)
    metadata = environment(binary)  # Preflight failures stop, not fabricated results.
    # Full template/metadata can be large; retain locally, publish necessary details.
    model = metadata["model"]
    metadata["model"] = {key: model.get(key) for key in
                         ("details", "parameters", "capabilities", "modified_at")}
    (output / "environment.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2))
    questions = json.loads((ROOT / "gold.json").read_text())
    if args.demo:
        questions = [{"id": "demo", "question": args.demo}]
    results = []
    for question in questions:
        for variant in (["B"] if args.demo else ["A", "B"]):
            result = run_one(binary, variant, question["question"],
                             raw / (question["id"] + "." + variant), args.timeout)
            result["id"] = question["id"]
            results.append(result)
            (output / "answers.json").write_text(json.dumps(results, ensure_ascii=False, indent=2))
            print(f'{question["id"]}/{variant}: {result["status"]}, '
                  f'{result["wall_seconds"]}s', flush=True)
            if args.demo:
                print(result["answer"], flush=True)
    (ROOT / "results" / "LATEST").write_text(stamp + "\n")
    print(f"Results: {output}")
    if any(result["status"] != "answered" or not result["source_unchanged"] for result in results):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
