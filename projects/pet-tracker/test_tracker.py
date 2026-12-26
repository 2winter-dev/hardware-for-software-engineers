import json
from pathlib import Path
import queue
import re
import socket
import threading
import unittest

from tracker import Fence, bind, proximity, receive, route, send


def point(seq, t, x, **extra):
    return {"seq": seq, "t": t, "x": x, "y": 0, "acc": 5, "fix": True, **extra}


class TrackerTests(unittest.TestCase):
    def test_route(self):
        f = Fence()
        rows = [f.ingest(p, p["t"]) for p in route()]
        self.assertEqual([r["event"] for r in rows], ["-"]*4 + ["ALERT","-","-","CLEAR"])
        self.assertEqual(rows[6]["quality"], "STALE")
        self.assertEqual(rows[6]["age"], 35)
        self.assertTrue(rows[6]["alarm"])
        self.assertFalse(rows[7]["alarm"])

    def test_arduino_table_matches(self):
        code = Path(__file__).with_name("PetReplay").joinpath("PetReplay.ino").read_text()
        points = re.findall(r"\{\s*(\d+),\s*(\d+),\s*(\d+),\s*(\d+),\s*(true|false)\}", code)
        self.assertEqual(route(), [point(i,int(t),int(x),y=int(y),acc=int(a),fix=json.loads(fix))
                                   for i,(t,x,y,a,fix) in enumerate(points,1)])

    def test_equal_edges(self):
        f = Fence()
        self.assertEqual(f.ingest(point(1,0,85),0)["zone"], "UNKNOWN")
        self.assertEqual(f.ingest(point(2,5,0,y=105),5)["pending"], 0)
        self.assertEqual(f.ingest(point(3,10,80,y=80),10)["pending"], 1)
        self.assertEqual(f.ingest(point(4,15,0,y=-115),15)["event"], "ALERT")
        self.assertEqual(f.ingest(point(5,20,85),20)["zone"], "OUT")
        self.assertEqual(f.ingest(point(6,25,84),25)["event"], "CLEAR")

    def test_gap(self):
        for second in (point(2,5,103), point(2,5,165,acc=31), point(2,5,112,fix=False)):
            f = Fence()
            f.ingest(point(1,0,112),0)
            f.ingest(second,5)
            self.assertEqual(f.ingest(point(3,10,112),10)["pending"], 1)
        f = Fence()
        f.ingest(point(1,0,112),0)
        self.assertEqual(f.ingest(point(3,5,112),5)["pending"], 1)
        self.assertEqual(f.ingest(point(4,40,112),40)["pending"], 1)

    def test_no_packet_and_no_fix_differ(self):
        f = Fence()
        f.ingest(point(1,0,0),0)
        self.assertEqual(f.status(30)["quality"], "OK")
        self.assertEqual(f.status(31)["link"], "SILENT")
        self.assertEqual(f.status(31)["quality"], "STALE")
        state = f.ingest(point(2,32,0,fix=False),32)
        self.assertEqual((state["link"], state["quality"]), ("LIVE","STALE"))

    def test_reject_bad_input(self):
        f = Fence()
        f.ingest(point(1,0,0),0)
        for p in (point(1,0,0), point(2,1,130), point(2,100,130), point(2,40,float("nan")),
                  point(2,40,150,acc=-1), point(2,40,112,fix="false"), {}):
            with self.assertRaises(ValueError):
                f.ingest(p,40)
        self.assertEqual(f.seq, 1)

    def test_ble(self):
        self.assertEqual(proximity([]), "UNKNOWN")
        self.assertEqual(proximity([-57,-81,-59]), "NEAR")
        self.assertEqual(proximity([-67,-69,-70]), "UNCERTAIN")
        self.assertEqual(proximity([-76,-80,-79]), "FAR")

    def test_local_udp(self):
        events, stop = queue.Queue(), threading.Event()
        with bind(("127.0.0.1", 0)) as receiver, socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as tx:
            worker = threading.Thread(target=receive, args=(receiver,stop.is_set),
                                      kwargs={"output": lambda t,s: events.put(s)})
            worker.start()
            try:
                send(tx, point(1,0,0), receiver.getsockname())
                self.assertEqual(events.get(timeout=3)["zone"], "HOME")
            finally:
                stop.set()
                worker.join(timeout=3)


if __name__ == "__main__":
    unittest.main()
