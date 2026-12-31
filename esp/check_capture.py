"""Run the actual downloaded checker on ZIPs built from every book example."""
import base64
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
from zipfile import ZipFile


def check():
    root = Path(__file__).resolve().parent
    samples = subprocess.check_output(["node", "--input-type=module", "-e", """
        import { lessons } from './public/lessons.mjs'
        import { snapshot, analyze, taskText } from './public/trace.mjs'
        import { archive } from './public/archive.mjs'
        async function emit(name, record) {
            const {alerts, note, points} = analyze(record)
            const bytes = await archive(record, taskText(record)).arrayBuffer()
            console.log(JSON.stringify({
                name, issues: alerts.map(a=>a.line), incomplete: Boolean(note),
                values: points.map(p=>p.n).filter(n=>n!==null),
                expectedBuild: record.expectedBuild,
                zip: Buffer.from(bytes).toString('base64')
            }))
        }
        for (const lesson of lessons) {
            for (const [name, rows] of lesson.variants)
                await emit(name, snapshot(lesson.id, 'demo', rows, 7))
        }
        const rows = Array.from({length:10}, (_,i) => 'HB hb-v2 ' + i + ' ' + i*500)
        await emit('v2 matched', snapshot(18, 'usb', rows, 7, 'hb-v2'))
        await emit('v2 unexpected', snapshot(18, 'paste', rows, 7, 'hb-v1'))
        rows[4] = 'HB private-build 4 2000'
        await emit('v2 mixed', snapshot(18, 'paste', rows, 7, 'hb-v2'))
    """], cwd=root)
    for line in samples.splitlines():
        sample = json.loads(line)
        with tempfile.TemporaryDirectory() as folder:
            with ZipFile(io.BytesIO(base64.b64decode(sample["zip"]))) as z:
                if z.namelist() != ["TASK.md", "capture.json", "recheck.py", "LICENSE.txt"]:
                    raise ValueError("Unexpected archive contents")
                if b"private-build" in z.read("TASK.md") + z.read("capture.json"):
                    raise ValueError("Unexpected device text in archive")
                z.extractall(folder)
            run = subprocess.run([sys.executable, "-I", "recheck.py"], cwd=folder,
                                 stdout=subprocess.PIPE, text=True)
            result, _ = json.JSONDecoder().raw_decode(run.stdout)
            review = bool(sample["issues"] or sample["incomplete"])
            if (run.returncode != int(review) or result["values"] != sample["values"]
                    or result.get("expectedBuild") != sample.get("expectedBuild")
                    or result["incomplete"] != sample["incomplete"]
                    or list(map(int, result["issues"])) != sample["issues"]):
                raise ValueError(f"Browser and Python disagree on {sample['name']}")
    print(f"Verified {len(samples.splitlines())} archives with the bundled Python checker")


if __name__ == "__main__":
    check()
