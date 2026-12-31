"""Promote the three reviewed workflow artifacts. Run from the repository root."""
from pathlib import Path
import hashlib
import json
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import release
from esp.package_firmware import TARGETS

ROOT = Path(__file__).resolve().parent
DEST = ROOT / "public" / "lessons"


def verify(directory, expected):
    sources = {name: text for name, (_, text) in release.sketches().items()}
    sources["Heartbeat"] = (ROOT.parent / "projects/agent-lab/Heartbeat/Heartbeat.ino").read_text()
    modules = {}
    for name, chapter in TARGETS.items():
        raw = (directory / (name + ".json")).read_bytes()
        if hashlib.sha256(raw).hexdigest() != expected["sha256"][name]:
            raise ValueError(f"{name}: digest differs from Actions log")
        obj = json.loads(raw)
        if obj["name"] != name or obj["chapter"] != chapter or obj["source"] != sources[name]:
            raise ValueError(f"{name}: wrong lesson or changed source")
        modules[chapter] = "export default " + json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + "\n"
    return modules


if __name__ == "__main__":
    provenance = json.loads((ROOT / "build.json").read_text())
    modules = verify(Path(sys.argv[1]), provenance)
    DEST.mkdir(exist_ok=True)
    for chapter, text in modules.items():
        (DEST / f"ch{chapter}.mjs").write_text(text)
    (DEST / "build.mjs").write_text(f'export const run = "{int(provenance["run"])}"\n')
