"""Exercise the actual code.py against stand-ins, without mounting a board."""
from contextlib import redirect_stdout
import io
from pathlib import Path
import runpy
import struct
import sys
from tempfile import TemporaryDirectory
from types import SimpleNamespace
import unittest
from unittest.mock import Mock, patch

import check_badge


ROOT = Path(__file__).resolve().parent


class FileTests(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "name.bmp"
        self.image = bytearray(61494)
        struct.pack_into("<2sI4xIIiiHHII", self.image, 0,
                         b"BM", 61494, 54, 40, 160, 128, 1, 24, 0, 61440)

    def check(self, folder):
        with redirect_stdout(io.StringIO()) as output:
            result = check_badge.main([str(folder)])
        return result, output.getvalue()

    def test_two_example_images(self):
        result, message = self.check(ROOT)
        self.assertEqual(result, 0, message)

    def test_broken_or_different_layout(self):
        for offset, value in [(0, 0), (2, 0), (10, 53), (14, 12), (18, 161),
                              (22, 127), (25, 255), (26, 2), (28, 16), (30, 1), (34, 1)]:
            with self.subTest(offset=offset):
                broken = self.image.copy()
                broken[offset] = value
                self.path.write_bytes(broken)
                with self.assertRaises(ValueError):
                    check_badge.read_pixels(self.path)

    def test_short_or_long_file(self):
        for data in [b"", b"BM", self.image[:-1], self.image + b"x"]:
            self.path.write_bytes(data)
            with self.assertRaises(ValueError):
                check_badge.read_pixels(self.path)

    def test_missing_project_and_duplicate_pixels(self):
        self.path.write_bytes(self.image)
        status, message = self.check(self.path.parent)
        self.assertEqual(status, 1)
        self.assertIn("project.bmp", message)
        # Changed resolution metadata shouldn't count as a different picture.
        self.image[38] = 1
        project = self.path.with_name("project.bmp")
        project.write_bytes(self.image)
        status, message = self.check(self.path.parent)
        self.assertEqual(status, 1)
        self.assertIn("像素完全一样", message)
        self.image[-1] = 255
        project.write_bytes(self.image)
        self.assertEqual(self.check(self.path.parent)[0], 0)


class ButtonTests(unittest.TestCase):
    def run_badge(self, events, width=160):
        pending = iter(events)
        self.opened = []
        self.shown = []

        def get_into(event):
            sample = next(pending)
            if sample is None:
                return False
            event.key_number, event.pressed = sample
            return True

        def bitmap(path):
            self.opened.append(path)
            return SimpleNamespace(path=path, width=width, height=128, pixel_shader="RGB")

        display = SimpleNamespace()
        shown = self.shown

        class Screen:
            def __setattr__(self, attr, value):
                if attr == "root_group":
                    shown.append(value)

        display.Group = list
        display.OnDiskBitmap = bitmap
        display.TileGrid = lambda image, *, pixel_shader: image
        board = SimpleNamespace(DISPLAY=Screen(), BUTTON_CLOCK="PB31",
                                BUTTON_OUT="PB30", BUTTON_LATCH="PB00")
        scanner = Mock()
        scanner.return_value.events.get_into = get_into
        keypad = SimpleNamespace(ShiftRegisterKeys=scanner, Event=SimpleNamespace)
        with patch.dict(sys.modules, board=board, keypad=keypad, displayio=display), \
                redirect_stdout(io.StringIO()) as log, self.assertRaises(StopIteration):
            runpy.run_path(str(ROOT / "code.py"))
        scanner.assert_called_once_with(clock="PB31", data="PB30", latch="PB00",
                                        key_count=8, value_when_pressed=True, interval=0.1)
        return [line for line in log.getvalue().splitlines() if line.startswith("PAGE ")]

    def test_empty_queue_repeat_release_and_other_buttons(self):
        log = self.run_badge([None, (1, True), (1, False), (0, False), (7, True),
                              (0, True), (0, False), (0, True), (1, True)])
        self.assertEqual(self.opened, ["/name.bmp", "/project.bmp"])
        self.assertEqual(log, ["PAGE /name.bmp", "PAGE /project.bmp", "PAGE /name.bmp"])
        self.assertEqual([page[0].path for page in self.shown],
                         ["/name.bmp", "/project.bmp", "/name.bmp"])
        self.assertIs(self.shown[0], self.shown[2])

    def test_wrong_size_prevents_display(self):
        with self.assertRaisesRegex(ValueError, "/name.bmp"):
            self.run_badge([], width=320)
        self.assertEqual(self.shown, [])


if __name__ == "__main__":
    unittest.main()
