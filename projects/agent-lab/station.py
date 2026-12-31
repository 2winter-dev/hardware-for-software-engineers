"""Chapter 18 · offline Heartbeat rehearsal and evidence review. No device I/O."""
import argparse
from dataclasses import dataclass
import hashlib
import json
from pathlib import Path
import re
import struct
import sys

import bench


SIZE = 4 * 1024 * 1024
SECTOR = 4096
START = 0x10000
LIMIT = 0x150000
OLD, NEW = "hb-v1", "hb-v2"
APP = "Heartbeat.ino.bin"
TABLE = "Heartbeat.ino.partitions.bin"
LOADER = "Heartbeat.ino.bootloader.bin"
# Reviewed teaching build. Match the entire table and boot-selection data,
# not just two offsets. A mismatch stops the exercise, never try to fix the board.
# https://github.com/2winter-dev/hardware-for-software-engineers/actions/runs/52909974242
TABLE_SHA = "148b959cbff1c38aa8e1d5c0ba9d612c54997b945e56a63f41223eef650653a1"
LOADER_SHA = "c0a7e1949e61da9202eaf095487f2392cd6faaffc9b3d62c091c9d7ea2dc399f"
BOOT_SHA = "f94c5d786a7a8fab06ac5d10e33bf37711a6697636dc037559ea19cc410a17f0"
SOURCE_SHA = "9db7458ef319a0b3a7f2705f21e56d41616342eceb1ff2abed2c5647d4488aa1"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def read(path, limit=SIZE, exact=False):
    path = Path(path)
    require(path.is_file() and not path.is_symlink(), "需要独立的本地常规文件")
    with path.open("rb") as stream:
        data = stream.read(limit + 1)
    require(len(data) == limit if exact else 0 < len(data) <= limit, "文件长度不符")
    return data


def check_app(data, name):
    """Reject anything outside our specific unsigned ESP32 teaching format."""
    require(288 < len(data) <= LIMIT - START, "应用文件大小不符")
    require(data[0] == 0xE9 and 1 <= data[1] <= 16 and data[12:14] == b"\0\0"
            and data[3] >> 4 == 2 and data[23] == 1, "不是本练习的经典 ESP32 4 MiB 镜像")
    require(data[32:36] == b"\x32\x54\xcd\xab", "缺少应用描述")
    offset, checksum = 24, 0xEF
    for _ in range(data[1]):
        require(offset + 8 <= len(data), "应用段头不完整")
        length = struct.unpack_from("<I", data, offset + 4)[0]
        offset += 8
        require(offset + length <= len(data), "应用段超出文件")
        for byte in data[offset:offset + length]:
            checksum ^= byte
        offset += length
    end = (offset + 16) // 16 * 16
    require(len(data) == end + 32 and not any(data[offset:end - 1])
            and data[end - 1] == checksum
            and hashlib.sha256(data[:end]).digest() == data[end:],
            "应用长度、校验或尾部摘要不符")
    require(name.encode() + b"\0" in data and b"HB %s %lu %lu" in data,
            "没有找到预期的 Heartbeat 标记")


def compiled(name, source):
    folder = bench.ROOT / "output" / name
    require(not folder.is_symlink(), "构建路径异常")
    saved = json.loads(read(folder / "manifest.json", 65536))
    files = {path.name: read(path) for path in folder.glob("*.bin")}
    require({APP, TABLE, LOADER}.issubset(files), "需要应用、分区表和引导文件")
    hashes = {key: digest(data) for key, data in files.items()}
    hashes["Heartbeat.ino"] = digest(source)
    require(saved == {"build": name, "fqbn": bench.BOARD, "core": bench.CORE,
                      "sha256": hashes}, "源码、文件、版本或构建清单不一致")
    require(hashes[TABLE] == TABLE_SHA and hashes[LOADER] == LOADER_SHA,
            "引导程序或分区表与随书布局不符")
    check_app(files[APP], name)
    return files


def pad(app):
    return app + b"\xff" * (-len(app) % SECTOR)


