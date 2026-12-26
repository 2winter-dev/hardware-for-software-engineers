"""Offline transport and notification exercise. No sockets, sound or device access."""
import argparse

from tracker import Fence


def simulate(resume=50, speaker=False):
    """Advance a virtual clock one second at a time, without sleeping."""
    if not 15 <= resume <= 120:
        raise ValueError("resume must be 15..120 seconds")
    fence = Fence()
    # All positions are fictional. Packets 2 and 3 queue during the outage.
    samples = {0: 0, 5: 112, 10: 120, resume: 112,
               resume + 5: 120, resume + 10: 125, resume + 15: 80}
    queue, log = [], []
    packets, notifications = set(), set()
    off_at = None
    silent = False
    seq = 0
    for now in range(resume + 16):
        def record(kind, detail):
            log.append((now, kind, detail))

        if now == off_at:
            record("SPEAKER_OFF", "timer")
            off_at = None
        if now == 1:
            record("DISCONNECT", "device uplink")
        if now == resume:
            record("RECONNECT", f"queued={len(queue)}")
        if now in samples:
            seq += 1
            queue.append(dict(seq=seq, t=now, x=samples[now], y=0, acc=5, fix=True))
            if 0 < now < resume:
                record("QUEUE", f"seq={seq}")
        if now == 0 or now >= resume:
            while queue:
                point = queue.pop(0)
                key = ("demo-device", "session-A", point["seq"])
                age = now - point["t"]
                # Simulate a lost acknowledgment and retransmission.
                for attempt in (1, 2):
                    if key in packets:
                        record("DUP_PACKET", f"seq={key[2]} attempt={attempt}")
                        continue
                    packets.add(key)
                    if age > 30:
                        record("EXPIRED", f"seq={key[2]} age={age}")
                        continue
                    state = fence.ingest(point, now)
                    record("ACCEPT", f"seq={key[2]} age={age} zone={state['zone']}")
                    event = state["event"]
                    if event == "-":
                        continue
                    event_id = f"{key[1]}-{key[2]}-{event}"
                    # A notification retry is independent of a packet retry.
                    for _ in range(2):
                        if event_id in notifications:
                            record("DUP_NOTICE", event_id)
                            continue
                        notifications.add(event_id)
                        record(event, event_id)
                        if event == "ALERT":
                            if speaker:
                                record("SPEAKER_ON", "simulated only")
                                off_at = now + 2
                            else:
                                record("MUTED", "visual alert retained")
        state = fence.status(now)
        if state["link"] == "SILENT" and not silent:
            record("SILENT", f"{state['quality']} age={state['age']}")
            silent = True
        elif state["link"] == "LIVE" and silent:
            record("LIVE", f"age={state['age']}")
            silent = False
    return log


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--resume", type=int, default=50, help="virtual reconnect second (15..120)")
    parser.add_argument("--speaker", action="store_true", help="log a simulated two-second pulse")
    args = parser.parse_args()
    if not 15 <= args.resume <= 120:
        parser.error("--resume must be between 15 and 120")
    for second, kind, detail in simulate(args.resume, args.speaker):
        print(f"{second:3}s {kind:12} {detail}")
