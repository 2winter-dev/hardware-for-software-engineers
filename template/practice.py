"""Produce readable, searchable problems before enhancing them in the browser."""
from html import escape
import re


def parse(source):
    blocks = re.split(r'^## (\d+) (.+)$', source.strip(), flags=re.M)
    cases = []
    for k in range(1, len(blocks), 3):
        label, title, raw = blocks[k:k + 3]
        n = int(label)
        scene, checks, answers, more = raw.strip().split('\n\n')
        tests = [line.removeprefix('- ').split(' | ') for line in checks.splitlines()]
        options = re.findall(r'^- \[([x ])\] (.+?) \| (.+)$', answers, re.M)
        if (n != len(cases)+1 or len(tests) != 3 or any(len(c) != 3 for c in tests)
                or len(options) != 3 or sum(x == 'x' for x, _, _ in options) != 1
                or not more.startswith('[') or not title.strip() or not scene.strip()):
            raise ValueError(f'Invalid exercise {label}')
        cases.append((title, scene, tests, options, more))
    return cases


def path(d, color='ink'):
    return f'<path class="{color}" d="{d}"/>'


def caption(x, y, txt, color='ink'):
    return f'<text x="{x}" y="{y}" class="{color}">{escape(txt)}</text>'


def tile(x, y, txt, color='ink', width=126):
    return (f'<rect x="{x-width/2}" y="{y-21}" rx="5" width="{width}" height="42" class="{color}"/>'
            + caption(x, y+6, txt, color))


def sketch(n):
    """Compact instrument diagrams. All facts are also present as text."""
    def chain(a, b, c):
        return (path('M146 61H187m-8-6 8 6-8 6M313 61H354m-8-6 8 6-8 6', 'dim')
                + tile(83, 61, a) + tile(250, 61, b, 'blue') + tile(417, 61, c))

    if n == 1:
        body = (path('M74 64H187M313 64H385M445 64H475') + tile(250,64,'220 Ω')
                + path('M158 64V28h-14') + path('M342 64V28h14','red')
                + caption(101,34,'黑笔') + caption(399,34,'红笔','red')
                + caption(49,70,'+','blue') + tile(415,64,'LED','red',60)
                + caption(250,110,'V  =  红笔读数  −  黑笔读数','dim'))
    elif n == 2:
        body = (caption(36,67,'5 V') + path('M58 61H76M166 61H234V28H295M234 61V95H295M395 28H431V95H395M431 61H447')
                + tile(121,61,'2 kΩ','ink',90) + tile(345,28,'3 kΩ','ink',100) + tile(345,95,'模块','blue',100)
                + caption(472,67,'0 V') + caption(201,92,'测点','blue') + '<circle cx="234" cy="61" r="5" fill="currentColor"/>')
    elif n == 3:
        body = (tile(78,60,'电源') + tile(422,60,'设备') + path('M141 45H359M141 76H359','blue')
                + caption(250,32,'供电线  →') + caption(250,105,'←  回流线'))
    elif n == 4:
        body = (path('M42 17V100H459','dim') + path('M42 99C52 31 68 20 132 20H455','blue')
                + path('M42 99Q140 60 230 46T455 30','red')
                + caption(115,50,'原件','blue') + caption(320,75,'替换件','red'))
    elif n == 5:
        body = (path('M36 60H458', 'dim') + path('M145 39V81M335 39V81')
                + caption(145,106,'0.8 V') + caption(335,106,'2.0 V') + caption(88,42,'低','blue')
                + caption(397,42,'高','blue') + caption(240,41,'？','red'))
    elif n == 7:
        body = (path('M20 31H50V85H90V31H130V85H170V31H210V85H250V31H290V85H330V31H370V85H410V31H480','blue')
                + caption(70,113,'起始') + caption(250,113,'数据 · 最低位先到') + caption(431,113,'停止'))
    elif n == 8:
        body = ''
        for i, (dx,dy) in enumerate([(0,-26),(-26,0),(0,26),(26,0)]):
            x = 73 + 118*i
            body += (f'<circle class="dim" cx="{x}" cy="48" r="32"/>'
                     f'<circle fill="currentColor" cx="{x+dx}" cy="{48+dy}" r="6"/>'
                     + caption(x,109, str(75*i)+' ms'))
    elif n == 9:
        body = path('M30 33H470','red')
        body += ''.join(f'<circle cx="{x}" cy="56" r="6" class="ink"/>' for x in range(40,470,20))
        body += caption(102,103,'上半段') + caption(250,103,'中间通吗？','blue') + caption(399,103,'下半段')
    elif n == 14:
        body = (path('M26 89H74V59H115V89H211V59H256V89H348V59H389V89H474','blue')
                + caption(95,41,'1500 µs') + caption(236,41,'1650 µs') + caption(369,41,'1500 µs'))
    elif n in (13,15):
        vals = [100,300,100] if n == 13 else [300,221,199,221]
        coords = [(78+int(i*344/(len(vals)-1)), int(103-(v-90)*.30)) for i,v in enumerate(vals)]
        body = path('M'+'L'.join(f'{x} {y}' for x,y in coords),'blue')
        for (x,y),v in zip(coords,vals):
            body += f'<circle fill="currentColor" cx="{x}" cy="{y}" r="5"/>'+caption(x,y-17, str(v)+' mm')
    elif n == 20:
        body = path(''.join(f'M{67+70*i} 61h16' for i in range(6)), 'dim')
        for i,txt in enumerate(['HAT','33','32','34','31','30','HUB']):
            body += tile(40+70*i,61,txt,'blue' if i in (1,2) else 'ink',54)
    else:
        body = chain(*{
            6: ('按键 +1','断电重启','次数 0'),
            10: ('设定 3.3 V','CC 亮起','实测 1 V'),
            11: ('两块都在','取下 A','插回 A'),
            12: ('扫描器','地址字节','读 / 写'),
            16: ('初始状态','输入历史','221 mm'),
            17: ('25 s 定位','60 s 收包','解除告警？'),
            18: ('序号 1','序号 2','序号 3'),
            21: ('遮住感光头','灯亮','又灭了'),
            22: ('按下 80 ms','程序在等','没有记录'),
            23: ('上次 24 ℃','连接中断','仍是 24 ℃'),
            24: ('转一格','边沿 × 4','跳了四项'),
            25: ('检查通过','焊上排针','插不进去'),
            26: ('芯片休眠','整板电流','还剩 5 mA'),
            19: ('打开姓名图','打开项目图','显示姓名页')
        }[n])
    return f'<svg class="case-art" viewBox="0 0 500 124" aria-hidden="true">{body}</svg>'


