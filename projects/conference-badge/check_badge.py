"""在电脑上检查会牌实验导出的两张图片。只读，不连接开发板。"""
import argparse
from pathlib import Path
import struct


ROOT = Path(__file__).resolve().parent
PIXEL_BYTES = 160 * 128 * 3  # 每行 480 字节，刚好是 4 的倍数。
HEADER_BYTES = 14 + 40
FILE_BYTES = HEADER_BYTES + PIXEL_BYTES


def read_pixels(path):
    """只验本实验约定的 BMP 布局，不尝试支持所有 BMP 变体。"""
    with path.open("rb") as source:
        data = source.read(FILE_BYTES + 1)
    if data[:2] != b"BM":
        raise ValueError("缺少 BM 文件标记。请导出 BMP，别只改扩展名。")
    if len(data) != FILE_BYTES:
        raise ValueError(f"文件应该有 {FILE_BYTES} 字节。请检查导出设置或重新复制。")
    size, offset, dib, width, height, planes, depth, compression, pixels = (
        struct.unpack_from("<I4xIIiiHHII", data, 2)
    )
    if (width, height) != (160, 128):
        raise ValueError(f"尺寸为 {width} × {height}，需要 160 × 128，且高度为正。")
    if (planes, depth, compression) != (1, 24, 0):
        raise ValueError("请导出 24 位、不压缩的 BMP。")
    if (size, offset, dib) != (FILE_BYTES, HEADER_BYTES, 40) or pixels not in (0, PIXEL_BYTES):
        raise ValueError("文件头和实验里的格式对不上。请从会牌编辑器重新导出。")
    return data[HEADER_BYTES:]


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", nargs="?", type=Path, default=ROOT,
                        help="含 name.bmp 和 project.bmp 的目录，默认检查脚本所在目录")
    folder = parser.parse_args(argv).folder
    pages = []
    for filename in ("name.bmp", "project.bmp"):
        path = folder / filename
        try:
            pages.append(read_pixels(path))
        except (OSError, ValueError) as error:
            print("FAIL", path, error)
        else:
            print("PASS", path, "160 × 128，24 位，未压缩")
    if len(pages) != 2:
        return 1
    if pages[0] == pages[1]:
        print("FAIL 两页像素完全一样。请分别导出姓名页和项目页。")
        return 1
    print("PASS 两页内容不同。请再打开图片，检查文字和方向。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
