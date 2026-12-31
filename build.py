#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
构建脚本：把 content/*.md 渲染成一本分章节的 O'Reilly 风格 HTML 书（每章一个页面）。

用法：
    python3 build.py            # 生成 dist/index.html 及各章节页面

只依赖 Python 标准库。Markdown 支持的是本书用到的子集：
标题、段落、加粗、斜体、行内代码、链接、无序/有序列表、引用、
GFM 表格（可用 "Table: 标题" 指定表题）、围栏代码块、原始 HTML 块，
以及 :::note / :::tip / :::warn / :::sw / :::pit / :::lab 提示块。
"""

import base64
import html
import json
import re
from urllib.parse import quote, urlencode
from template.parts import spot
from template import atlas, features, kits, learning, photos, practice, site
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CONTENT = ROOT / "content"
TEMPLATE = ROOT / "template"
DIST = ROOT / "dist"
REPOSITORY = "https://github.com/2winter-dev/hardware-for-software-engineers"

BOOK = {
    "title": "给软件工程师看的硬件入门小册子",
    "en_title": "Hardware for Software Engineers",
    "subtitle": "从点亮一盏灯开始，学会看电路图、接线和排查故障",
    "series": "致敬 O'Reilly 动物书系列",
    "series_en": "In Tribute to O'Reilly's Animal Guide Series",
    "series_no": "我们的 No. 001",
    "imprint": "Bichon Works",
    "imprint_cn": "比熊工坊",
    "edition": "Early Release · 开源版 v0.22.0",
    "year": "2026 年 12 月",
    "authors": "Winter、BBCat（WorkBuddy）与 Codex（OpenAI）",
    "cover_authors": "Winter, BBCat & Codex",
    "credit": "Winter 把握全书方向，BBCat 编写初稿，Codex 参与修订、图解与互动实验设计",
}

CALLOUTS = {
    "note": ("i", "说明"),
    "tip": ("✓", "提示"),
    "warn": ("!", "警告"),
    "sw": ("&lt;/&gt;", "软件工程师视角"),
    "pit": ("×", "踩坑实录"),
    "lab": ("⚙", "动手实验"),
}


# ---------------------------------------------------------------------------
# 元数据
# ---------------------------------------------------------------------------

def parse_meta(text: str):
    m = re.match(r"^\s*<!--meta\n(.*?)\n-->\s*\n?", text, re.S)
    if not m:
        return {}, text
    meta = {}
    for line in m.group(1).splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            meta[k.strip()] = v.strip()
    return meta, text[m.end():]


# ---------------------------------------------------------------------------
# 行内渲染
# ---------------------------------------------------------------------------

def link_attrs(url):
    return 'target="_blank" rel="noopener"' if url.startswith(("https://", "http://")) else ""


def render_inline(text: str) -> str:
    codes = []

    def stash(m):
        codes.append(m.group(1))
        return f"\x00{len(codes) - 1}\x00"

    text = re.sub(r"`([^`]+)`", stash, text)
    text = re.sub(r"&(?!#?\w+;)", "&amp;", text).replace('<', '&lt;').replace('>', '&gt;')
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<![\w*])\*([^\s*][^*]*?)\*(?![\w*])", r"<em>\1</em>", text)
    text = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)",
                  lambda m: f'<a href="{m.group(2)}" {link_attrs(m.group(2))}>{m.group(1)}</a>', text)

    def unstash(m):
        return "<code>" + html.escape(codes[int(m.group(1))], quote=False) + "</code>"

    return re.sub(r"\x00(\d+)\x00", unstash, text)


# ---------------------------------------------------------------------------
# 块级渲染
# ---------------------------------------------------------------------------

def split_table_row(line: str):
    line = line.strip()
    if line.startswith("|"):
        line = line[1:]
    if line.endswith("|"):
        line = line[:-1]
    return [c.strip().replace(r"\|","|") for c in re.split(r"(?<!\\)\|(?=(?:[^`]*`[^`]*`)*[^`]*$)",line)]


class ChapterRenderer:
    def __init__(self, ctx):
        self.ctx = ctx
        self.h2 = 0
        self.h3 = 0

    def render(self, src: str) -> str:
        lines = src.split("\n")
        out = []
        i = 0
        n = len(lines)
        pending_table_caption = None

        while i < n:
            raw = lines[i]
            s = raw.strip()

            if not s:
                i += 1
                continue

            # 围栏代码块
            if s.startswith("```"):
                m = re.match(r"```(\w*)\s*(.*)$", s)
                lang = m.group(1) or "text"
                info = m.group(2).strip()
                title = ""
                tm = re.search(r'title="([^"]+)"', info)
                if tm:
                    title = tm.group(1)
                i += 1
                buf = []
                while i < n and not lines[i].strip().startswith("```"):
                    buf.append(lines[i])
                    i += 1
                i += 1
                code = html.escape("\n".join(buf), quote=False)
                label = f'<div class="code-title">{html.escape(title)}</div>' if title else ""
                out.append(
                    f'<div class="code-block">{label}<pre><code class="lang-{lang}">{code}</code></pre></div>'
                )
                continue

            # 提示块
            if s.startswith(":::"):
                m = re.match(r":::(\w+)\s*(.*)$", s)
                kind, title = (m.group(1), m.group(2).strip()) if m else ("note", "")
                i += 1
                buf = []
                while i < n and lines[i].strip() != ":::":
                    buf.append(lines[i])
                    i += 1
                i += 1
                inner = ChapterRenderer(self.ctx).render("\n".join(buf))
                icon, default_title = CALLOUTS.get(kind, CALLOUTS["note"])
                label = title or default_title
                out.append(
                    f'<div class="callout callout-{kind}">'
                    f'<div class="callout-head"><span class="callout-icon">{icon}</span>{html.escape(label)}</div>'
                    f'<div class="callout-body">{inner}</div></div>'
                )
                continue

            # 表题
            if s.startswith("Table:"):
                pending_table_caption = s[len("Table:"):].strip()
                i += 1
                continue

            # 原始 HTML 块
            if s.startswith("<"):
                buf = [raw]
                depth = 0
                i += 1

                def count_tags(t):
                    opens = len(re.findall(r"<(figure|div|svg|table|section|details)\b", t))
                    closes = len(re.findall(r"</(figure|div|svg|table|section|details)>", t))
                    return opens - closes

                depth += count_tags(raw)
                while i < n and depth > 0:
                    buf.append(lines[i])
                    depth += count_tags(lines[i])
                    i += 1
                out.append("\n".join(buf))
                continue

            # 标题
            if s.startswith("### "):
                self.h3 += 1
                out.append(f'<h3 id="{self.ctx["anchor"]}-h{self.h3}">{render_inline(s[4:].strip())}</h3>')
                i += 1
                continue
            if s.startswith("## "):
                self.h2 += 1
                out.append(f'<h2 id="{self.ctx["anchor"]}-{self.h2}">{render_inline(s[3:].strip())}</h2>')
                i += 1
                continue

            # 分隔线
            if s in ("---", "***"):
                out.append('<hr class="rule">')
                i += 1
                continue

            # 引用
            if s.startswith("> "):
                buf = []
                while i < n and lines[i].strip().startswith(">"):
                    buf.append(lines[i].strip().lstrip(">").strip())
                    i += 1
                out.append(f'<blockquote><p>{render_inline(" ".join(buf))}</p></blockquote>')
                continue

            # 表格
            if "|" in s and i + 1 < n and re.match(r"^\s*\|?[\s:\-|]+\|?\s*$", lines[i + 1]) and "-" in lines[i + 1]:
                header = split_table_row(s)
                i += 2
                rows = []
                while i < n and "|" in lines[i].strip() and lines[i].strip():
                    rows.append(split_table_row(lines[i]))
                    i += 1
                cap = ""
                if pending_table_caption:
                    cap = f"<caption>{render_inline(pending_table_caption)}</caption>"
                    pending_table_caption = None
                th = "".join(f"<th>{render_inline(c)}</th>" for c in header)
                body = ""
                for r in rows:
                    tds = "".join(f"<td>{render_inline(c)}</td>" for c in r)
                    body += f"<tr>{tds}</tr>"
                out.append(
                    f'<div class="table-wrap"><table>{cap}<thead><tr>{th}</tr></thead><tbody>{body}</tbody></table></div>'
                )
                continue

            # 无序列表
            if re.match(r"^[-*]\s+", s):
                items = []
                while i < n and re.match(r"^[-*]\s+", lines[i].strip()):
                    items.append(re.sub(r"^[-*]\s+", "", lines[i].strip()))
                    i += 1
                lis = "".join(f"<li>{render_inline(t)}</li>" for t in items)
                out.append(f"<ul>{lis}</ul>")
                continue

            # 有序列表
            if re.match(r"^\d+\.\s+", s):
                items = []
                while i < n and re.match(r"^\d+\.\s+", lines[i].strip()):
                    items.append(re.sub(r"^\d+\.\s+", "", lines[i].strip()))
                    i += 1
                lis = "".join(f"<li>{render_inline(t)}</li>" for t in items)
                first = int(s.split(".", 1)[0])
                start = f' start="{first}"' if first != 1 else ""
                out.append(f"<ol{start}>{lis}</ol>")
                continue

            # 段落
            buf = []
            while i < n:
                t = lines[i].strip()
                if not t:
                    break
                if (t.startswith(("```", ":::", "## ", "### ", "> ", "<")) or t in ("---", "***")
                        or t.startswith("Table:") or re.match(r"^[-*]\s+", t) or re.match(r"^\d+\.\s+", t)):
                    break
                buf.append(t)
                i += 1
            if buf:
                out.append(f"<p>{render_inline(''.join(buf))}</p>")

        return "\n".join(out)


# ---------------------------------------------------------------------------
# 页面片段
# ---------------------------------------------------------------------------

def repository_link(compact=False):
    text = '' if compact else 'GitHub 仓库'
    return (f'<a class="repo-link" href="{REPOSITORY}" target="_blank" rel="noopener" '
            f'title="在 GitHub 上查看本书" aria-label="本书的 GitHub 仓库（新标签页）">{icon("github")}{text}</a>')


def revision_links(page):
    """Prefill GitHub issue forms from source metadata, even in the offline edition."""
    meta = page.get('meta', page)
    title = meta['title']
    if 'num' in meta:
        title = f'第 {meta["num"]} 章 {title}'
    elif 'letter' in meta:
        title = f'附录 {meta["letter"]} {title}'
    elif 'cn' in meta:
        title = f'第{meta["cn"]}部分 {title}'
    url = site.ORIGIN + site.path(page['anchor'] + '.html')
    attrs = 'target="_blank" rel="noopener"'
    links = []
    for kind, name in [('errata', '报告勘误'), ('correction', '建议修正'), ('addition', '补充内容')]:
        query = urlencode({'template': kind + '.yml', 'labels': kind,
                           'title': f'【{name}】{title}', 'page': url})
        links.append(f'<a href="{REPOSITORY}/issues/new?{html.escape(query)}" {attrs}>{name}</a>')
    if 'exhibit_source' in page:
        source = quote(page['exhibit_source'], safe='')
        links.append(f'<a class="edit-source" href="{REPOSITORY}/edit/main/template/{source}" {attrs}>'
                     f'{icon("notes")} 编辑展品</a>')
    elif 'file' in page:
        source = quote(page['file'], safe='')
        links.append(f'<a class="edit-source" href="{REPOSITORY}/edit/main/content/{source}" {attrs}>'
                     f'{icon("notes")} 编辑书稿</a>')
    return '<div class="revision-links">' + ''.join(links) + '</div>'


def revision_menu(page):
    return (f'<details class="revision-menu"><summary>勘误与补充{icon("down")}</summary>'
            f'<div class="revision-box"><small>在 GitHub 上参与本页修订</small>'
            f'{revision_links(page)}</div></details>')


def revision_panel(page):
    return (f'<section id="contribute" class="revision-box" aria-label="参与本页修订">'
            f'<div class="revision-head"><strong>一起完善这一页</strong>{repository_link()}</div>'
            f'<small>选择反馈类型，GitHub 表单会自动填入本页标题和链接。</small>'
            f'{revision_links(page)}</section>')


def chapter_html(ch: dict, html_body: str) -> str:
    kind = ch["meta"].get("kind", "chapter")
    if kind in ("studio", "exhibit"):
        m = ch["meta"]
        return f'''<article class="chapter studio-page">
          <header class="chapter-head"><div class="ch-label">比熊工坊　/　动手学</div>
          {revision_menu(ch)}<h1>{m['title']}</h1><p class="ch-sub">{m['subtitle']}</p></header>
          <div class="chapter-body">{html_body}</div>{features.dateline(ch)}</article>'''
    if kind == "practice":
        m = ch["meta"]
        return f'''<article class="chapter">
          <header class="chapter-head"><div class="ch-label">练习册　/　26 道实战题</div>
          {revision_menu(ch)}<h1>{m['title']}</h1><p class="ch-sub">{m['subtitle']}</p></header>
          <div class="chapter-body">{html_body}</div>{features.dateline(ch)}</article>'''
    if kind == "lab":
        return f'''<header class="work-title"><h1>{render_inline(ch["meta"]["title"])}</h1>
            <a href="lab.html?demo=guide">跟着接灯</a><a href="#lab-2">接线步骤</a><a href="#lab-5">时间实验</a>{revision_menu(ch)}</header>
          <section id="dc-lab" aria-label="自由接线实验台">
            <noscript>请打开 JavaScript 启动实验台。下方有接线表和计算示例。</noscript>
          </section>
          <article class="chapter work-copy">{features.dateline(ch)}
          <aside class="pal">{features.puppy(0)}<div><b>比熊的观察题</b>我把电源关了，扇叶还在转。要是按下「暂停」，它也停了。哪一次是电流真的变了？试试<a href="lab.html?demo=motor">电机实验</a>，看电源上的数字。</div></aside>
          <div class="chapter-body">{html_body}</div></article>'''
    if kind == "preface":
        label = ch["meta"].get("label", "前言")
        head = (
            f'<header class="chapter-head preface-head" id="{ch["anchor"]}">'
            f'<div class="ch-label">{label}</div>'
            f'{revision_menu(ch)}'
            f'<h1>{render_inline(ch["meta"]["title"])}</h1>'
            + (f'<p class="ch-sub">{render_inline(ch["meta"]["subtitle"])}</p>' if ch["meta"].get("subtitle") else "")
            + "</header>"
        )
        puppy = features.puppy(0).replace('<svg ', '<svg width="120" height="106" ', 1)
        drawing = (TEMPLATE / 'lid.html').read_text().replace('{{puppy}}', puppy)
        html_body = html_body.replace('<div id="lid-demo"></div>', drawing)
        return (f'<article class="chapter preface">{head}<div class="chapter-body">{html_body}</div>'
                f'{features.dateline(ch)}</article>')

    if kind == "appendix":
        label = "APPENDIX " + ch["meta"]["letter"]
        head = (
            f'<header class="chapter-head appendix-head" id="{ch["anchor"]}">'
            f'<div class="ch-label">{label}</div>'
            f'{revision_menu(ch)}'
            f'<h1>{render_inline(ch["meta"]["title"])}</h1>'
            + (f'<p class="ch-sub">{render_inline(ch["meta"]["subtitle"])}</p>' if ch["meta"].get("subtitle") else "")
            + features.dateline(ch) + "</header>"
        )
        return f'<article class="chapter appendix">{head}<div class="chapter-body">{html_body}</div></article>'

    num = ch["meta"].get("num", "")
    goals = []
    if ch["meta"].get("goals"):
        goals = [g.strip() for g in ch["meta"]["goals"].split("|") if g.strip()]
    goals_html = ""
    if goals:
        li = "".join(f"<li>{render_inline(g)}</li>" for g in goals)
        goals_html = f'<div class="goals"><div class="goals-title">这一章学什么</div><ul>{li}</ul></div>'
    lead = ""
    if ch["meta"].get("lead"):
        lead = f'<p class="ch-lead">{render_inline(ch["meta"]["lead"])}</p>'
    sub = f'<p class="ch-sub">{render_inline(ch["meta"]["subtitle"])}</p>' if ch["meta"].get("subtitle") else ""
    jumps = ""
    for n, target, title, _ in EXTRA + STUDIO_LABS + KIT_LABS:
        if int(num) == n:
            jumps += f'<a class="lab-jump" href="#{target}">{icon("lab")} 互动实验 · {title} →</a>'
    if int(num) in LABS:
        jumps += f'<a class="lab-jump" href="#lab">{icon("lab")} 互动实验 · {LABS[int(num)][1]} →</a>'
    head = (
        f'<header class="chapter-head" id="{ch["anchor"]}">'
        f'<div class="ch-label"><span class="ch-num">第 {num} 章</span>'
        f'<a class="changed" href="#chapter-update">更新于 {ch["meta"]["updated"]}</a></div>'
        f'{revision_menu(ch)}'
        f'<h1>{render_inline(ch["meta"]["title"])}</h1>'
        f'{sub}{lead}{jumps}{goals_html}{learning.terms(int(num))}'
        f'</header>'
    )
    return (
        f'<article class="chapter" id="{ch["anchor"]}-article" data-ch="{ch["anchor"]}">'
        f'{head}<div class="chapter-body">{html_body}</div>'
        f'<div id="chapter-update">{features.dateline(ch)}</div></article>'
    )


def part_opener(part: dict) -> str:
    items = "".join(
        f'<li><a href="{c["anchor"]}.html"><span class="toc-num">{c["meta"].get("num")}</span>'
        f'<span>{render_inline(c["meta"]["title"])}</span></a></li>'
        for c in part["chapters"]
    )
    return (
        f'<section class="part-opener" id="{part["anchor"]}">'
        f'<div class="part-kicker">第{part["cn"]}部分<span>PART {part["id"]}</span></div>'
        f'{revision_menu(part)}'
        f'{spot(part["id"])}<h1 class="part-title">{render_inline(part["title"])}</h1>'
        f'<p class="part-intro">{render_inline(part.get("intro", ""))}</p>'
        f'<ol class="part-list">{items}</ol>'
        f'</section>'
    )


# ---------------------------------------------------------------------------
# 封面 / 版权页 / 目录 / 导航 / 页面壳
# ---------------------------------------------------------------------------

# One model per chapter. The section number marks the end of the introduction.
LABS = {
    1: (4, "欧姆定律与 LED 亮度", "把 220 Ω 换成 1 kΩ，电流还剩多少？"),
    2: (4, "RC 充电曲线", "充电时间加倍，电容两端的电压也会加倍吗？"),
    3: (1, "电池带载压降", "电机一启动，电池两端的电压为什么会下降？"),
    5: (1, "逻辑电平与门限", "数字输入遇到 1.6 V，应该读成几？"),
    7: (2, "UART 逐位解码", "顺着波形数一数，发一个字节要占几格？"),
    8: (2, "ADC 量化阶梯", "输入电压没变，换成 12 位，读数会变成多少？"),
    9: (4, "面包板的内部连线", "掀开面包板，找出哪些孔共享一片金属夹。"),
    14: (2, "舵机脉宽与位置", "位置由脉宽决定，换个周期试试看。"),
    15: (2, "测距指针的滞回", "白卡两次都停在 221 毫米处，指针为什么没指向同一个位置？"),
}
EXTRA = [(1, "charge-journey", "从电路到一个电子", "合上开关，再放大铜线，找找哪些东西在动。"),
         (17, "tracker-lab", "宠物定位器的电子围栏", "第 60 秒收到消息，可以说它回家了吗？"),
         (19, "badge-lab", "做一枚可编程电子会牌", "填上昵称，按 B 展示项目，再把两页画面和程序一起带走。"),
         (20, "duck-lab", "Microduck 的十五个关节", "找到左膝，再断开一根线。哪几颗舵机会一起失联？")]
KIT_LABS = [(25, "board-test", "用表笔查裸板", "一根线不通，还是多通了一根？在八个焊盘中找出故障。")]
EXPERIMENTS = [EXTRA[0], *((n, 'lab', name, hint) for n, (_, name, hint) in LABS.items()), *EXTRA[1:]]
STUDIO_LABS = [
    (1, 'field', '电势和电场', '把两块金属板拉远，受力怎样变？'),
    (2, 'energy', '电能去了哪里', '保持电流不变，让电路多工作两秒。'),
    (3, 'flux', '转动的线圈', '线圈停下时，两端还有电压吗？'),
    (6, 'tiny-cpu', '两条指令的计算机', '在两次时钟之间，谁会记住刚才的结果？'),
    (21, 'studio-21', '自动感光夜灯', '看光敏电阻和电容怎样决定开灯时刻。'),
    (22, 'studio-22', '呼吸灯和按钮', '按钮按住 80 毫秒，程序看到了吗？'),
    (23, 'studio-23', '手机上的温度计', '手机能访问板子，屏幕上的温度就是最新的吗？'),
    (24, 'studio-24', '菜单和电子骰子', '按下、按住和松开会发生什么？'),
    (25, 'studio-25', '追一条 PCB 走线', '从电源到开关，哪两个焊盘相连？'),
    (26, 'studio-26', '休眠与续航', '每分钟只醒两秒，整块板能运行多久？'),
]
EXPERIMENTS.extend(STUDIO_LABS + KIT_LABS)
PART_NAMES = {"I":"认识电", "II":"认识元件与芯片", "III":"第一次动手", "IV":"让硬件听你的指挥", "V":"从原型到产品", "VI":"比熊工坊项目实战"}
STUDIOS = [('projects', '跟着做一个项目'), ('clock', '桌面时钟实作'), ('museum', '比熊元件博物馆'), ('instruments', '比熊仪器实验室'), ('teardowns', '比熊工坊拆解室')]


def icon(name):
    return f'<svg class="ico i-{name}" aria-hidden="true"><use href="#i-{name}"/></svg>'


def build_cover(src):
    mask = base64.b64encode((TEMPLATE / "bichon-mask.svg").read_bytes()).decode("ascii")
    return f"""
<section class="hero" id="top">
  <div class="hero-text">
    <div class="eyebrow">{BOOK["en_title"]}</div>
    <h1>给软件工程师看的<br><em>硬件入门小册子</em></h1>
    <p>第一次接电路？跟着图，<a href="lab.html?demo=guide">在屏幕上点亮一盏灯</a>。</p>
    <div class="byline"><b>{html.escape(BOOK['cover_authors'])}</b><i></i><a href="#updates">{BOOK['edition'].split(' · ')[-1]} · 更新日志</a><i></i>CC BY-SA 4.0</div>
    <div class="hero-actions">
      <a class="primary" id="start" href="ch1.html">开始阅读 {icon('arrow')}</a>
      <a class="secondary" href="preface.html">{icon('book')} 阅读前言</a>
    </div>
  </div>
  <div class="plate" style="--fur-mask:url(data:image/svg+xml;base64,{mask})">
    {(TEMPLATE/'plate.svg').read_text()}
    <img src="{src}" fetchpriority="high" alt="站立的比熊犬，原书木刻风封面插图" width="760" height="861">
    <div class="plate-caption">Fig. 01 <span></span> Bichon Frisé</div>
  </div>
</section>"""


def section_head(title, small, right=""):
    return (f'<div class="section-head"><h2>{title}</h2><span>{small}</span>'
            f'<div class="section-side">{right}</div></div>')


def changelog():
    content = (ROOT / 'CHANGELOG.md').read_text().replace(site.ORIGIN+'/', '').replace('](#toc)', '](index.html#toc)')
    content = content.replace('](CONTRIBUTING.md)', f']({REPOSITORY}/blob/main/CONTRIBUTING.md)')
    content = re.sub(r'\]\((ch\d+|lab|practice|projects|clock|instruments|museum(?:-[a-z0-9-]+)?|teardowns|preface|appendix-[a-d])(?=[#?)]|$)', r'](\1.html', content)
    items = []
    for i, section in enumerate(re.split(r'^## ', content, flags=re.M)[1:]):
        title, text = section.split('\n', 1)
        detail = ChapterRenderer({"anchor":f"updates-{i}"}).render(text)
        items.append(f'<details {"open" if i==0 else ""}><summary>{html.escape(title)}</summary>{detail}</details>')
    return "".join(items)


def build_toc(parts, appendix):
    cards = []
    for part in parts:
        k = part["id"]
        chs = []
        for ch in part["chapters"]:
            m = ch["meta"]
            chs.append(f'<li><a href="{ch["anchor"]}.html"><small>{int(m["num"]):02d}</small>'
                       f'<span>{render_inline(m["title"])}<em>{render_inline(m.get("subtitle",""))}</em></span></a></li>')
        cards.append(f'''<section class="part part-{k}">
        <a class="part-head" href="{part["anchor"]}.html">
          <div><small>PART {k}</small><h3>{PART_NAMES.get(k,part['title'])}</h3></div>{spot(k)}
        </a><ol>{"".join(chs)}</ol></section>''')
    buttons = (f'<div class="switch"><button data-view="grid" aria-pressed="true" aria-label="卡片视图" title="卡片视图">{icon("grid")}</button>'
               f'<button data-view="list" aria-pressed="false" aria-label="列表视图" title="列表视图">{icon("list")}</button></div>')
    labs = ''.join(f'<a href="ch{n}.html#{target}"><small>LAB {i:02d}</small><div><h3>{name}</h3>'
                   f'<p>{hint}</p></div>{icon("arrow")}</a>' for i,(n,target,name,hint) in enumerate(EXPERIMENTS,1))
    refs = ''.join(f'<a href="{ch["anchor"]}.html"><small>{ch["meta"]["letter"]}</small>'
                   f'{ch["meta"]["title"]}{icon("arrow")}</a>' for ch in appendix)
    return (TEMPLATE / "routes.html").read_text() + f"""
<section class="home-section" id="toc">
  {section_head('章节目录','Contents', f'<span>{len(parts)} 部分　/　{sum(len(p["chapters"]) for p in parts)} 章</span>' + buttons)}
  <p class="road-note">从左到右按学习顺序读。第 21～26 章是新课，安排在独立项目前。原来的章号和书签都保留了。</p>
  <div id="parts">{"".join(cards)}</div>
</section>
<section class="home-section" id="labs">{section_head('互动实验','Labs','无需开发板 · 浏览器内模拟')}
  <div class="studio-links">
    <a href="museum.html"><b>比熊元件博物馆 ↗</b><span>对着实拍认零件，转动模型看引脚，选一件放进面包板。</span></a>
    <a href="instruments.html"><b>比熊仪器实验室 ↗</b><span>从表笔和旋钮开始，在示波器里找一个忽然消失的信号。</span></a>
    <a href="teardowns.html"><b>比熊工坊拆解室 ↗</b><span>鼠标、牙刷和另外四件日用品，按下按钮以后谁先收到消息？</span></a>
    <a href="projects.html"><b>跟着做一个项目 ↗</b><span>十件作品，先试纸盒抽屉灯，再把它画成自己的小板。</span></a>
  </div>
  <a class="open-bench" href="clock.html">{icon('lab')}<div><strong>桌面时钟实作</strong>
    <span>对着两块板的实拍找引脚。断开 Wi-Fi，再拔掉电源，看看屏幕上哪一行变了。</span></div>{icon('arrow')}</a>
  <a class="open-bench" href="lab.html">{icon('lab')}<div><strong>3D 电路实验室</strong>
    <span>关掉电源，扇叶还在转，电容两端也还有电压。把时间放慢，看看接下来会发生什么。</span></div>{icon('arrow')}</a>
  <a class="open-bench open-cases" href="https://esp.2winter.com/" target="_blank" rel="noopener">{icon("list")}<div><strong>ESP32 串口观察台 ↗</strong>
    <span>回放点灯、测距和心跳日志。也可以进入固件练习，看看模拟烧录时断线会发生什么。</span></div>{icon("arrow")}</a>
  <a class="open-bench open-cases" href="practice.html">{icon("notes")}<div><strong>故障排查练习册</strong>
    <span>灯亮得好好的，万用表上怎么多了个负号？从这道题开始，试着用读数找出原因。</span></div>{icon("arrow")}</a>
  <div class="lab-index">{labs}</div>
</section>
<section class="home-section" id="reference">{section_head('附录速查','Reference')}
  <div class="references">{refs}</div>
</section>
<section class="home-section" id="updates">{section_head('更新日志','Changelog')}
  {changelog()}
</section>
<footer id="colophon">
  <details><summary>关于本书与版权</summary>
    <p>《{BOOK["title"]}》由 {html.escape(BOOK["authors"])} 共同创作。{BOOK['credit']}。{BOOK['edition']}，{BOOK["year"]}。这是比熊工坊第 001 号作品，封面主角是比熊犬。</p>
    <p>封面与编排致敬 O'Reilly 动物书系列。本书与 O'Reilly Media 无关联，亦未获其授权或背书。</p>
    <p>实物照片的作者和许可见各图下方。第 20 章三张社区照片采用 CC BY-NC-SA 4.0，仅限非商业使用。正文与原作插图采用 <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>。阅读器和示例代码采用 MIT 许可，见<a href="{REPOSITORY}/blob/main/LICENSE.md">分项许可说明</a>。标题字体为 Noto Serif SC 子集，采用 <a href="OFL.txt">SIL OFL 1.1</a>。</p>
    <p>互动实验使用简化模型。实际接线前请核对器件版本、额定值与供电方式，先阅读<a href="ch10.html">第 10 章</a>。</p>
  </details>
  <div class="book-links">{repository_link()}
    <a class="repo-link" href="{REPOSITORY}/releases/latest" target="_blank" rel="noopener">{icon('book')} 下载离线版</a>
  </div><span>Bichon Works · No. 001</span>
</footer>"""


def build_nav(parts, preface, appendix, current):
    def item(ch):
        m = ch["meta"]
        href = f'{ch["anchor"]}.html'
        act = ' aria-current="page"' if href == current else ''
        num = m.get('num', m.get('letter',''))
        return (f'<a href="{href}"{act}><small>{num.zfill(2) if num.isdigit() else num}</small>'
                f'<span>{render_inline(m["title"])}</span></a>')
    items = [f'<a href="preface.html" {"aria-current=page" if current=="preface.html" else ""}>前言</a>']
    items.append(f'<a class="nav-part" href="lab.html" {"aria-current=page" if current=="lab.html" else ""}>{icon("lab")} 3D 电路实验室</a>')
    items.append(f'<a class="nav-part" href="practice.html" {"aria-current=page" if current=="practice.html" else ""}>{icon("notes")} 故障排查练习册</a>')
    for slug, title in STUDIOS:
        current_mark = ' aria-current="page"' if current == slug + '.html' else ''
        items.append(f'<a class="nav-tool" href="{slug}.html"{current_mark}>{title}</a>')
    for part in parts:
        k = part["id"]
        items.append(f'<a class="nav-part" href="{part["anchor"]}.html"><small>{k}</small>{PART_NAMES.get(k,part["title"])}</a>')
        items.extend(item(ch) for ch in part["chapters"])
    items.append('<a href="index.html#reference" class="nav-part">附录与速查</a>')
    items.extend(item(ch) for ch in appendix)
    items.append('<a href="index.html#updates" class="nav-part">更新日志</a>')
    return f'''<div id="scrim" hidden></div><aside class="sidebar" id="sidebar">
      <div class="nav-top">章节目录<a href="index.html#toc" aria-label="返回总目录">{icon('grid')}</a></div>
      <nav class="side-nav" aria-label="章节目录">{"".join(items)}</nav>
    </aside>'''


def page_shell(info, current, content, nav, style, scripts, online=False):
    title, desc, trail, updated = info
    title += ' | ' + BOOK['imprint_cn']
    head = '<link rel="icon" href="data:,">'
    if online:
        head = site.metadata(BOOK, current+'.html', title, desc, trail, updated)
        content = site.breadcrumbs(trail) + content
    reader = current != 'index'
    fields = {
        "PAGE": current, "TITLE": html.escape(title), "HEAD": head,
        "DESC": html.escape(desc), "AUTHORS": html.escape(BOOK["authors"]),
        "ICONS": (TEMPLATE/"icons.svg").read_text(),
        "REPOSITORY": repository_link(compact=True),
        "TOGGLE": f'<button id="tocToggle" aria-label="章节目录" aria-expanded="false">{icon("list")}</button>' if reader else '',
        "BOOKMARK": f'<button id="tbBm" title="收藏本页" aria-label="收藏本页">{icon("star")}</button>' if reader else '',
        "NAV": nav if reader else '', "BODY": content, "STYLE": style, "SCRIPTS": scripts
    }
    rendered = re.sub(r'{{([\w-]+)}}', lambda m: icon(m[1][2:]) if m[1].startswith("i-") else fields[m[1]],
                  (TEMPLATE / "book.html").read_text())
    return site.web_links(rendered) if online else rendered


def enrich(ch, body, answers):
    num = int(ch["meta"].get("num", 0))
    if ch['anchor']=='appendix-c':
        return re.sub(r'<p><strong>练习 (\d+)-1</strong>', lambda m:
                      f'<p id="answer-{m[1]}"><a href="ch{m[1]}.html#exercise"><strong>练习 {m[1]}-1 ↗</strong></a>', body)
    for n, target, title, hint in EXTRA:
        if n == num:
            mark = f'<div id="{target}"></div>'
            if mark not in body:
                raise ValueError(f"Missing interactive example at {target}")
            body = body.replace(mark, f'<section id="{target}" class="extra-lab" aria-label="{title}"><b>{title}</b><p>{hint} 开启 JavaScript 后即可操作。</p></section>')
    if 21 <= num <= 26:
        slot = f'<div id="studio-{num}"></div>'
        if body.count(slot) != 1:
            raise ValueError(f"Missing studio in chapter {num}")
        body = body.replace(slot, f'<div id="studio-{num}" data-studio="{num}"></div>')
    if num in LABS:
        after, title, hint = LABS[num]
        pos = body.index(f'<h2 id="ch{num}-{after+1}">')
        if num == 9:
            pos = body.index('<h3 id="ch9-h1">')
        lab = f'''<section class="sim" id="lab" data-model="{num}">
        <div class="sim-head"><small>LAB {list(LABS).index(num)+2:02d}</small><h3>{title}</h3></div>
        <p>{hint}</p><div class="bench"></div></section>'''
        body = body[:pos] + lab + body[pos:]
    if num:
        body = body.replace(f'<p><strong>练习 {num}-1</strong>', f'<p id="exercise"><strong>练习 {num}-1</strong>')
        body = body.replace("（参考答案见附录 C。）","")
        body += (f'<details class="answer"><summary>查看解题过程</summary><p>{render_inline(answers[str(num)])}</p>'
                 f'<a href="appendix-c.html#answer-{num}">附录 C · 全部答案 →</a></details>')
    return body


def index_entries(ch, body):
    """Generate a self-contained offline search index, with a section-level target."""
    def plain(s):
        s = re.sub(r'<svg\b.*?</svg>', '', s, flags=re.S)
        return ' '.join(html.unescape(re.sub(r'<[^>]+>', ' ', s)).split())
    pieces = re.split(r'<h2 id="([^"]+)">(.*?)</h2>',body)
    url = ch['anchor']+'.html'
    rows = [[url, ch['meta']['title'], plain(ch["meta"].get("subtitle","")+' '+ch["meta"].get("lead","")+' '+pieces[0])]]
    for i in range(1,len(pieces),3):
        rows.append([url+'#'+pieces[i], plain(pieces[i+1]), plain(pieces[i+2])])
    return rows


def build_pager(prev, nxt) -> str:
    def card(p, side):
        if not p:
            return '<span class="pager-empty"></span>'
        kick = "← 上一页" if side == "prev" else "下一页 →"
        return (f'<a class="pager-link {side}" href="{p["file"]}">'
                f'<span class="pager-kick">{kick}</span><span class="pager-title">{p["label"]}</span></a>')
    return f'<nav class="pager" aria-label="翻页">{card(prev, "prev")}{card(nxt, "next")}</nav>' \
           f'<footer class="page-foot">{BOOK["imprint"]} · {BOOK["imprint_cn"]}　|　{BOOK["series"]} · {BOOK["series_no"]}　|　CC BY-SA 4.0</footer>'


# ---------------------------------------------------------------------------
# 构建
# ---------------------------------------------------------------------------

def build(web_dir=None):
    files = sorted(CONTENT.glob("*.md"))
    if not files:
        raise SystemExit("content/ 下没有 markdown 文件")

    chapters = []
    for f in files:
        raw = f.read_text(encoding="utf-8")
        meta, body = parse_meta(raw)
        kind = meta.get("kind", "chapter")
        if kind == "preface":
            anchor = "preface"
        elif kind == "appendix":
            anchor = meta.get("anchor") or f"appendix-{(meta.get('letter') or 'x').strip()}"
        else:
            anchor = meta.get("anchor") or f"ch{meta.get('num', len(chapters))}"
        chapters.append({"meta": meta, "body": body, "anchor": anchor, "file": f.name})

    chapters.extend(atlas.exhibits())
    from template import studio_chapters
    learning.TERMS.update(studio_chapters.TERMS)
    learning.CHECKS.update(studio_chapters.CHECKS)
    answer_page = next(c for c in chapters if c["anchor"] == "appendix-c")
    answer_page['body'] += '\n\n## 第 21–26 章\n\n' + '\n\n'.join(studio_chapters.ANSWERS.values())
    cases = practice.parse(next(c["body"] for c in chapters if c["anchor"] == "practice"))
    if [int(c["meta"]["num"]) for c in chapters if "num" in c["meta"]] != list(range(1, len(cases)+1)):
        raise ValueError("Each chapter needs one troubleshooting case")
    # 渲染正文
    rendered = {}
    search_rows = []
    answers = dict(re.findall(r'^\*\*练习 (\d+)-1\*\*\s*(.+)$', next(c["body"] for c in chapters if c["anchor"]=="appendix-c"), re.M))
    for ch in chapters:
        r = ChapterRenderer({"anchor": ch["anchor"]})
        html_body = (practice.render(cases, render_inline) if ch["anchor"] == "practice"
                     else r.render(ch["body"]))
        num = ch["meta"].get("num", "")
        if num:
            fig = [0]

            def fig_repl(m, _num=num, _fig=fig):
                _fig[0] += 1
                return f'<figcaption><span class="fig-num">图 {_num}-{_fig[0]}</span>{m.group(1)}</figcaption>'

            html_body = re.sub(r"<figcaption>(.*?)</figcaption>", fig_repl, html_body, flags=re.S)
            tab = [0]

            def tab_repl(m, _num=num, _tab=tab):
                _tab[0] += 1
                return f'<caption><span class="tab-num">表 {_num}-{_tab[0]}</span>{m.group(1)}</caption>'

            html_body = re.sub(r"<caption>(.*?)</caption>", tab_repl, html_body, flags=re.S)
        html_body = enrich(ch, html_body, answers)
        if num:
            html_body = photos.insert(num, features.accompany(int(num), html_body))
        html_body = atlas.insert(ch["anchor"], html_body)
        if ch["anchor"] == "practice":
            # Index each case without repeated controls, print headings or other cases.
            search_rows.extend(index_entries(ch, ""))
            for n, (title, scene, checks, answers, _) in enumerate(cases, 1):
                text = " ".join([scene, *(" ".join(c) for c in checks),
                                 *(" ".join(a[1:]) for a in answers)])
                search_rows.append([f"practice.html#case-{n}", f"{n:02d} {title}", text])
        elif ch["meta"].get("kind") == "exhibit":
            slug = ch["anchor"][7:]
            group, words = atlas.FIND[slug]
            search_rows.append([ch["anchor"]+'.html', ch["meta"]["title"],
                                atlas.plain(' '.join([group, words, ch["meta"]["subtitle"], *atlas.PARTS[slug][6:]]))])
        else:
            search_rows.extend(index_entries(ch, html_body))
        if num:
            html_body = learning.before_summary(int(num), html_body)
            title = html.escape(cases[int(num)-1][0])
            html_body += (f'<a class="case-link" href="practice.html#case-{num}">{icon("notes")}'
                          f'<span><small>动手排查 · 第 {num} 题</small>{title}</span>{icon("arrow")}</a>')
        if ch["anchor"] == "appendix-a":
            definitions, word_index = learning.dictionary(chapters)
            html_body += definitions
            search_rows[0:0] = word_index
        html_body = kits.insert(ch["anchor"], html_body)
        rendered[ch["anchor"]] = chapter_html(ch, html_body)

    # 按部分分组（保持首次出现顺序）
    parts_map = {}
    parts = []
    for ch in chapters:
        meta = ch["meta"]
        if meta.get("part"):
            if meta["part"] not in parts_map:
                p = {
                    "id": meta["part"],
                    "cn": meta.get("part_cn", meta["part"]),
                    "title": meta.get("part_title", ""),
                    "intro": meta.get("part_intro", ""),
                    "anchor": f"part-{meta['part'].lower().replace(' ', '')}",
                    "chapters": [],
                }
                parts_map[meta["part"]] = p
                parts.append(p)
            cur = parts_map[meta["part"]]
            if meta.get("part_title") and not cur["title"]:
                cur["title"] = meta["part_title"]
            if meta.get("part_intro") and not cur["intro"]:
                cur["intro"] = meta["part_intro"]
            cur["chapters"].append(ch)

    parts.sort(key=lambda p: list(PART_NAMES).index(p["id"]))
    preface = [c for c in chapters if c["meta"].get("kind") == "preface"]
    appendix = [c for c in chapters if c["meta"].get("kind") == "appendix"]

    css = (TEMPLATE / "book.css").read_text(encoding="utf-8")
    for stylesheet in ('features.css', 'duck.css', 'badge.css', 'badge_adc.css', 'studio.css', 'atlas.css', 'clock.css'):
        css += (TEMPLATE / stylesheet).read_text()
    photo_inline, photo_web = photos.assets(web_dir)
    atlas.add_assets(photo_inline, photo_web, web_dir)
    js = (TEMPLATE / "book.js").read_text(encoding="utf-8")

    js = js.replace("/*__BACKUP__*/", (TEMPLATE / "backup.js").read_text(encoding="utf-8"))

    font = (ROOT/'assets'/'noto-serif-sc-900.woff2').read_bytes()
    cover = (ROOT/'assets'/'bichon-cover.jpg').read_bytes()
    inline_font = 'data:font/woff2;base64,' + base64.b64encode(font).decode()
    inline_cover = 'data:image/jpeg;base64,' + base64.b64encode(cover).decode()
    inline_style = '<style>' + css.replace('FONT_URL', inline_font) + '</style>'
    js = js.replace("/*__SEARCH__*/[]", json.dumps(search_rows,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c'))
    lab_js = (TEMPLATE/"labs.js").read_text()

    models_js = (ROOT/"assets"/"models.min.js").read_text()

    # 页面清单（顺序即翻页顺序）
    pages = []  # (file, label, short)
    pages.append(("index.html", "封面", "封面 · 版权 · 目录"))

    def label_of(ch, short=False):
        m = ch["meta"]
        if m.get("kind") == "preface":
            return "前言"
        if m.get("kind") in ("lab", "practice", "studio", "exhibit"):
            return m["title"]
        if m.get("kind") == "appendix":
            return f'附录 {m.get("letter", "")}　{render_inline(m["title"])}'.strip()
        if short:
            return render_inline(m["title"])
        return f'第 {m["num"]} 章　{render_inline(m["title"])}'

    for ch in preface:
        pages.append((f'{ch["anchor"]}.html', label_of(ch), "preface"))
    for part in parts:
        pages.append((f'{part["anchor"]}.html', f'第{part["cn"]}部分　{render_inline(part["title"])}', "part"))
        for ch in part["chapters"]:
            pages.append((f'{ch["anchor"]}.html', label_of(ch), "chapter"))
    for ch in sorted(chapters, key=lambda c: c['meta'].get('kind')=='exhibit'):
        if ch["meta"].get("kind") in ("lab", "practice", "studio", "exhibit"):
            pages.append((ch["anchor"] + ".html", label_of(ch), ch["meta"]["kind"]))
    for ch in appendix:
        pages.append((f'{ch["anchor"]}.html', label_of(ch), "appendix"))

    toc_map = {fname: label for fname, label, _k in pages}
    js = js.replace("/*__TOC__*/{}", json.dumps(toc_map, ensure_ascii=False))

    info = site.page_info(BOOK, parts, chapters, len(EXPERIMENTS))
    scripts = {'reader.js': js, 'models.js': models_js, 'labs.js': lab_js}
    scripts['workshop.js'] = (ROOT / 'assets/workshop.min.js').read_text()
    scripts['duck.js'] = (ROOT / 'assets/duck.min.js').read_text()
    scripts['board.js'] = (TEMPLATE / 'board.js').read_text()
    scripts['clock.js'] = (TEMPLATE / 'clock.js').read_text()
    scripts['atlas.js'] = atlas.script()
    scripts['studio.js'] = (TEMPLATE / 'studio.js').read_text()
    scripts['lid.js'] = (TEMPLATE / 'lid.js').read_text()
    scripts['practice.js'] = (TEMPLATE / 'practice.js').read_text()
    practice_css = (TEMPLATE / 'practice.css').read_text()
    workshop_css = (TEMPLATE / 'workshop.css').read_text()
    scripts['experiments.js'] = (TEMPLATE / 'experiments.js').read_text().replace(
        '/*__TRACKER__*/[]', json.dumps(features.tracker_data(), separators=(',',':')))
    # The offline and hosted editors ship the exact same code that CI exercises.
    files = {'code.py': ROOT / 'projects/conference-badge/code.py', 'LICENSE.txt': ROOT / 'LICENSE'}
    payload = {name: path.read_text() for name, path in files.items()}
    scripts['badge.js'] = (TEMPLATE / 'badge.js').read_text().replace(
        '/*__BADGE_FILES__*/{}', json.dumps(payload, ensure_ascii=False).replace('<', r'\u003c'))
    scripts['badge.js'] = '\n'.join(((TEMPLATE / 'badge_export.js').read_text(),
                                   scripts['badge.js'], (TEMPLATE / 'badge_adc.js').read_text()))
    if web_dir:
        font_url = site.asset(web_dir, 'title.woff2', font)
        cover_url = site.asset(web_dir, 'bichon.jpg', cover)
        css_url = site.asset(web_dir, 'book.css', css.replace('FONT_URL', font_url))
        workshop_url = site.asset(web_dir, 'workshop.css', workshop_css)
        practice_url = site.asset(web_dir, 'practice.css', practice_css)
        web_style = (f'<link rel="preload" as="font" href="{font_url}" type="font/woff2" crossorigin>\n'
                     f'<link rel="stylesheet" href="{css_url}">')
        web_scripts = {name: f'<script defer src="{site.asset(web_dir, name, code)}"></script>'
                       for name, code in scripts.items()}

    outputs = {}
    for idx, (fname, label, kind) in enumerate(pages):
        prev = {"file": pages[idx - 1][0], "label": pages[idx - 1][1]} if idx > 0 else None
        nxt = {"file": pages[idx + 1][0], "label": pages[idx + 1][1]} if idx + 1 < len(pages) else None
        nav = build_nav(parts, preface, appendix, fname)
        pager = build_pager(prev, nxt)
        current = fname.removesuffix('.html')
        if fname == "index.html":
            body = build_cover(inline_cover) + build_toc(parts, appendix)
        elif kind == "part":
            part = next(p for p in parts if p["anchor"] == current)
            body = part_opener(part) + revision_panel(part) + pager
        else:
            ch = next(c for c in chapters if c["anchor"] == current)
            body = rendered[ch["anchor"]] + revision_panel(ch) + pager
        needed = ['reader.js']
        if current == 'ch25':
            needed.append('board.js')
        if current == 'clock':
            needed.append('clock.js')
        if 'data-atlas' in body:
            needed.append('atlas.js')
        if 'data-studio=' in body or current == 'index':
            needed.append('studio.js')
        if kind == 'preface':
            needed.append('lid.js')
        if kind == 'practice':
            needed.append('practice.js')
        if kind == 'lab':
            needed.append('workshop.js')
        if fname in ("ch1.html", "ch9.html", "ch15.html"):
            needed.append('models.js')
        if 'class="sim"' in body:
            needed.append('labs.js')
        if 'id="badge-lab"' in body:
            needed.append('badge.js')
        elif 'id="duck-lab"' in body:
            needed.append('duck.js')
        elif 'class="extra-lab"' in body:
            needed.append('experiments.js')
        # Keep each lab in its own script, just as on the website. Concatenating
        # adjacent IIFEs can make the second one call the result of the first.
        inline_js = "\n".join(f"<script>{scripts[name]}</script>" for name in needed)
        style = inline_style + ('<style>' + workshop_css + '</style>' if kind == 'lab' else '')
        if kind == 'practice':
            style += '<style>' + practice_css + '</style>'
        outputs[fname] = page_shell(info[fname], current, photos.resolve(body, photo_inline), nav, style, inline_js)
        if web_dir:
            if current == 'index':
                body = body.replace(inline_cover, cover_url)
            web_js = '\n'.join(web_scripts[name] for name in needed)
            style = web_style + (f'<link rel="stylesheet" href="{workshop_url}">' if kind == 'lab' else '')
            if kind == 'practice':
                style += f'<link rel="stylesheet" href="{practice_url}">'
            page = page_shell(info[fname], current, photos.resolve(body, photo_web), nav, style, web_js, online=True)
            (web_dir / fname).write_text(page, encoding='utf-8')

    if web_dir:
        site.write_support(web_dir, outputs, {f: data[3] for f, data in info.items()})
        (web_dir / "LICENSE.txt").write_bytes((ROOT / "LICENSE").read_bytes())
        (web_dir / "OFL.txt").write_bytes((ROOT / "assets" / "OFL.txt").read_bytes())

    if not DIST.exists():
        DIST.mkdir()
    (DIST/"OFL.txt").write_bytes((ROOT/"assets"/"OFL.txt").read_bytes())
    for fname, html_text in outputs.items():
        (DIST / fname).write_text(html_text, encoding="utf-8")

    stats = {
        "chapters": len([c for c in parts for _ in c["chapters"]]),
        "parts": len(parts),
        "pages": len(outputs),
        "figures": len(re.findall(r"<figcaption>", "".join(outputs.values()))),
        "tables": len(re.findall(r"<caption>", "".join(outputs.values()))),
        "kb": sum(len(v.encode("utf-8")) for v in outputs.values()) // 1024,
    }
    print(f"built: {DIST}  ({stats['pages']} pages)")
    print(f"  parts={stats['parts']} chapters={stats['chapters']} "
          f"figures={stats['figures']} tables={stats['tables']} total={stats['kb']} KB")
    return stats


if __name__ == "__main__":
    build()
