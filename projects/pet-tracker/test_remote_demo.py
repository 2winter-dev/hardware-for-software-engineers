import unittest
from remote_demo import simulate


class DeliveryTests(unittest.TestCase):
    def times(self, rows, name):
        return [t for t, kind, _ in rows if kind == name]

    def test_expired_backlog_and_both_retries(self):
        rows = simulate()
        self.assertEqual(self.times(rows, "QUEUE"), [5, 10])
        self.assertEqual(self.times(rows, "SILENT"), [31])
        self.assertEqual(self.times(rows, "EXPIRED"), [50, 50])
        self.assertEqual(self.times(rows, "LIVE"), [50])
        self.assertEqual(self.times(rows, "ALERT"), [55])
        self.assertEqual(self.times(rows, "CLEAR"), [65])
        self.assertEqual(len(self.times(rows, "DUP_PACKET")), 7)
        self.assertEqual(self.times(rows, "DUP_NOTICE"), [55, 65])

    def test_quick_reconnect(self):
        rows = simulate(25)
        self.assertEqual(self.times(rows, "EXPIRED"), [])
        self.assertEqual(self.times(rows, "SILENT"), [])
        self.assertEqual(self.times(rows, "ALERT"), [25])
        self.assertEqual(self.times(rows, "CLEAR"), [40])

    def test_exactly_thirty_is_accepted(self):
        self.assertEqual(self.times(simulate(35), "EXPIRED"), [])
        self.assertEqual(self.times(simulate(36), "EXPIRED"), [36])

    def test_muting_does_not_remove_alerts(self):
        muted, audible = simulate(), simulate(speaker=True)
        self.assertEqual(self.times(muted, "ALERT"), self.times(audible, "ALERT"))
        self.assertEqual(self.times(muted, "MUTED"), [55])
        self.assertEqual(self.times(muted, "SPEAKER_ON"), [])
        self.assertEqual(self.times(audible, "SPEAKER_ON"), [55])
        self.assertEqual(self.times(audible, "SPEAKER_OFF"), [57])
        self.assertEqual(self.times(audible, "MUTED"), [])


if __name__ == "__main__":
    unittest.main()
