"""Synthetic positions only. Run one sender and one receiver on localhost."""
import argparse
import json
from math import hypot
from pathlib import Path
import socket
from statistics import median
import time

ADDRESS = ("127.0.0.1", 8765)


def route():
    data = Path(__file__).with_name("route.jsonl").read_text(encoding="utf-8")
    return [json.loads(line) for line in data.splitlines()]


class Fence:
    def __init__(self):
        self.seq = 0
        self.last = self.good = None
        self.zone = "UNKNOWN"
        self.quality = "WAITING"
        self.pending = 0

    def status(self, now):
        age = None if self.good is None else max(0, now - self.good["t"])
        stale = age is not None and age > 30
        silent = self.last is not None and now - self.last > 30
        if stale or silent:
            self.pending = 0
        return dict(zone=self.zone, quality="STALE" if stale else self.quality,
                    link="SILENT" if silent else "LIVE" if self.seq else "WAITING",
                    age=age, pending=self.pending, alarm=self.zone == "OUT", event="-")

    def ingest(self, p, now):
        if not isinstance(p, dict) or set(p) != {"seq","t","x","y","acc","fix"}:
            raise ValueError("expected seq,t,x,y,acc,fix")
        seq, t, x, y, acc = (p[k] for k in ("seq","t","x","y","acc"))
        if type(seq) is not int or type(t) is not int or type(p["fix"]) is not bool:
            raise ValueError("invalid types")
        if not all(type(v) in (float,int) and -10000 <= v <= 10000 for v in (x,y,acc)) or acc < 0:
            raise ValueError("invalid coordinates or accuracy")
        if not self.seq and (seq,t) != (1,0):
            raise ValueError("start with seq=1,t=0")
        if seq <= self.seq or (self.last is not None and t <= self.last):
            raise ValueError("duplicate or out of order")
        if t > now + 1 or now - t > 30:
            raise ValueError("future or expired")
        self.status(now)
        if seq != self.seq + 1 or (self.last is not None and t - self.last > 30):
            self.pending = 0
        old = self.zone
        self.seq, self.last = seq, t
        self.quality = "NO_FIX" if not p["fix"] else "POOR" if acc > 30 else "OK"
        if self.quality != "OK":
            self.pending = 0
        else:
            self.good = p.copy()
            d = hypot(x,y)
            if d - acc > 100 and self.zone != "OUT":
                self.pending += 1
                if self.pending == 2:
                    self.zone, self.pending = "OUT", 0
            else:
                self.pending = 0
                if d + acc < 90:
                    self.zone = "HOME"
        state = self.status(now)
        if self.zone != old:
            if self.zone == "OUT":
                state["event"] = "ALERT"
            elif old == "OUT":
                state["event"] = "CLEAR"
        return state


def proximity(window, near=-60, far=-75):
    """One 5-second BLE window, independent of the outdoor fence."""
    if len(window) < 3:
        return "UNKNOWN"
    strength = median(window)
    if strength >= near:
        return "NEAR"
    return "FAR" if strength <= far else "UNCERTAIN"


def show(t, state):
    print(f"{t:>2}s {state['zone']:7} {state['quality']:7} {state['link']:7}"
          f" age={state['age']} pending={state['pending']} event={state['event']}", flush=True)


def bind(address=ADDRESS):
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    sock.bind(address)
    sock.settimeout(0.2)
    return sock


def receive(sock, stop=lambda: False, clock=time.monotonic, output=show):
    """One run. A receive timeout also advances the clock during silence."""
    fence = Fence()
    start = previous = None
    while not stop():
        try:
            data, _ = sock.recvfrom(513)
        except socket.timeout:
            data = None
        now = clock()
        t = 0 if start is None else int(now - start)
        if data is None:
            state = fence.status(t)
        else:
            try:
                if len(data) > 512:
                    raise ValueError("oversized packet")
                state = fence.ingest(json.loads(data), t)
            except ValueError as error:
                print("ignored:", error, flush=True)
                continue
            if start is None:
                start = now
        status = (state["link"], state["quality"])
        if start is not None and (data is not None or previous != status):
            output(t, state)
        previous = status


def send(sock, p, address=ADDRESS):
    sock.sendto(json.dumps(p, allow_nan=False).encode(), address)


def bridge(sock, port):
    try:
        import serial
    except ImportError:
        raise SystemExit("Serial mode requires pyserial 3.5. See README.md.")
    with serial.Serial(port, 115200, timeout=2) as board:
        time.sleep(2)
        board.reset_input_buffer()
        board.write(b"G")
        deadline = time.monotonic() + 80
        while time.monotonic() < deadline:
            line = board.read_until(b"\n", 512)
            if not line.startswith(b"{"):
                continue
            sample = json.loads(line)
            send(sock, sample)
            print("sent", sample["seq"], flush=True)
            if sample["seq"] == 8:
                return
    raise SystemExit("Missing last packet. Check port, firmware and USB cable.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("replay","serve","send","serial","ble"))
    parser.add_argument("port", nargs="?")
    args = parser.parse_args()
    if args.mode == "serve":
        with bind() as sock:
            print("Listening on 127.0.0.1:8765 UDP. Ctrl+C to stop.", flush=True)
            receive(sock)
    elif args.mode == "ble":
        for window in ([-59,-58,-89,-57,-55], [-63,-68,-74], [-77,-76,-79], []):
            print(window, proximity(window))
    elif args.mode == "replay":
        fence = Fence()
        for sample in route():
            show(sample["t"], fence.ingest(sample, sample["t"]))
    else:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            if args.mode == "serial":
                if not args.port:
                    parser.error("provide USB serial port")
                bridge(sock, args.port)
            else:
                start = time.monotonic()
                for p in route():
                    time.sleep(max(0, start + p["t"] - time.monotonic()))
                    send(sock, p)
                    print("sent", p["seq"], flush=True)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
