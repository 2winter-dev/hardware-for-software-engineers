"""Recompute a Bichon Works capture with Python 3.9+. No network or device access."""
import argparse
import json
from pathlib import Path
from statistics import median

KINDS = {
    11: {"hello": (), "cycle": (2**32,)},
    13: {"ready": (), "ok": (65536,), "out": (65536,), "wire": (), "init": (), "timeout": ()},
    18: {"hb": (2**32, 2**32), "other": (2**32, 2**32)},
}


def check(record):
    if not isinstance(record, dict) or type(record.get("format")) is not int:
        raise ValueError("Missing format")
    schema = record["format"]
    keys = {"format", "chapter", "source", "first", "rows"}
    if schema == 2:
        keys.add("expectedBuild")
    if set(record) != keys:
        raise ValueError("Unexpected file structure")
    chapter, source, first = record["chapter"], record["source"], record["first"]
    if schema not in (1, 2) or source not in ("demo", "paste", "usb"):
        raise ValueError("Unsupported format or source")
    if type(chapter) is not int or chapter not in KINDS or type(first) is not int or first < 1:
        raise ValueError("Invalid chapter or line number")
    # Legacy heartbeat archives were always classified against hb-v1.
    build = record.get("expectedBuild", "hb-v1")
    if schema == 2 and (chapter != 18 or build not in ("hb-v1", "hb-v2")
                        or (source == "demo" and build != "hb-v1")):
        raise ValueError("Invalid expected heartbeat build")
    rows = record["rows"]
    if not isinstance(rows, list) or not 1 <= len(rows) <= 100:
        raise ValueError("Expected 1 to 100 lines")
    allowed = {**KINDS[chapter], "hidden": (), "empty": ()}
    values, issues = [], {}
    previous = None
    frames = 0
    for line, row in enumerate(rows, first):
        if not isinstance(row, list) or not row or type(row[0]) is not str or row[0] not in allowed:
            raise ValueError(f"L{line}: unknown event")
        kind, *fields = row
        limits = allowed[kind]
        if len(fields) != len(limits) or any(type(x) is not int or not 0 <= x < limit
                                               for x, limit in zip(fields, limits)):
            raise ValueError(f"L{line}: invalid numeric fields")
        why = []
        if kind in ("hidden", "wire", "init", "timeout"):
            why.append(kind)
        elif kind == "hello":
            if previous is not None:
                why.append("greeting after count")
            previous = None
        elif kind == "cycle":
            n = fields[0]
            if previous is not None and (n - previous) % 2**32 != 1:
                why.append(f"count {previous} -> {n}")
            values.append(n)
            previous = n
        elif kind in ("ok", "out"):
            n = fields[0]
            if kind == "ok" and 50 <= n <= 1000:
                values.append(n)
            else:
                why.append(f"excluded {n} mm")
        elif kind in ("hb", "other"):
            frames += 1
            seq, ms = fields
            if kind == "other":
                why.append("unexpected version")
            if previous is not None:
                if (seq - previous[0]) % 2**32 != 1:
                    why.append(f"sequence {previous[0]} -> {seq}")
                delta = (ms - previous[1]) % 2**32
                values.append(delta)
                if not 475 <= delta <= 525:
                    why.append(f"interval {delta} ms")
            previous = fields
        if why:
            issues[line] = why
    incomplete = (chapter == 18 and frames < 10) or len(values) < (2 if chapter == 11 else 1)
    result = dict(source=source, chapter=chapter, first=first, count=len(rows), issues=issues,
                  frames=frames, values=values, incomplete=incomplete,
                  median_mm=median(values) if chapter == 13 and values else None)
    if chapter == 18:
        result["expectedBuild"] = build
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", nargs="?", type=Path, default=Path(__file__).with_name("capture.json"))
    path = parser.parse_args().path
    try:
        if not path.is_file() or path.stat().st_size > 32768:
            raise ValueError("Expected a capture.json smaller than 32 KiB")
        result = check(json.loads(path.read_text(encoding="utf-8")))
    except (ValueError, OSError, RecursionError) as exc:
        parser.error(str(exc))
    print(json.dumps(result, indent=2))
    review = result["incomplete"] or result["issues"]
    print("REVIEW" if review else "NO FLAGS IN SELECTION")
    return 1 if review else 0


if __name__ == "__main__":
    raise SystemExit(main())
