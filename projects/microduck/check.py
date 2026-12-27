"""第 20 章纸签核对。只读随书名册与本地 CSV，不探测端口，不控制设备。"""
import argparse
import csv
import json
from pathlib import Path
import re
import sys

ROSTER = Path(__file__).with_name("joints.json")
HEADER = ["position", "expected_id", "label", "tag", "read_id"]


def reference():
    joints = json.loads(ROSTER.read_text(encoding="utf-8"))
    rows = {}
    numbers = set()
    for item in joints:
        name, number, label = item["name"], item["id"], item["label"]
        if (not isinstance(name, str) or not name or name in rows
                or type(number) is not int or number in numbers
                or not isinstance(label, str) or not label):
            raise ValueError("随书 joints.json 的关节名、编号或标签有误，请恢复原文件。")
        numbers.add(number)
        rows[name] = (str(number), label)
    if len(rows) != 15:
        raise ValueError("随书 joints.json 应包含 15 个关节，请恢复原文件。")
    return rows


def blank_rows(roster):
    return [[name, number, label, "", ""] for name, (number, label) in roster.items()]


def check(rows, roster):
    issues = []
    positions, tags, numbers = {}, {}, {}
    names_by_id = {number: label for number, label in roster.values()}

    def remember(seen, key, line, field):
        if key in seen:
            issues.append(f"第 {line} 行与第 {seen[key]} 行的 {field} 重复，请对照两处记录。")
        else:
            seen[key] = line

    for line, row in enumerate(rows, 2):
        if len(row) != len(HEADER):
            issues.append(f"第 {line} 行有 {len(row)} 列，应为 5 列。检查空行、漏填的逗号或多出的列。")
            continue
        position, expected, label, tag, read = (s.strip() for s in row)
        if position not in roster:
            issues.append(f"第 {line} 行的 position 为空或不在名册中，请对照原表。")
            continue
        remember(positions, position, line, "position")
        number, name = roster[position]
        where = f"第 {line} 行（{name}）"
        if (expected, label) != (number, name):
            issues.append(f"{where}的前 3 列应为 {position},{number},{name}。请从空表恢复。")
        if not tag or not read:
            missing = " 和 ".join(field for field, value in (("tag", tag), ("read_id", read)) if not value)
            issues.append(f"{where}缺 {missing}。按纸签和单颗读数补记，未读就留空。")
        if tag:
            remember(tags, tag.casefold(), line, "tag")
        if read:
            if not re.fullmatch(r"[0-9]{1,3}", read):
                issues.append(f"{where}的 read_id 应填十进制整数，例如 13。")
                continue
            actual = str(int(read))
            remember(numbers, actual, line, "read_id")
            if actual != number:
                owner = names_by_id.get(actual)
                hint = f"按本表，{actual} 对应{owner}。" if owner else "这个编号不在本表中。"
                issues.append(f"{where}预期 {number}，读到 {actual}。{hint}")

    if len(rows) != len(roster):
        issues.append(f"应有 {len(roster)} 行数据，实际 {len(rows)} 行。请核对有无增删。")
    for position, (number, name) in roster.items():
        if position not in positions:
            issues.append(f"缺少{name}这一行，请从空表找回 {position},{number},{name}。")
    return issues


def report(rows, roster, title=""):
    issues = check(rows, roster)
    if issues:
        print(f"REVIEW {title}请复核以下记录")
        for issue in issues:
            print("  " + issue)
        print("  先对照实物位置、纸签和原始记录。不要按预期值猜填或直接改设备编号。")
        return False
    print(f"PASS {title}15 个位置与编号相符，纸签没有重复。只核对了表格。")
    return True


def demo(roster):
    rows = blank_rows(roster)
    for row in rows:
        row[3:] = ["S" + row[1], row[1]]
    print("以下三轮使用虚构数据，不连接硬件。")
    good = report(rows, roster, "① 完整登记　")
    knees = {row[1]: row for row in rows}
    knees["13"][4] = ""
    missing = report(rows, roster, "② 右膝漏登记　")
    knees["13"][4], knees["23"][4] = "23", "13"
    swapped = report(rows, roster, "③ 左右膝读数互换　")
    print("最后一轮 15 个号码全在，右膝和左膝却对不上。")
    return 0 if good and not missing and not swapped else 1


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="mode", required=True)
    commands.add_parser("demo", help="用三组虚构记录练习")
    commands.add_parser("init", help="新建空白表，不覆盖原文件").add_argument("csv", type=Path)
    commands.add_parser("check", help="核对已经填写的表格").add_argument("csv", type=Path)
    args = parser.parse_args(argv)
    try:
        roster = reference()
        if args.mode == "demo":
            return demo(roster)
        if args.mode == "init":
            with args.csv.open("x", encoding="utf-8-sig", newline="") as stream:
                writer = csv.writer(stream)
                writer.writerow(HEADER)
                writer.writerows(blank_rows(roster))
            print(f"已创建 {args.csv}。保留前 3 列，只填 tag 和 read_id。")
            return 0
        with args.csv.open(encoding="utf-8-sig", newline="") as stream:
            reader = csv.reader(stream, strict=True)
            if next(reader, None) != HEADER:
                raise ValueError("首行应为 " + ",".join(HEADER) + "，请核对列名和英文逗号。")
            rows = list(reader)
        return 0 if report(rows, roster) else 1
    except FileExistsError:
        print("文件已存在，未覆盖。请换一个新文件名。", file=sys.stderr)
    except UnicodeError:
        print("读不到 UTF-8 文本，请把表格另存为 UTF-8 CSV，再检查。", file=sys.stderr)
    except (KeyError, TypeError, json.JSONDecodeError):
        print("随书 joints.json 无法解析，请恢复原文件。", file=sys.stderr)
    except (OSError, ValueError, csv.Error) as error:
        print(f"无法完成核对，请检查路径或文件内容。{error}", file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main())
