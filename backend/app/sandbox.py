"""Isolated code execution: throwaway container, no network, memory/CPU/pid limits, hard timeout, auto-clean."""
import subprocess, uuid
def run_python(code: str, timeout: int = 10) -> dict:
    name = f"sbx-{uuid.uuid4().hex[:10]}"
    cmd = ["docker", "run", "--rm", "-i", "--name", name, "--network", "none", "--memory", "128m", "--cpus", "0.5",
           "--pids-limit", "64", "--read-only", "--cap-drop", "ALL", "--security-opt", "no-new-privileges", "python:3.12-alpine", "python", "-"]
    try:
        p = subprocess.run(cmd, input=code[:20000], capture_output=True, text=True, timeout=timeout)
        return {"stdout": p.stdout[-4000:], "stderr": p.stderr[-4000:], "exit_code": p.returncode, "timed_out": False}
    except subprocess.TimeoutExpired:
        subprocess.run(["docker", "rm", "-f", name], capture_output=True)
        return {"stdout": "", "stderr": f"Stopped: exceeded {timeout}s limit", "exit_code": -1, "timed_out": True}
    except FileNotFoundError:
        return {"stdout": "", "stderr": "Docker is not installed or not on PATH", "exit_code": -1, "timed_out": False}
