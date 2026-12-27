"""Run with python3 -m unittest -v in this directory. No board required."""
from contextlib import redirect_stderr, redirect_stdout
import csv
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import check


class RosterTests(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "纸签.csv"
        self.rows = check.blank_rows(check.reference())
        for index, row in enumerate(self.rows, 1):
            row[3:] = [f"S{index:02d}", row[1]]

    def run_cli(self, *args, code=0):
        output = StringIO()
        with redirect_stdout(output), redirect_stderr(output):
            result = check.main(list(map(str, args)))
        text = output.getvalue()
        self.assertEqual(result, code, text)
        return text

    def review(self, rows=None, code=1):
        with self.path.open("w", encoding="utf-8", newline="") as stream:
            writer = csv.writer(stream)
            writer.writerow(check.HEADER)
            writer.writerows(self.rows if rows is None else rows)
        return self.run_cli("check", self.path, code=code)

    def test_reference_and_hub_order(self):
        self.assertEqual([int(row[1]) for row in self.rows],
                         [10, 11, 12, 13, 14, 20, 21, 22, 23, 24, 30, 31, 34, 32, 33])
        self.assertEqual(self.rows[3][:3], ["right_knee", "13", "右膝"])
        self.assertEqual(self.rows[8][:3], ["left_knee", "23", "左膝"])

    def test_demo(self):
        text = self.run_cli("demo")
        self.assertEqual([line.split()[0] for line in text.splitlines()
                          if line.startswith(("PASS", "REVIEW"))], ["PASS", "REVIEW", "REVIEW"])
        self.assertIn("第 5 行（右膝）缺 read_id", text)
        self.assertIn("第 10 行（左膝）预期 23，读到 13", text)

    def test_init_bom_and_no_overwrite(self):
        self.run_cli("init", self.path)
        data = self.path.read_bytes()
        self.assertTrue(data.startswith(b"\xef\xbb\xbfposition,expected_id,label,tag,read_id"))
        with self.path.open(encoding="utf-8-sig", newline="") as stream:
            rows = list(csv.reader(stream))
        self.assertEqual(rows[0], check.HEADER)
        self.assertEqual(rows[1:], check.blank_rows(check.reference()))
        self.assertIn("未覆盖", self.run_cli("init", self.path, code=2))
        self.assertIn("REVIEW", self.run_cli("check", self.path, code=1))
        self.assertEqual(self.path.read_bytes(), data)

    def test_valid_records(self):
        self.assertIn("PASS", self.review(code=0))
        self.rows.reverse()
        self.assertIn("PASS", self.review(code=0))

    def test_swap_keeps_full_set(self):
        self.rows[3][4], self.rows[8][4] = "23", "13"
        text = self.review()
        self.assertIn("预期 13，读到 23", text)
        self.assertIn("预期 23，读到 13", text)
        self.assertNotIn("重复", text)

    def test_missing_extra_and_duplicate_rows(self):
        self.assertIn("缺少右髋偏航", self.review(self.rows[1:]))
        text = self.review(self.rows + self.rows[:1])
        self.assertIn("实际 16 行", text)
        self.assertIn("position 重复", text)

    def test_changed_reference_columns(self):
        for column, value, hint in [(0, "typo", "position"), (1, "20", "前 3 列"),
                                    (2, "左髋", "前 3 列")]:
            with self.subTest(column=column):
                copy = [row[:] for row in self.rows]
                copy[0][column] = value
                self.assertIn(hint, self.review(copy))

    def test_tag_and_id_duplicates(self):
        self.rows[1][3:] = [" s01 ", "010"]
        text = self.review()
        self.assertIn("tag 重复", text)
        self.assertIn("read_id 重复", text)

    def test_missing_or_invalid_fields(self):
        self.rows[0][3:] = ["  ", ""]
        self.rows[1][4] = "11.0"
        self.rows[2][4] = "99"
        self.rows[3].pop()
        text = self.review()
        for phrase in ("缺 tag 和 read_id", "十进制整数", "不在本表", "应为 5 列"):
            self.assertIn(phrase, text)

    def test_damaged_input(self):
        self.run_cli("check", self.path, code=2)
        for content in (b"", b"position,tag\n", b"\xff",
                        b'position,expected_id,label,tag,read_id\n"unterminated'):
            with self.subTest(content=content):
                self.path.write_bytes(content)
                self.run_cli("check", self.path, code=2)
                self.assertEqual(self.path.read_bytes(), content)
        with patch.object(check, "ROSTER", self.path):
            self.path.write_text("[]", encoding="utf-8")
            self.run_cli("demo", code=2)


if __name__ == "__main__":
    unittest.main()