def render(cases, inline):
    select, parts = [], []
    for n, (title, scene, tests, options, more) in enumerate(cases, 1):
        label = f'{n:02d} {escape(title)}'
        select.append(f'<option value="case-{n}">{label}</option>')
        checks = ''.join(
            f'<details class="evidence"><summary>{escape(key)}</summary>'
            f'<div><b>{escape(value)}</b>{escape(note)}</div></details>'
            for key, value, note in tests)
        choices = ''.join(
            f'<details class="diagnosis" data-pass="{int(correct=="x")}"><summary>'
            f'<span>{letter}</span>{escape(option)}</summary><div><b>'
            f'{"判断正确" if correct=="x" else "再想想"}</b>{escape(why)}</div></details>'
            for letter,(correct,option,why) in zip("ABC", options))
        parts.append(f'''<section class="case-sheet">
<div class="case-paper case-heading"><b>比熊工坊　/　故障排查练习册</b>
<a href="https://bichonworks.2winter.com/practice#case-{n}">在线试一试　·　{n:02d} / {len(cases):02d}</a></div>
<h2 id="case-{n}">{label}</h2>
<p>{escape(scene)}</p>{sketch(n)}
<div class="case-label">先查记录 <span>任选两项以上</span></div>
<div class="case-tests">{checks}</div>
<div class="case-paper case-write"><div>我从哪两项记录看出了什么</div><div>下一步我会怎么验证</div></div>
<div class="case-label">你的判断<span class="case-paper">先遮住下面的答案，写完再核对</span> <span class="case-status" role="status"></span></div>
<div class="case-choices">{choices}</div>
<div class="case-ref">{inline(more)}</div>
<div class="case-paper case-byline">比熊工坊　·　Winter、BBCat 与 Codex　·　CC BY-SA 4.0</div>
</section>''')
    return f'''<div id="case-nav" hidden>
      <label for="case-list">选题</label><select id="case-list">{"".join(select)}</select>
      <button type="button" id="case-review">复习错题</button>
      <div class="case-meter"><span></span></div><output id="case-total"></output>
    </div>
    <noscript>逐题展开记录和选项即可阅读理由。开启 JavaScript 可切换单题、记录进度并复习。</noscript>
    {"".join(parts)}
    <div id="case-actions" hidden><button id="case-again">重做本题</button>
      <button id="case-print">打印全册</button>
      <button id="case-next">下一题 →</button></div>
    <p id="case-save" hidden>进度只存在当前浏览器。每题可以重做，曾答错的题会留在复习列表，直到下次一遍答对。</p>'''
