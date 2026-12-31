"""Build a teaching bundle from one Arduino-ESP32 3.3.5 compilation. No device access."""
import base64
import hashlib
import json
from pathlib import Path
import shlex
import sys

BOARD = "esp32:esp32:esp32"
TARGETS = {"hello_esp32": 11, "tof_read": 13, "Heartbeat": 18}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def bundle(sketch, build, platform):
    name = sketch.name
    source = (sketch / f"{name}.ino").read_bytes()
    plan = (build / "flash_args").read_text().strip().splitlines()
    if len(plan) != 5 or "--flash-size 4MB" not in plan[0]:
        raise ValueError(f"Unexpected flash arguments: {plan}")
    merged = (build / f"{name}.ino.merged.bin").read_bytes()
    if len(merged) != 4 * 1024 * 1024:
        raise ValueError("Expected 4 MiB flash")
    expected = [(0x1000, name + ".ino.bootloader.bin"), (0x8000, name + ".ino.partitions.bin"),
                (0xE000, "boot_app0.bin"), (0x10000, name + ".ino.bin")]
    parts = []
    for line, (address, filename), limit in zip(plan[1:], expected, [0x8000, 0x9000, 0x10000, 0x150000]):
        origin, entry = shlex.split(line)
        if (int(origin, 0), entry) != (address, filename):
            raise ValueError(f"Unsupported layout: {line}")
        path = platform / "tools/partitions" if entry == "boot_app0.bin" else build
        data = (path / filename).read_bytes()
        if not data or address + len(data) > limit or data != merged[address:address + len(data)]:
            raise ValueError(f"Out of range or different from merged image: {filename}")
        parts.append(dict(address=address, file=filename, size=len(data), sha256=digest(data),
                          data=base64.b64encode(data).decode("ascii")))
    return dict(format=1, name=name, chapter=TARGETS[name], board=BOARD, core="3.3.5",
                flashSize=len(merged), options=plan[0], source=source.decode("utf-8"),
                sourceHash=digest(source), parts=parts)


if __name__ == "__main__":
    sketch, build, platform, output = map(Path, sys.argv[1:])
    if sketch.name in TARGETS:
        payload = bundle(sketch, build, platform)
        output.mkdir(exist_ok=True, parents=True)
        target = output / (sketch.name + ".json")
        target.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n")
        print(target.name, digest(target.read_bytes()))

