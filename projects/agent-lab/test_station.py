"""Station tests only use inert fixtures and standard library mocks."""
from argparse import Namespace
import base64
import contextlib
import io
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import bench
import station as s


class DemoTests(unittest.TestCase):
    def test_memory_rehearsals(self):
        for fault in ("none", "interrupted", "mismatch", "heartbeat"):
            with self.subTest(fault=fault), contextlib.redirect_stdout(io.StringIO()) as out:
                with patch("subprocess.run", side_effect=AssertionError("external tool")):
                    s.demo(fault)
                text = out.getvalue()
                self.assertIn("PASS" if fault == "none" else "RESTORED", text)
                if fault == "mismatch":
                    self.assertIn("0x010020", text)
                if fault == "heartbeat":
                    self.assertIn("运行记录未通过", text)

    def test_versioned_image_if_present(self):
        path = Path(__file__).resolve().parents[2] / "esp/public/lessons/ch18.mjs"
        if not path.exists():
            self.skipTest("Optional website fixture is not part of the offline edition")
        package = json.loads(path.read_text(encoding="utf-8").split("export default ")[1])
        parts = [base64.b64decode(part["data"]) for part in package["parts"]]
        self.assertEqual([s.digest(p) for p in parts[:3]],
                         [s.LOADER_SHA, s.TABLE_SHA, s.BOOT_SHA])
        app = parts[3]
        s.check_app(app, s.OLD)
        with self.assertRaises(ValueError):
            s.check_app(app, s.NEW)
        for bad in (app[:-1], app + b"trailer", app[:12] + b"\x09" + app[13:]):
            with self.assertRaises(ValueError):
                s.check_app(bad, s.OLD)


class EvidenceTests(unittest.TestCase):
    def setUp(self):
        self.tmp = TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.a, self.b = self.root / "a.bin", self.root / "b.bin"
        self.old, self.new = b"previous", b"next"
        self.image = bytearray(b"\xff" * s.SIZE)
        self.image[s.START:s.START + len(self.old)] = self.old
        self.a.write_bytes(self.image)
        self.b.write_bytes(self.image)
        self.trial = s.Trial(bytes(self.image), self.old, self.new)

    def test_scope(self):
        expected = self.trial.expected()
        self.trial.verify(expected, bench.sample(s.NEW))
        self.trial.verify(bytes(self.image), bench.sample(s.OLD), restored=True)
        for address in (0, 0x1000, 0x8000, 0xE000, s.START, self.trial.end, s.SIZE - 1):
            mutated = bytearray(expected)
            mutated[address] ^= 1
            with self.assertRaises(ValueError):
                self.trial.verify(mutated, bench.sample(s.NEW))
        with self.assertRaises(ValueError):
            self.trial.verify(expected, bench.sample(s.OLD))
        with self.assertRaises(ValueError):
            self.trial.verify(expected, bench.sample(s.NEW, drop=3))
        with self.assertRaises(ValueError):
            self.trial.verify(expected, bench.sample(s.OLD), restored=True)

    def test_backup_guards(self):
        with self.assertRaises(ValueError):
            s.evidence(self.a, self.a)
        self.image[13] ^= 1
        self.a.write_bytes(self.image)
        with self.assertRaisesRegex(ValueError, "两次整片备份"):
            s.evidence(self.a, self.b)
        self.b.write_bytes(b"short")
        with self.assertRaises(ValueError):
            s.evidence(self.a, self.b)
        for old, new in [(self.old, self.old), (b"unidentified", self.new),
                         (self.old, b"x" * (s.SECTOR + 1))]:
            with self.assertRaises(ValueError):
                s.Trial(bytes(self.image), old, new)

    def test_build_review(self):
        fixture = b'constexpr char BUILD_ID[] = "hb-v1";\n'
        (self.root / "Heartbeat").mkdir()
        ino = self.root / "Heartbeat/Heartbeat.ino"
        with patch.object(bench, "ROOT", self.root), \
                patch.object(s, "SOURCE_SHA", s.digest(fixture)), \
                patch.object(s, "LOADER_SHA", s.digest(b"\xff")), \
                patch.object(s, "TABLE_SHA", s.digest(b"\xff" * 3072)), \
                patch.object(s, "BOOT_SHA", s.digest(b"\xff" * 8192)), \
                patch.object(s, "check_app"):
            for name, app in ((s.OLD, self.old), (s.NEW, self.new)):
                ino.write_bytes(fixture.replace(b"hb-v1", name.encode()))
                folder = self.root / "output" / name
                folder.mkdir(parents=True)
                (folder / s.APP).write_bytes(app)
                (folder / s.TABLE).write_bytes(b"\xff" * 3072)
                (folder / s.LOADER).write_bytes(b"\xff")
                (folder / "manifest.json").write_text(json.dumps(bench.manifest(folder)))
            self.assertEqual(s.evidence(self.a, self.b), self.trial)
            (folder / s.APP).write_bytes(b"changed")
            with self.assertRaisesRegex(ValueError, "构建清单"):
                s.evidence(self.a, self.b)

    def test_plan_confirmation(self):
        args = Namespace(mode="plan", before=self.a, second=self.b, port="COM7", failed=self.root / "f")
        args.failed.write_bytes(self.trial.expected())
        with patch("sys.stdin.isatty", return_value=False), self.assertRaises(ValueError):
            s.plan(args, self.trial)
        prefix = s.digest(self.trial.original)[:12]
        with patch("sys.stdin.isatty", return_value=True), \
                patch.object(s, "evidence", return_value=self.trial), \
                patch("subprocess.run", side_effect=AssertionError("external tool")), \
                contextlib.redirect_stdout(io.StringIO()):
            with patch("builtins.input", return_value="COM8"), self.assertRaises(ValueError):
                s.plan(args, self.trial)
            for mode, phrase in [("plan", "REVIEW hb-v2"), ("restore-plan", "RESTORE hb-v1")]:
                args.mode = mode
                with patch("builtins.input", side_effect=["COM7", phrase + " COM7 " + prefix]):
                    s.plan(args, self.trial)
            with patch("builtins.input", side_effect=["COM7", "REVIEW hb-v2 COM7 " + prefix]), \
                    self.assertRaises(ValueError):
                s.plan(args, self.trial)


if __name__ == "__main__":
    unittest.main()
