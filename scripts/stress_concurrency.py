import subprocess
import sys
import time
from pathlib import Path

SUITES = {
    "concurrency": ["tests/test_concurrency.py"],
    "critical": ["tests/test_api_security.py", "tests/test_concurrency.py"],
    "all": ["tests"],
}


def main() -> int:
    loops = 10
    suite_name = "concurrency"

    if len(sys.argv) > 1:
        try:
            loops = max(1, int(sys.argv[1]))
        except ValueError:
            suite_name = sys.argv[1].strip().lower()
    if len(sys.argv) > 2:
        try:
            loops = max(1, int(sys.argv[2]))
        except ValueError:
            print("Usage: python scripts/stress_concurrency.py [suite] [loops]")
            print(f"Available suites: {', '.join(SUITES.keys())}")
            return 2

    if suite_name not in SUITES:
        print(f"Unknown suite: {suite_name}")
        print(f"Available suites: {', '.join(SUITES.keys())}")
        return 2

    root = Path(__file__).resolve().parents[1]
    python_bin = root / ".venv" / "Scripts" / "python.exe"
    if not python_bin.exists():
        print("Virtualenv python not found at .venv/Scripts/python.exe")
        return 2

    cmd = [
        str(python_bin),
        "-m",
        "pytest",
        "-q",
        *SUITES[suite_name],
    ]

    started = time.time()
    for i in range(1, loops + 1):
        print(f"[{i}/{loops}] Running '{suite_name}' test suite...")
        proc = subprocess.run(cmd, cwd=root, capture_output=True, text=True)
        if proc.returncode != 0:
            print(f"\nFAILED at iteration {i}/{loops}\n")
            print(proc.stdout)
            print(proc.stderr)
            return proc.returncode
        print(f"[{i}/{loops}] OK")

    elapsed = time.time() - started
    print(f"\nAll {loops} '{suite_name}' iterations passed in {elapsed:.2f}s.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
