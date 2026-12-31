"""Read the original teaching file only. Not a general KiCad parser or DRC."""
from pathlib import Path
from decimal import Decimal as D
from collections import defaultdict
import re

BOARD = Path(__file__).with_name("Drawer.kicad_pcb")
EXPECTED = {
    1: ("IN_3V3", {"J1.1", "J2.1"}),
    2: ("SW", {"J2.2", "R1.1"}),
    3: ("LED_A", {"R1.2", "D1.2"}),
    4: ("RETURN", {"D1.1", "J1.2"}),
}


def groups(text):
    """Read the small KiCad 6 subset used in this fixture, no quoted escapes."""
    stack = [[]]
    for token in re.findall(r'"[^"]*"|[()]|[^\s()"]+', text):
        if token == '(':
            stack.append([])
        elif token == ')':
            if len(stack) < 2:
                raise ValueError("意外右括号")
            child = stack.pop()
            stack[-1].append(child)
        else:
            stack[-1].append(token.strip('"'))
    if len(stack) != 1 or len(stack[0]) != 1 or stack[0][0][0] != "kicad_pcb":
        raise ValueError("请使用未另存的随书 PCB 示例")
    return stack[0][0]


def children(node, key):
    return [item[1:] for item in node if isinstance(item, list) and item[0] == key]


def single(node, key):
    result, = children(node, key)
    return result


def point(item, key):
    x, y = single(item, key)
    return D(x), D(y)


def check(text):
    board = groups(text)
    outline = single(board, "gr_rect")
    if (single(outline, "layer") != ["Edge.Cuts"] or
            point(outline, "start") != (100, 80) or point(outline, "end") != (140, 100)):
        raise ValueError("板框不符合本例")
    pads = {n: {} for n in EXPECTED}
    links = {n: defaultdict(set) for n in EXPECTED}
    for footprint in children(board, "footprint"):
        ref, = [row[1] for row in children(footprint, "fp_text") if row[0] == "reference"]
        x, y = point(footprint, "at")
        for pad in children(footprint, "pad"):
            net, label = single(pad, "net")
            n = int(net)
            dx, dy = point(pad, "at")
            if label != EXPECTED[n][0] or pad[1] != "thru_hole":
                raise ValueError(f"网络名或焊盘类型不符 {ref}")
            pads[n][ref + "." + pad[0]] = (x + dx, y + dy)
    for trace in children(board, "segment"):
        n = int(single(trace, "net")[0])
        if single(trace, "layer") != ["B.Cu"]:
            raise ValueError("本例只在板底走线")
        a, b = point(trace, "start"), point(trace, "end")
        links[n][a].add(b)
        links[n][b].add(a)
    for n, (label, expected) in EXPECTED.items():
        if set(pads[n]) != expected:
            raise ValueError(f"{label} 的端点不对")
        start, end = pads[n].values()
        seen, todo = set(), [start]
        while todo:
            p = todo.pop()
            if p not in seen:
                seen.add(p)
                todo.extend(links[n][p] - seen)
        if end not in seen or seen != links[n].keys():
            raise ValueError(f"{label} 中断或有不相连的铜线")
    return pads


if __name__ == "__main__":
    for net, pads in check(BOARD.read_text(encoding="utf8")).items():
        print(EXPECTED[net][0], " ↔ ".join(pads))
    print("四条路径都连到了预定焊盘。请另在 KiCad 中执行设计规则检查。")
