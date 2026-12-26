"""Chapter 18. No serial I/O. Only 'build' can invoke an external program."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
BOARD = "esp32:esp32:esp32"
CORE = "3.3.5"
COUNT = 10
PERIOD = 500
TOLERANCE = 25
PORT = r"(?:COM[1-9][0-9]*|/dev/tty(?:USB|ACM)[0-9]+|/dev/cu\.[a-zA-Z0-9_.-]+)"
IDENTIFIER = r"[A-Za-z0-9][A-Za-z0-9_-]{0,31}"


def sketch_id():
    source = (ROOT / "Heartbeat" / "Heartbeat.ino").read_text(encoding="utf-8")
    match = re.search(r'^constexpr char BUILD_ID\[\] = "(' + IDENTIFIER + r')";$', source, re.M)
    if not match:
        raise ValueError("Check the BUILD_ID declaration")
    return match[1]


def sample(build_id, drop=None):
    for seq in range(1, COUNT + 1):
        if seq != drop:
            yield f"HB {build_id} {seq} {seq * PERIOD}"


def check(lines, expect):
    """Return every failed condition. Input must be a clean log, not monitor UI."""
    previous = None
    count = 0
    errors = []
    for index, line in enumerate(lines, 1):
        if not line.strip():
            continue
        match = re.fullmatch(r"HB (\S+) ([0-9]{1,10}) ([0-9]{1,10})", line.strip())
        if not match:
            errors.append(f"line {index}: malformed heartbeat")
            continue
        build_id, seq, ms = match.groups()
        seq, ms = int(seq), int(ms)
        if seq >= 2**32 or ms >= 2**32:
            errors.append(f"line {index}: outside uint32")
            continue
        if build_id != expect:
            errors.append(f"line {index}: expected build {expect}, got {build_id}")
        if previous is not None:
            old_seq, old_ms = previous
            # The device uses unsigned 32-bit counters.
            if (seq - old_seq) % 2**32 != 1:
                errors.append(f"line {index}: seq {old_seq} -> {seq}")
            interval = (ms - old_ms) % 2**32
            if abs(interval - PERIOD) > TOLERANCE:
                errors.append(f"line {index}: interval {interval} ms")
        previous = seq, ms
        count += 1
    if count < COUNT:
        errors.append(f"need at least {COUNT} frames, got {count}")
    return errors


def manifest(directory):
    binaries = sorted(directory.glob("*.bin"))
    if not (directory / "Heartbeat.ino.bin").is_file():
        raise ValueError("Missing Heartbeat.ino.bin")
    files = [ROOT / "Heartbeat" / "Heartbeat.ino", *binaries]
    return {"build": sketch_id(), "fqbn": BOARD, "core": CORE,
            "sha256": {f.name: hashlib.sha256(f.read_bytes()).hexdigest() for f in files}}


def build():
    """An explicit compile, never an upload. Refuse to reuse old build folders."""
    result = subprocess.run(["arduino-cli", "core", "list", "--no-color"],
                            check=True, text=True, capture_output=True)
    if not re.search(r"^esp32:esp32\s+" + re.escape(CORE) + r"(?:\s|$)", result.stdout, re.M):
        raise ValueError(f"Install esp32:esp32@{CORE} in the selected CLI environment first")
    directory = ROOT / "output" / sketch_id()
    directory.mkdir(parents=True, exist_ok=False)
    subprocess.run(["arduino-cli", "compile", "--fqbn", BOARD, "--output-dir",
                    str(directory), "Heartbeat"], cwd=ROOT, check=True)
    data = json.dumps(manifest(directory), indent=2)
    (directory / "manifest.json").write_text(data + "\n", encoding="utf-8")
    print(data)


def plan(port):
    """Print a command only after two manual checks. Never open or probe the port."""
    if not re.fullmatch(PORT, port):
        raise ValueError("Specify a supported USB serial port explicitly")
    if not sys.stdin.isatty():
        raise ValueError("Requires an interactive human at the keyboard")
    name = sketch_id()
    directory = ROOT / "output" / name
    saved = json.loads((directory / "manifest.json").read_text(encoding="utf-8"))
    if saved != manifest(directory):
        raise ValueError("Build or source changed. Review and build a fresh version")
    print(json.dumps(saved, indent=2))
    print("Check board label, USB cable, disconnected peripherals and known recovery build.")
    if input("Type the verified port again: ") != port:
        raise ValueError("Cancelled: port mismatch")
    confirm = f"ALLOW {name} {port}"
    if input(f"Uploading replaces the current program. Type {confirm} to prepare only: ") != confirm:
        raise ValueError("Cancelled: no confirmation")
    if saved != manifest(directory):
        raise ValueError("Files changed during review")
    print("Not executed. Review again in the agent-lab directory before manual upload:")
    print(f"arduino-cli upload --fqbn {BOARD} --port {port} --input-dir output/{name} Heartbeat")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    modes = cli.add_subparsers(dest="mode", required=True)
    modes.add_parser("demo", help="run good and defective simulated logs")
    stream = modes.add_parser("sample", help="print simulated frames")
    stream.add_argument("--drop", type=int, choices=range(1, COUNT + 1))
    verify = modes.add_parser("check", help="validate a saved text log")
    verify.add_argument("file", type=Path)
    verify.add_argument("--expect", required=True, help="independently selected build ID")
    modes.add_parser("build", help="run Arduino CLI compile, never upload")
    preview = modes.add_parser("plan", help="print a manual upload command only")
    preview.add_argument("--port", required=True)
    args = cli.parse_args()
    if args.mode == "sample":
        print("\n".join(sample(sketch_id(), args.drop)))
    elif args.mode == "demo":
        for drop in (None, 3):
            errors = check(sample(sketch_id(), drop), sketch_id())
            print("SIMULATED", "drop=" + str(drop), "REJECT" if errors else "PASS")
            for error in errors:
                print(" ", error)
            if bool(errors) != (drop is not None):
                raise ValueError("Unexpected checker result")
    elif args.mode == "check":
        if not args.file.is_file():
            raise ValueError("Use a regular saved text file")
        with args.file.open(encoding="utf-8-sig") as log:
            errors = check(log, args.expect)
        if errors:
            raise ValueError("REJECT\n" + "\n".join(errors))
        print("PASS: log matches the requested heartbeat contract")
    elif args.mode == "build":
        build()
    elif args.mode == "plan":
        plan(args.port)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, EOFError, OSError, subprocess.CalledProcessError) as exc:
        raise SystemExit(str(exc))
