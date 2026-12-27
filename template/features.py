"""Extra lessons shared by the printed, offline and public book."""
import html
from pathlib import Path
import re
import runpy

ROOT = Path(__file__).resolve().parents[1]


def tracker_data():
    # Run the same state machine as the command-line project. No network or device access.
    example = runpy.run_path(str(ROOT / "projects/pet-tracker/tracker.py"))
    cases = []
    for fourth in (112, 105):
        fence = example['Fence']()
        route = example['route']()
        route[3]['x'] = fourth
        packets = {p['t']:p for p in route}
        history = []
        for t in range(66):
            s = fence.ingest(packets[t], t) if t in packets else fence.status(t)
            history.append([fence.good['x'], fence.good['acc'], s['age'], s['zone'],
                            s['quality'], s['link'], s['pending'], s['event']])
        cases.append(history)
    return cases


# The puppy asks a question at the point where the reader has enough evidence.
TIPS = {
    1: (2, '灯灭了，电子去哪儿了？', '我把开关拨回去了。你也试试，停在「进入晶格」那一格再断开。蓝点还在动，消失的是朝同一边的平均漂移。'),
    2: (4, '我只碰了一下，数字怎么变了？', '把表笔接上去，电路就多了一条路。下次分压算得对、量出来却偏低，记得把我这条新路也画上去。'),
    4: (6, '猜猜哪两条腿本来就通？', '我转了半圈，按键看起来还跟原来一样。拔掉电源，把按键单独拿出来，用通断档把两对脚圈在纸上，接线时就有底了。'),
    7: (3, '我听见了，可我没听懂', '如果串口满屏乱码，先在纸上写下两边的波特率。发的是 115200，收的是 9600，线接得再认真也读不对。'),
    9: (3, '红表笔回家了吗？', '我习惯收工前看一眼。黑笔在 COM，红笔回到标着 V 的孔里。下次量电压之前，再看一遍。'),
    11: (5, '哪一行是我的板子？', '我盯住端口列表，拔掉开发板，那一行消失了。重新接上它再看一次，如果名字变了，就用新出现的那个。'),
    13: (4, '先拿白卡当我的替身', '我的毛蓬蓬的，拿鼻尖当起点还是拿毛尖当起点？用一张平整的白卡和一把尺子，咱们就能从同一个位置重新量一遍。'),
    15: (3, '我来回走过了同一个点', '第一次从远处靠近，第二次从近处退开。在 221 毫米这里停一下。指针记住了我刚才在哪一边，你也记住了吗？'),
    17: (5, '别急着说我回家啦', '拖到第 60 秒，接收端又听到了消息。可是它手里最后一个可信的位置已经是 35 秒前的了。你会在地图上把这个点画成什么样？'),
    18: (2, '你怎么知道跑的是新程序？', '我只看见屏幕在滚动。请把这次改的版本号指给我看，再找连续三行序号，看看板子有没有按约定的节拍报到。'),
    19: (3, '站远一点，还认得出我吗？', '我试着把「比熊工坊驻场首席试吃员」全写在第一行，结果字小得快看不见了。换成「小白」，把工坊放到下一行。你也退后一步，看看先读到了什么。'),
    20: (4, '这两只鞋，哪只是左脚的？', '我照着图纸摆好两只鞋，把写着「左」的纸签贴在左鞋底下。嘿，等我把鞋翻过来找螺丝孔，正好能看见它。'),
}


def puppy(pose):
    prop = [
        '<circle cx="88" cy="72" r="14" fill="#c1e4fc" fill-opacity=".72"/><path d="m98 83 10 12" stroke-width="7"/><path d="M81 70q1-5 6-5" stroke="white"/>',
        '<path d="M91 80q-9-2-9-12a12 12 0 1 1 22 6l-6 7Z" fill="#ffd86e"/><path d="m91 85 7 1M95 49l2-6m13 14 5-3M78 53l-4-6"/>',
        '<path d="M78 80Q66 66 80 63q9-2 11 7 6-10 13-4t-3 14l-12 9Z" fill="#ff9583"/>'
    ][pose]
    return f'''<svg viewBox="0 0 120 106" aria-hidden="true" fill="#fffdf5" stroke="#392e28" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M32 98Q29 73 49 66H66Q86 74 84 98" fill="#f8e9cf"/>
    <path d="M30 71q23 6 52-1L61 91Z" fill="#5185cb"/>
    <g transform="rotate({[-7,6,-3][pose]} 54 53)">
    <path d="M15 45Q3 38 13 25Q13 12 29 14Q35 2 48 9Q61 -1 70 10Q87 5 91 20Q106 23 99 39Q109 49 98 58Q95 73 80 70Q69 84 56 77Q40 86 30 73Q14 76 13 63Q1 55 15 45Z"/>
    <path d="M26 34Q12 40 15 56Q16 67 26 62M83 33Q98 39 96 53Q96 66 84 62" fill="#f4e5d1"/>
    <path d="M39 28q3-7 10-3 5-8 12-3" fill="none" stroke="#eddbbf"/>
    <g fill="#362e29" stroke="none"><ellipse cx="40" cy="45" rx="4.3" ry="5.4"/><ellipse cx="71" cy="45" rx="4.3" ry="5.4"/>
    <circle cx="41" cy="43" r="1.5" fill="#fff"/><circle cx="72" cy="43" r="1.5" fill="#fff"/>
    <ellipse cx="32" cy="53" rx="6" ry="3" fill="#ffb6a7"/><ellipse cx="79" cy="53" rx="6" ry="3" fill="#ffb6a7"/>
    <path d="M48 51Q55 47 63 51Q65 55 56 59Q47 56 48 51Z"/></g>
    <path d="M50 62q1 13 9 9l4-9" fill="#ef988b"/><path d="M44 60q6 6 12-2 7 8 12 1" fill="none"/></g>
    {prop}<path d="M16 95h88M24 94q-3-13 9-13t11 13ZM67 94q1-13 11-13t10 13Z"/></svg>'''


def accompany(num, body):
    if num not in TIPS:
        return body
    section, title, tip = TIPS[num]
    mark = f'<h2 id="ch{num}-{section}">'
    if mark not in body:
        raise ValueError(f"Missing heading for companion in chapter {num}")
    return body.replace(mark, f'<aside class="pal">{puppy(num%3)}<div><b>{title}</b>{tip}</div></aside>'+mark)


def dateline(ch):
    m = ch['meta']
    date = m['updated']
    return (f'<div class="dateline"><a href="index.html#updates">更新于 <time datetime="{date}">{date}</time></a>'
            f'<span>{html.escape(m["change"])}</span></div>')
