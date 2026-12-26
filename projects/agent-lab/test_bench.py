"""No board access. Build and prompt tests use mocks and temporary files."""
from contextlib import redirect_stdout
import io
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import bench


class FrameTests(unittest.TestCase):
    def test_normal(self):
        self.assertEqual(bench.check(bench.sample("hb-v1"), "hb-v1"), [])

    def test_wrong_build(self):
        self.assertIn("expected build", bench.check(bench.sample("hb-v1"), "hb-v2")[0])

    def test_missing(self):
        errors = bench.check(bench.sample("hb-v1", 3), "hb-v1")
        self.assertIn("seq 2 -> 4", errors[0])
        self.assertIn("1000 ms", errors[1])
        self.assertIn("got 9", errors[2])

    def test_short_or_malformed(self):
        self.assertTrue(bench.check([], "hb-v1"))
        for bad in ("HB hb-v1 3.5 1000", "boot", "HB hb-v1 1 4294967296"):
            self.assertTrue(bench.check([bad, *bench.sample("hb-v1")], "hb-v1"))

    def test_time_and_counter_wrap(self):
        rows = [f"HB hb-v1 {(2**32-2+n) % 2**32} {(2**32-750+500*n) % 2**32}"
                for n in range(10)]
        self.assertEqual(bench.check(rows, "hb-v1"), [])

    def test_duplicate_frame(self):
        rows = list(bench.sample("hb-v1"))
        rows.insert(2, rows[1])
        self.assertTrue(bench.check(rows, "hb-v1"))

    def test_tolerance(self):
        for delay, passed in ((475, True), (525, True), (474, False), (526, False)):
            rows = [f"HB hb-v1 {n} {delay*n}" for n in range(10)]
            self.assertEqual(not bench.check(rows, "hb-v1"), passed)


class DryRunTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name)
        (root / "Heartbeat").mkdir()
        (root / "Heartbeat" / "Heartbeat.ino").write_text('constexpr char BUILD_ID[] = "hb-v1";')
        self.binary = root / "output" / "hb-v1" / "Heartbeat.ino.bin"
        project = patch.object(bench, "ROOT", root)
        project.start()
        self.addCleanup(project.stop)
        runner = patch("bench.subprocess.run")
        self.run_cli = runner.start()
        self.addCleanup(runner.stop)
        self.run_cli.return_value.stdout = "esp32:esp32 3.3.5 3.3.5"
        self.buffer = io.StringIO()
        context = redirect_stdout(self.buffer)
        context.__enter__()
        self.addCleanup(context.__exit__, None, None, None)

    def fake_build(self):
        def fake_run(args, **kwargs):
            if args[1] == "compile":
                self.binary.write_bytes(b"fixture only")
            return self.run_cli.return_value
        self.run_cli.side_effect = fake_run
        bench.build()
        args = self.run_cli.call_args.args[0]
        self.assertEqual(args[:4], ["arduino-cli", "compile", "--fqbn", "esp32:esp32:esp32"])
        self.assertNotIn("--upload", args)
        self.assertNotIn("--port", args)
        self.run_cli.reset_mock()

    def test_incorrect_core_and_reuse(self):
        self.run_cli.return_value.stdout = "esp32:esp32 3.3.4 3.3.5"
        with self.assertRaises(ValueError):
            bench.build()
        self.run_cli.return_value.stdout = "esp32:esp32 3.3.5 3.3.5"
        self.fake_build()
        with self.assertRaises(FileExistsError):
            bench.build()

    def test_invalid_port(self):
        for invalid in ("", "auto", "localhost", "COM7 && echo bad"):
            with self.assertRaises(ValueError):
                bench.plan(invalid)
        self.run_cli.assert_not_called()

    def test_no_terminal(self):
        with patch("sys.stdin.isatty", return_value=False), self.assertRaises(ValueError):
            bench.plan("COM7")
        self.run_cli.assert_not_called()

    def test_confirmation_and_integrity(self):
        self.fake_build()
        with patch("sys.stdin.isatty", return_value=True):
            for answers in (["COM8"], ["COM7", "no"]):
                with patch("builtins.input", side_effect=answers), self.assertRaises(ValueError):
                    bench.plan("COM7")
            self.assertNotIn("arduino-cli upload", self.buffer.getvalue())
            with patch("builtins.input", side_effect=["COM7","ALLOW hb-v1 COM7"]):
                bench.plan("COM7")
            self.assertIn("--port COM7 --input-dir output/hb-v1", self.buffer.getvalue())
            self.binary.write_bytes(b"changed")
            with self.assertRaises(ValueError):
                bench.plan("COM7")
        self.run_cli.assert_not_called()


if __name__ == "__main__":
    unittest.main()