def compare(actual, expected, label):
    require(len(actual) == len(expected), label + "长度不符")
    if actual != expected:
        i = next(i for i, (a, b) in enumerate(zip(actual, expected)) if a != b)
        raise ValueError(f"{label}不一致，第一处在 0x{i:06X}")


@dataclass(frozen=True)
class Trial:
    original: bytes
    old: bytes
    new: bytes

    def __post_init__(self):
        require(len(self.original) == SIZE, "需要 4 MiB 整片备份")
        require(len(pad(self.old)) == len(pad(self.new)) and START < self.end <= LIMIT,
                "两份应用必须占用相同数量的 app0 扇区")
        require(self.old != self.new, "两个版本的应用完全相同")
        require(self.original[START:self.end] == pad(self.old), "app0 并非旧版本，或末尾有其他数据")

    @property
    def end(self):
        return START + len(pad(self.new))

    def expected(self):
        return self.original[:START] + pad(self.new) + self.original[self.end:]

    def review(self):
        old, new = pad(self.old), pad(self.new)
        changed = [i for i in range(0, len(new), SECTOR)
                   if old[i:i + SECTOR] != new[i:i + SECTOR]]
        print("目标模型 · 经典 ESP32 DevKitC V4 · 4 MiB")
        print(f"{OLD} → {NEW}，app0 范围 0x{START:06X} 至 0x{self.end - 1:06X}")
        print(f"共 {len(new) // SECTOR} 个扇区，其中 {len(changed)} 个有差异。"
              f"第一个变化的扇区从 0x{START + changed[0]:06X} 开始。")
        print("整片备份 SHA-256", digest(self.original))
        print("旧应用 SHA-256", digest(self.old))
        print("新应用 SHA-256", digest(self.new))
        print("预计写后整片 SHA-256", digest(self.expected()))

    def validate_scope(self, raw):
        require(len(raw) == SIZE, "需要完整的 4 MiB 读回文件")
        require(raw[:START] == self.original[:START] and raw[self.end:] == self.original[self.end:],
                "计划范围之外也有变化。停止，核对设备、布局和读取时间。")

    def verify(self, raw, lines, restored=False):
        self.validate_scope(raw)
        compare(raw, self.original if restored else self.expected(), "整片读回")
        errors = bench.check(lines, OLD if restored else NEW)
        if errors:
            # Untrusted serial text is deliberately not echoed to the terminal.
            raise ValueError(f"运行记录未通过，共 {len(errors)} 项异常。请单独复核原始心跳。")


def evidence(before, second):
    require(not before.samefile(second), "两次备份不能引用同一文件")
    raw = read(before, SIZE, exact=True)
    compare(raw, read(second, SIZE, exact=True), "两次整片备份")
    source = read(bench.ROOT / "Heartbeat" / "Heartbeat.ino", 16384)
    old = source.replace(b'"hb-v2"', b'"hb-v1"', 1)
    require(source != old and digest(old.replace(b"\r\n", b"\n")) == SOURCE_SHA,
            "当前源码必须是随书 Heartbeat，仅将 BUILD_ID 从 hb-v1 改到 hb-v2")
    previous, current = compiled(OLD, old), compiled(NEW, source)
    boot = previous[LOADER]
    require(raw[0x1000:0x1000 + len(boot)] == boot, "原引导程序不符")
    require(raw[0x8000:0x8C00] == previous[TABLE], "0x8000 的分区表不同")
    require(digest(raw[0xE000:START]) == BOOT_SHA, "启动选择记录和练习板布局不同")
    return Trial(raw, previous[APP], current[APP])


