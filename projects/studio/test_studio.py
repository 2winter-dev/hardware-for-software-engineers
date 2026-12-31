import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

from Drawer.check_board import BOARD, check
from budget import estimate

ROOT = Path(__file__).resolve().parent


class Examples(unittest.TestCase):
    def test_budget(self):
        self.assertEqual(estimate(80, 2, 0.5, 58, 945), (3.15, 300))
        self.assertAlmostEqual(estimate(80, 2, 2, 58, 920)[1], 200)
        for bad in [float("nan"), -2, float("inf")]:
            with self.assertRaises(ValueError):
                estimate(80, 2, bad, 58, 920)
        with self.assertRaises(ValueError):
            estimate(0, 2, 0, 58, 945)

    def test_board(self):
        text = BOARD.read_text(encoding="utf8")
        self.assertEqual(len(check(text)), 4)
        with self.assertRaisesRegex(ValueError, "LED_A"):
            check(text.replace("(end 132.46 89)", "(end 133 89)"))
        with self.assertRaises(ValueError):
            check(text.replace('(net 4 "RETURN")', '(net 1 "IN_3V3")', 2))

    def test_shared_debounce(self):
        a, b = [(ROOT / name / "Input.h").read_bytes() for name in ("Lamp", "Panel")]
        self.assertEqual(a, b)

    @unittest.skipUnless(shutil.which("c++"), "C++ compiler not found")
    def test_sketch_logic(self):
        with tempfile.TemporaryDirectory() as directory:
            exe = Path(directory) / "replay"
            subprocess.run(["c++", "-std=c++11", "-Wall", "-Wextra", "-Werror",
                            str(ROOT / "test_desktop.cpp"), "-o", str(exe)], check=True)
            subprocess.run([str(exe)], check=True)
