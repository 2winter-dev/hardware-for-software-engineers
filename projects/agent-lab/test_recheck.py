import unittest

from recheck import check


def sample(chapter, rows, first=1):
    return dict(format=1, chapter=chapter, source="demo", first=first, rows=rows)


class CaptureTests(unittest.TestCase):
    def test_expected_build_is_explicit_and_bounded(self):
        old = sample(18, [["hb", 1, 500], ["other", 2, 1000]])
        self.assertEqual(check(old)["expectedBuild"], "hb-v1")
        new = dict(old, format=2, source="usb", expectedBuild="hb-v2")
        self.assertEqual(check(new)["expectedBuild"], "hb-v2")
        self.assertEqual(check(new)["issues"], {2: ["unexpected version"]})
        for malformed in (dict(old, format=2), dict(new, format=1), dict(new, source="demo"),
                          dict(new, expectedBuild="unknown"), dict(new, expectedBuild=True),
                          dict(new, chapter=11, rows=[["cycle", 1]])):
            with self.assertRaises(ValueError):
                check(malformed)

    def test_first_frame_needs_a_predecessor(self):
        rows = [["hb", 1, 500], ["hb", 2, 940], ["hb", 3, 1500]]
        part = check(sample(18, rows, 100))
        self.assertEqual(list(part["issues"]), [101, 102])
        self.assertEqual(part["values"], [440, 560])
        self.assertTrue(part["incomplete"])
        self.assertFalse(check(sample(18, rows[-1:], 102))["issues"])

    def test_counter_rollover(self):
        rows = [["hb", (i-2) % 2**32, (500*i-500) % 2**32] for i in range(10)]
        clean = check(sample(18, rows))
        self.assertFalse(clean["issues"])
        self.assertFalse(clean["incomplete"])
        del rows[3]
        self.assertEqual(list(check(sample(18, rows))["issues"]), [4])

    def test_invalid_distances_do_not_count(self):
        part = check(sample(13, [["ok", 302], ["timeout"], ["ok", 299], ["out", 1370], ["ok", 301]]))
        self.assertEqual(part["median_mm"], 301)
        self.assertEqual(list(part["issues"]), [2, 4])
        self.assertIsNone(check(sample(13, [["ok", 0]]))["median_mm"])

    def test_restarts_and_hidden_rows(self):
        part = check(sample(11, [["cycle", 2], ["hello"], ["cycle", 1], ["hidden"]]))
        self.assertEqual(list(part["issues"]), [2, 4])

    def test_cycle_rollover(self):
        rows = [["cycle", 2**32 - 1], ["cycle", 0], ["cycle", 2]]
        self.assertEqual(list(check(sample(11, rows))["issues"]), [3])

    def test_reject_invalid_data(self):
        for rows in [[["cycle", True]], [["ok", 50]], [["cycle", 2**32]], [[1]],
                     [["hello", "secret"]], [], [["empty"]]*101]:
            with self.assertRaises(ValueError):
                check(sample(11, rows))