def demo(fault="none"):
    # Inert, deliberately non-bootable patterns, never written to disk.
    old = b"SIMULATION ONLY / hb-v1" + bytes(range(256)) * 20
    new = b"SIMULATION ONLY / hb-v2" + bytes(reversed(range(256))) * 20
    board = bytearray(b"\xff" * SIZE)
    board[START:START + len(old)] = old
    board[0:4] = b"DEMO"
    trial = Trial(bytes(board), old, new)
    print("模拟板 · 内存中的教学数据，不是可启动固件")
    trial.review()
    board[START:trial.end] = b"\xff" * (trial.end - START)
    count = len(new) // 2 if fault == "interrupted" else len(new)
    board[START:START + count] = new[:count]
    if fault == "mismatch":
        board[START + 32] ^= 1
    try:
        trial.verify(bytes(board), bench.sample(NEW, drop=3 if fault == "heartbeat" else None))
    except ValueError as error:
        if fault == "none":
            raise
        print("模拟异常已检出。", error)
    else:
        require(fault == "none", "模拟异常未被检出")
        print("PASS · 整片读回与预计相同，hb-v2 十帧心跳通过")
        return
    print("仅在模拟板上回到原版本。")
    board[START:trial.end] = trial.original[START:trial.end]
    trial.verify(bytes(board), bench.sample(OLD), restored=True)
    print("RESTORED · 整片与备份相同，hb-v1 十帧心跳通过")


def plan(args, trial):
    restore = args.mode == "restore-plan"
    require(sys.stdin.isatty() and re.fullmatch(bench.PORT, args.port), "须在交互终端明确指定端口")
    if restore:
        failed = read(args.failed, SIZE, exact=True)
        trial.validate_scope(failed)
        require(failed != trial.original, "已与原始备份一致，请勿重复操作")
        print("待恢复的整片读回 SHA-256", digest(failed))
    target = OLD if restore else NEW
    action = "RESTORE" if restore else "REVIEW"
    print("以下只确认审查内容，不会连接设备。核对自有专用实验板、端口、保护状态和 app0。")
    require(input("请再输入已核对的端口 ") == args.port, "端口不符")
    phrase = f"{action} {target} {args.port} {digest(trial.original)[:12]}"
    require(input(f"仅确认这份计划，请输入 {phrase} ") == phrase, "已取消")
    require(trial == evidence(args.before, args.second), "复核期间文件发生变化")
    if restore:
        compare(read(args.failed, SIZE, exact=True), failed, "复核期间的待恢复文件")
    print(f"REVIEW ONLY · {target} · {args.port} · 仅允许审查 app0 范围内的应用文件")
    print(f"output/{target}/{APP} · 预期读回 SHA-256",
          digest(trial.original if restore else trial.expected()))
    print("无法从文件确认目标身份、保护状态或实际启动分区。没有执行任何设备命令。")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    commands = cli.add_subparsers(dest="mode")
    simulation = commands.add_parser("demo")
    simulation.add_argument("--fault", choices=["none", "interrupted", "mismatch", "heartbeat"],
                            default="none")
    for mode in ("review", "plan", "verify", "restore-plan", "verify-restore"):
        cmd = commands.add_parser(mode)
        cmd.add_argument("--before", type=Path, required=True)
        cmd.add_argument("--second", type=Path, required=True)
        if mode.endswith("plan"):
            cmd.add_argument("--port", required=True)
        if mode == "restore-plan":
            cmd.add_argument("--failed", type=Path, required=True)
        if mode.startswith("verify"):
            cmd.add_argument("--after", type=Path, required=True)
            cmd.add_argument("--log", type=Path, required=True)
    args = cli.parse_args()
    if args.mode in (None, "demo"):
        demo(getattr(args, "fault", "none"))
        return
    trial = evidence(args.before, args.second)
    trial.review()
    if args.mode.endswith("plan"):
        plan(args, trial)
    elif args.mode.startswith("verify"):
        require(not any(args.after.samefile(p) for p in (args.before, args.second)),
                "请指定另一次独立的读回文件")
        lines = read(args.log, 65536).decode("utf-8-sig").splitlines()
        trial.verify(read(args.after, SIZE, exact=True), lines, args.mode == "verify-restore")
        print("PASS · 提供的整片读回和心跳符合预期。文件无法证明设备身份。")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, EOFError) as error:
        raise SystemExit(str(error))
