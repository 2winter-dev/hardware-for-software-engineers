"""Build, validate local navigation and package the reader with Arduino sketches."""
import json
import base64
import re
from xml.etree import ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import parse_qs, unquote, urlsplit
from zipfile import ZIP_DEFLATED, ZipFile

import build
from template import kits, learning, scenes, site


class Page(HTMLParser):
    """Read actual links and IDs, ignoring JavaScript, CSS and sample code."""

    def __init__(self, file, online=False):
        super().__init__()
        self.file = file
        self.online = online
        self.assets = []
        self.meta = {}
        self.h1_count = 0
        self.canonical = []
        self.ids = set()
        self.scenes = []
        self.studios = {}
        self.inline_scripts = 0
        self.pairs = self.applications = 0
        self.links = []
        self.feed(file.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        classes = attrs.get("class", "").split()
        if "fig-pair-fig" in classes:
            self.pairs += 1
            if not attrs.get("id", "").startswith("scene-"):
                raise ValueError(f"{self.file.name}: a comparison needs a scene anchor")
        if "pair-pane" in classes and "application" in classes:
            self.applications += 1
        if "scene-card" in classes:
            self.scenes.append(attrs["data-scene"])
        if tag == "script" and "src" not in attrs and "type" not in attrs:
            self.inline_scripts += 1
        if "data-studio" in attrs:
            self.studios[attrs["id"]] = attrs["data-studio"]
        if "id" in attrs:
            anchor = attrs["id"]
            if anchor in self.ids:
                raise ValueError(f"{self.file.name}: duplicate ID {anchor}")
            self.ids.add(anchor)
        if tag == "meta":
            self.meta[attrs.get("name", attrs.get("property"))] = attrs.get("content")
        if tag == "link":
            if attrs.get("rel") == "canonical":
                self.canonical.append(attrs["href"])
            elif attrs.get("rel") in {"stylesheet", "icon", "preload"}:
                self.assets.append(attrs["href"])
        if tag == "h1":
            self.h1_count += 1
        if tag == "a":
            self.links.append(attrs["href"])
        if tag in ("script", "img") and "src" in attrs and not attrs["src"].startswith("data:"):
            if not self.online:
                raise ValueError(f"{self.file.name}: resource not embedded")
            self.assets.append(attrs["src"])


def check_contributions(name, page):
    repo = build.REPOSITORY
    if repo not in page.links:
        raise ValueError(f"{name}: repository link missing")
    if name == 'index.html':
        return
    forms = {'errata': 0, 'correction': 0, 'addition': 0}
    edits = set()
    for href in page.links:
        if href.startswith(repo + '/issues/new?'):
            params = parse_qs(urlsplit(href).query, strict_parsing=True)
            label = params['labels'][0]
            if (label not in forms or params['template'] != [label + '.yml']
                    or params['page'] != [site.ORIGIN + site.path(name)] or not params['title'][0]):
                raise ValueError(f"{name}: malformed issue URL {href}")
            forms[label] += 1
        elif href.startswith(repo + '/edit/main/template/'):
            slug = Path(name).stem.removeprefix('museum-')
            source = build.TEMPLATE / unquote(href.rsplit('/', 1)[1])
            if not source.is_file() or source.name != build.atlas.SOURCES.get(slug):
                raise ValueError(f"{name}: wrong exhibit source {source}")
            edits.add(source)
        elif href.startswith(repo + '/edit/main/content/'):
            source = build.CONTENT / unquote(href.rsplit('/', 1)[1])
            meta, _ = build.parse_meta(source.read_text())
            if meta.get("anchor", "ch" + meta.get("num", "")) != Path(name).stem:
                raise ValueError(f"{name}: wrong source {source}")
            edits.add(source)
    if set(forms.values()) != {2} or (not name.startswith('part-') and len(edits) != 1):
        raise ValueError(f"{name}: check contribution menu and footer")


def check_pages(directory, stats, online=False):
    pages = {p.name: Page(p, online) for p in directory.glob("*.html") if p.name != "404.html"}
    routes = {site.path(f): f for f in pages}
    if len(pages) != stats["pages"]:
        raise ValueError("Unexpected page count")
    for chapter, tool, target in ((7, "scan", 13), (11, "terminal", 11), (13, "sample", 13),
                                  (13, "scan", 13), (15, "pointer", 13)):
        if f"https://esp.2winter.com/?tool={tool}#{target}" not in pages[f"ch{chapter}.html"].links:
            raise ValueError(f"ch{chapter}: missing ESP32 {tool} exercise")
    for chapter, anchor, _, _ in build.STUDIO_LABS:
        key = "cpu" if anchor == "tiny-cpu" else anchor.removeprefix("studio-")
        if pages[f"ch{chapter}.html"].studios.get(anchor) != key:
            raise ValueError(f"ch{chapter}: missing interactive {key}")
    for key in ("supply", "scope", "logic", "rework"):
        if pages["instruments.html"].studios.get(key) != key:
            raise ValueError(f"Missing instrument: {key}")
    for kit in kits.FILES:
        slug = kits.page_for(kit)
        payload = base64.b64encode(kits.archive(kit)).decode()
        if 'data:application/zip;base64,' + payload not in pages[slug + '.html'].links:
            raise ValueError(f'{slug}: missing or stale {kit} project ZIP')
    if pages["projects.html"].studios.get("drawer-lamp") != "drawer":
        raise ValueError("Missing drawer light")
    if not {"route-screen", "route-board", "route-parts"} <= pages["index.html"].ids:
        raise ValueError("Missing reading route")
    for name, fragment in (("index", ""), ("ch11", "#11-1"), ("ch13", "#13-3"), ("ch18", "#18-2")):
        if "https://esp.2winter.com/" + fragment not in pages[name + ".html"].links:
            raise ValueError(f"{name}: missing ESP32 observation desk link")
    for n, example in ((11, 2), (13, 3), (18, 2)):
        if f"https://esp.2winter.com/?review=1#{n}-{example}" not in pages[f"ch{n}.html"].links:
            raise ValueError(f"ch{n}: missing trace exercise")
        if f"https://esp.2winter.com/firmware#{n}" not in pages[f"ch{n}.html"].links:
            raise ValueError(f"ch{n}: missing firmware exercise")
    if "https://esp.2winter.com/firmware?fault=corrupt#18" not in pages["ch18.html"].links:
        raise ValueError("ch18: missing flash comparison exercise")

    for chapter, query in ((11, ""), (13, "?budget=288"), (18, "")):
        url = f"https://esp.2winter.com/inspect{query}#{chapter}"
        if url not in pages[f"ch{chapter}.html"].links:
            raise ValueError(f"ch{chapter}: missing image inspection exercise")

    if "https://esp.2winter.com/inspect?run=1#18" not in pages["ch18.html"].links:
        raise ValueError("Missing runtime comparison exercise")

    if "https://esp.2winter.com/inspect?match=1#18" not in pages["ch18.html"].links:
        raise ValueError("Missing backup comparison exercise")

    cases = pages["practice.html"]
    for n in range(1, stats["chapters"] + 1):
        link = ("/practice" if online else "practice.html") + f"#case-{n}"
        if f"case-{n}" not in cases.ids or link not in pages[f"ch{n}.html"].links:
            raise ValueError(f"Chapter {n} needs its own practice link")
    lab = pages["lab.html"]
    target = site.path("lab.html") if online else "lab.html"
    if not {"dc-lab", "lab-2", "lab-4", "lab-5", "lab-6", "lab-7"} <= lab.ids or target not in pages["index.html"].links:
        raise ValueError("Missing circuit workshop or navigation")
    if target + "?demo=guide" not in pages["index.html"].links:
        raise ValueError("Missing guided wiring exercise")
    for name, script, anchors in [
        ("ch25.html", "board", {"board-test", "bw-out", "bw-steps"}),
        ("clock.html", "clock", {"clock-lab", "clock-pins", "cw-quiz", "cw-panel", "get-clock"}),
        ("preface.html", "lid", {"lid-demo", "lid-handle", "lid-pin", "lid-position", "lid-state"}),
        ("practice.html", "practice", {"case-list", "case-review"}),
        ("lab.html", "workshop", {"dc-lab"}),
        ("ch20.html", "duck", {"duck-lab", "duck-log", *(f"ch20-{n}" for n in range(2, 13))}),
    ]:
        page = pages[name]
        source = build.TEMPLATE / f"{script}.js" if script in ("lid", "practice", "clock", "board") else build.ROOT / f"assets/{script}.min.js"
        bundle = source.read_bytes()
        if not anchors <= page.ids:
            raise ValueError(f"{name}: missing {script} controls or section anchors")
        if online:
            matches = [url for url in page.assets if url.startswith(f"/assets/{script}.") and url.endswith(".js")]
            if len(matches) != 1 or (directory / matches[0][1:]).read_bytes() != bundle:
                raise ValueError(f"{name}: missing or mismatched online {script} script")
        elif bundle not in page.file.read_bytes():
            raise ValueError(f"{name}: missing offline {script} script")
    scene_keys = [key for page in pages.values() for key in page.scenes]
    if sorted(scene_keys) != sorted(scenes.SCENES):
        raise ValueError("Each application photo must appear exactly once")
    for name, page in pages.items():
        if page.pairs != page.applications:
            raise ValueError(f"{name}: missing application photo in comparison")
        if not online and (page.studios or "pin-servo" in page.ids or "pin-tof" in page.ids):
            # A second, independent section at #lab must retain its own script.
            minimum = 3 if "lab" in page.ids else 2
            if page.inline_scripts < minimum:
                raise ValueError(f"{name}: labs must load as separate scripts offline")
        check_contributions(name, page)
        for href in page.links:
            link = urlsplit(href)
            if link.scheme or href in ("OFL.txt", "LICENSE.txt"):
                continue
            dest = routes.get(link.path) if online else link.path
            target = pages.get(dest if link.path else name)
            if not target or (link.fragment and link.fragment not in target.ids):
                raise ValueError(f"{name}: missing {href}")
        if re.fullmatch(r"ch\d+\.html", name):
            num = int(name[2:-5])
            if "exercise" not in page.ids or f"answer-{num}" not in pages["appendix-c.html"].ids:
                raise ValueError(f"{name}: missing exercise or solution")
            terms = {f"term-{num}-{i+1}" for i in range(len(learning.TERMS[num]))}
            if not {"quick-check","check-question"} <= page.ids or not terms or not terms <= page.ids & pages["appendix-a.html"].ids:
                raise ValueError(f"{name}: missing question or vocabulary")
            if (num in build.LABS) != ("lab" in page.ids):
                raise ValueError(f"{name}: lab index out of sync")
    return pages


def sketches():
    result = {}
    pattern = r'^```cpp title="([a-zA-Z0-9_]+)\.ino"\n(.*?)^```'
    for file in sorted(build.CONTENT.glob("*.md")):
        for name, source in re.findall(pattern, file.read_text(encoding="utf-8"), re.M | re.S):
            if name in result or "void setup(" not in source or "void loop(" not in source:
                raise ValueError(f"{file.name}: check {name}.ino")
            result[name] = (int(file.name[:2]), source)
    return result


def check_website(directory, stats):
    pages = check_pages(directory, stats, online=True)
    urls = {site.ORIGIN + site.path(f) for f in pages}
    loc = ET.parse(directory / "sitemap.xml").findall(".//{%s}loc" % site.SITEMAPS)
    if len(loc) != len(pages) or {e.text for e in loc} != urls:
        raise ValueError("Sitemap does not match published URLs")
    if "Sitemap: " + site.ORIGIN + "/sitemap.xml" not in (directory / "robots.txt").read_text():
        raise ValueError("Missing sitemap directive")
    titles, descriptions = set(), set()
    for f, page in pages.items():
        text = page.file.read_text()
        title = re.findall(r"<title>(.*?)</title>", text)
        desc = page.meta["description"]
        url = site.ORIGIN + site.path(f)
        if len(title) != 1 or not title[0] or not desc or title[0] in titles or desc in descriptions:
            raise ValueError(f"{f}: title/description missing or duplicated")
        titles.add(title[0])
        descriptions.add(desc)
        if page.h1_count != 1 or page.canonical != [url] or 'noindex' in page.meta["robots"]:
            raise ValueError(f"{f}: check heading, canonical and robots")
        if page.meta["og:url"] != url or page.meta["og:description"] != desc or page.meta["og:image"] != site.IMAGE:
            raise ValueError(f"{f}: social metadata does not match")
        graph = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', text)[1])["@graph"]
        data = next(n for n in graph if n["@type"] == "WebPage")
        if data["url"] != url or data["description"] != desc:
            raise ValueError(f"{f}: structured data does not match")
        if f != 'index.html':
            crumbs = [c["item"] for c in data["breadcrumb"]["itemListElement"]]
            if crumbs[0] != site.ORIGIN + '/' or crumbs[-1] != url or set(crumbs) - urls:
                raise ValueError(f"{f}: invalid breadcrumb")
        for src in page.assets + [urlsplit(site.IMAGE).path]:
            if not src.startswith('/') or not (directory / src[1:]).is_file():
                raise ValueError(f"{f}: missing resource {src}")
    print(f"verified {len(urls)} canonical URLs, metadata, links and assets · {site.OUTPUT}")


def release():
    for label in ['errata', 'correction', 'addition']:
        form = (build.ROOT / '.github' / 'ISSUE_TEMPLATE' / (label + '.yml')).read_text()
        if f'labels: ["{label}"]' not in form or 'id: page' not in form:
            raise ValueError(f"{label}: form must support page URLs and matching label")
    with TemporaryDirectory(dir=build.ROOT) as tmp:
        web = Path(tmp) / "site"
        web.mkdir()
        stats = build.build(web)
        pages = check_pages(build.DIST, stats)
        check_website(web, stats)
        if site.OUTPUT.exists():
            site.OUTPUT.rename(Path(tmp) / "previous")
        web.rename(site.OUTPUT)
    examples = sketches()
    edition = build.BOOK["edition"].split()[-1]
    folder = "Hardware-for-Software-Engineers-" + edition
    out = build.ROOT.parent / "output"
    out.mkdir(exist_ok=True)
    filename = out / f"硬件入门小册子-{edition}.zip"
    note = f"""{build.BOOK['title']} · {edition}
{build.BOOK['authors']} 共同创作 · 比熊工坊

解压整个目录，用浏览器打开 index.html。正文、全书搜索和互动实验可以离线使用。
打开 practice.html 可以做 26 道排障题。练习进度存在当前浏览器中。\n打开 lab.html 可以自由接线。离开前先导出接线。可单步观察温升、充放电、扇叶碰撞和电机起动。参数为教学假设，故障实验只在网页里做。
从各章的「勘误与补充」可在 GitHub 参与修订，需要联网。
作者与贡献指南见 {build.REPOSITORY} 。
首次阅读可以从前言开始。按 / 搜索全书，按 Esc 关闭面板。模型无法显示时使用平面图。
把这个目录完整保留在同一位置。浏览器按来源保存笔记，在笔记面板导出 JSON，换到新浏览器后点「导入 JSON」，核对新增条数再合并。排障练习进度只在本机保存。第 20 章的工位记录单独导出为 TXT。

随书 Arduino 草图
先读第 9–11 章，核对板型、供电、限流和接线。换线前先断电并确认无残压。
每份草图独立打开，使用经典 ESP32 DevKitC V4（WROOM-32 系列），Arduino-ESP32 3.x。
第 13、15 章需要 Pololu 的 VL53L0X 1.3.1。板卡包、库与 IDE 需另行安装。
草图经过模拟接口测试，未在 ESP32 开发板上验证。上传前确认允许覆盖现有程序。
"""
    for name, (num, _) in examples.items():
        note += f"第 {num} 章    examples/{name}/{name}.ino\n"
    note += "串口回显    examples/SerialEcho/SerialEcho.ino（联网观察台，先阅读串口收发练习）\n"
    note += "\n第 17–20 章配套项目在 projects/ 下的 pet-tracker、agent-lab、conference-badge 和 microduck。运行方法见各自的 README.md。\n"
    note += "第 19 章可离线制作中文会牌。实机用标准版 PyBadge 和 CircuitPython，首次安装固件需另行下载。未在开发板上验证。\n"
    note += "第 15 章有意留错一行的日志和检查程序在 examples/pointer-check/。第 20 章可离线练关节编号和断线排查。未在机器人上验证，不含社区系统镜像。三张社区照片按 CC BY-NC-SA 4.0 许可，仅限非商业使用。\n"
    note += "从 projects.html 选一件作品。打开 clock.html 做桌面时钟和实拍认线练习。第 21～26 章的配套材料在 projects/studio/。打开 museum.html 可以对照实拍选元件、比较两件展品或做五道识图题。仪器练习在 instruments.html，实物拆解在 teardowns.html。ESP 观察台和外部参考资料需要联网。\n"
    note += "实拍照片各自的作者与许可见图注、photo-credits.json 和 atlas-credits.json。\n"
    note += "\n正文和原作插图按 CC BY-SA 4.0 共享。示例代码许可见 examples/LICENSE.txt。\n"
    note += "阅读器及构建工具的 MIT 许可见 LICENSE.txt。字体许可见 OFL.txt。Three.js 的 MIT 许可内嵌在含三维模型的章节。\n"
    with TemporaryDirectory(dir=out) as tmp:
        archive = Path(tmp) / filename.name
        with ZipFile(archive, "w", compression=ZIP_DEFLATED, compresslevel=9) as z:
            for file in [*sorted(pages), "OFL.txt"]:
                z.write(build.DIST / file, f"{folder}/{file}")
            z.writestr(f"{folder}/README.txt", note)
            z.write(build.ROOT / "assets/atlas/credits.json", f"{folder}/atlas-credits.json")
            z.write(build.ROOT / "esp/public/SerialEcho.ino", f"{folder}/examples/SerialEcho/SerialEcho.ino")
            z.write(build.ROOT / "assets/photos/credits.json", f"{folder}/photo-credits.json")
            for project, files in {
                "microduck": ("README.md", "check.py", "test_duck.py", "joints.json"),
                "pet-tracker": ("README.md", "tracker.py", "remote_demo.py", "route.jsonl",
                                "PetReplay/PetReplay.ino", "test_tracker.py", "test_remote_demo.py"),
                "agent-lab": ("README.md", "bench.py", "Heartbeat/Heartbeat.ino", "BuildProbe/BuildProbe.ino", "test_bench.py", "recheck.py", "test_recheck.py", "station.py", "test_station.py"),
                "conference-badge": ("README.md", "code.py", "check_badge.py", "test_badge.py",
                                     "name.bmp", "project.bmp"),
            }.items():
                for name in files:
                    file = Path("projects") / project / name
                    z.write(build.ROOT / file, f"{folder}/{file}")
            for file in kits.project_files():
                z.write(file, f"{folder}/{file.relative_to(build.ROOT)}")
            pointer = (build.ROOT / "content/15-system.md").read_text(encoding="utf-8")
            samples = re.findall(r'^```(?:text|python) title="(trial\.txt|check_pointer\.py)"\n(.*?)^```', pointer, re.M | re.S)
            if len(samples) != 2 or len(dict(samples)) != 2:
                raise ValueError("Missing pointer log or checker")
            for name, code in samples:
                z.writestr(f"{folder}/examples/pointer-check/{name}", code)
            z.write(build.ROOT / "LICENSE", f"{folder}/LICENSE.txt")
            z.write(build.ROOT / "assets" / "examples-MIT.txt", f"{folder}/examples/LICENSE.txt")
            for name, (_, code) in examples.items():
                z.writestr(f"{folder}/examples/{name}/{name}.ino", code)
        with ZipFile(archive) as z:
            if z.testzip() is not None:
                raise ValueError("Archive failed verification")
        archive.replace(filename)
    print(f"verified {len(pages)} pages, {len(examples)} sketches · {filename}")


if __name__ == "__main__":
    release()
