"""Self-contained classroom downloads and annotated photos of the clock modules."""
from base64 import b64encode
from html import escape
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_STORED

from . import photos
from projects.studio.Drawer import check_board as pcb

ROOT = Path(__file__).resolve().parents[1]
STUDIO = ROOT / 'projects/studio'
# Explicit names only. Never include RoomSecrets.h or an Arduino build directory.
FILES = {
    'Lamp': ('Lamp.ino', 'Input.h'),
    'Weather': ('Weather.ino', 'Reading.h', 'Network.example.txt', '.gitignore'),
    'Panel': ('Panel.ino', 'Input.h', 'Menu.h'),
    'Drawer': ('Drawer.kicad_pcb', 'check_board.py'),
    'Sleeper': ('Sleeper.ino',),
    'Clock': ('Clock.ino', 'ClockState.h', 'Reading.h', 'Network.example.txt', '.gitignore'),
}
LESSON = {
    'ch22': ('Lamp', 3), 'ch23': ('Weather', 3), 'ch24': ('Panel', 3),
    'ch25': ('Drawer', 4), 'ch26': ('Sleeper', 3),
}


EXTRA = ('README.md', 'budget.py', 'test_studio.py', 'test_desktop.cpp',
         'Clock/check_clock.py', 'Clock/tests/state.cpp')


def project_files():
    for kit, names in FILES.items():
        for name in names:
            yield STUDIO / kit / name
    for name in EXTRA:
        yield STUDIO / name


def page_for(kit):
    return next((name for name, (key, _) in LESSON.items() if key == kit), 'clock')


def directions(kit):
    start = f'比熊工坊 · {kit}\nhttps://bichonworks.2winter.com/{page_for(kit)}#get-{kit.lower()}\n\n'
    if kit == 'Drawer':
        return start + '用 KiCad 的 PCB 编辑器单独打开 Drawer/Drawer.kicad_pcb。该文件供认线，未配套原理图和工厂规则，请勿直接下单。可在 Drawer 目录运行 python3 check_board.py 核对四条路径。\n'
    start += (f'完整解压后，用 Arduino IDE 打开 {kit}/{kit}.ino。头文件保留在原处。\n'
              '经典 ESP32-DevKitC V4，ESP32 Dev Module，Arduino-ESP32 3.3.5，串口 115200。\n')
    if kit in ('Weather', 'Clock'):
        start += '先在草图目录复制 Network.example.txt 为 RoomSecrets.h，只在副本填自己的测试网络。请勿分享含凭据的源文件或固件。\n'
    if kit in ('Panel', 'Clock'):
        start += '安装 Adafruit SSD1306 2.5.13、Adafruit GFX Library 1.11.11、Adafruit BusIO 1.17.0。\n'
    return start + '先按课文断电接线，核对板型与端口。只在允许覆盖程序的个人实验板上上传。未在实物上验证。\n'


def archive(kit):
    output = BytesIO()
    with ZipFile(output, 'w') as z:
        for filename in FILES[kit]:
            path = STUDIO / kit / filename
            if path.is_symlink() or path.resolve().parent != (STUDIO / kit).resolve():
                raise ValueError(f'Invalid source: {path}')
            z.writestr(ZipInfo(kit + '/' + filename), path.read_bytes(), compress_type=ZIP_STORED)
        z.writestr(ZipInfo('LICENSE.txt'), (ROOT / 'LICENSE').read_bytes())
        z.writestr(ZipInfo('README.txt'), directions(kit))
    return output.getvalue()


def download(kit):
    data = b64encode(archive(kit)).decode('ascii')
    names = '、'.join(f for f in FILES[kit] if not f.startswith('.'))
    return f'''<div class="cw-kit" id="get-{kit.lower()}">
      <a download="{kit}.zip" href="data:application/zip;base64,{data}">下载 {kit}.zip　↓</a>
      <span>{names}</span></div>'''


def wiring():
    signals = {
        'VIN': ('3V3', '从开发板的 3V3 分两支，分别到两块板的 VIN。本例的屏幕另有一个标着 3.3V 的孔，留空。'),
        'GND': ('GND', '两块板都接开发板的 GND。这里是两路信号共同的参考点。'),
        'SDA': ('GPIO21', '这是数据线。屏幕最左边的孔和传感器从左数第四个孔，都接到 GPIO21。'),
        'SCL': ('GPIO22', '时钟线告诉器件什么时候读数据。屏幕左起第二个孔，传感器左起第三个孔，都接 GPIO22。'),
        'RST': ('GPIO19', '只复位屏幕。OLED 左起第三脚接 GPIO19。传感器也有 RST，本例用其板载上拉，留空。'),
        '3.3V': ('留空', '本例已从屏幕 VIN 供电。3.3V 这个孔留空，两个孔之间也不要接跳线。'),
        'ADR': ('留空', '传感器使用默认地址 0x44。ADR 是地址选择脚，本例不把它接到 VIN。'),
        'RST2': ('留空', '这是传感器的复位脚，和屏幕的复位脚分开。板上已有上拉，本例不用接线。'),
        'ALR': ('留空', '这是传感器的告警信号。本例定时读取温湿度，不从这只脚接收通知。'),
    }
    def button(label, key, pos=None):
        attrs = (f'class="cw-dot" style="left:{pos:.2f}%" title="{label}" aria-label="{label}"'
                 if pos is not None else f'data-hint="{escape(signals[key][1])}"')
        return f'<button data-signal="{key}" {attrs}>{"" if pos is not None else label}</button>'
    def figure(key, title, xs, keys):
        dots = ''.join(button(title + ' ' + sig.rstrip('2'), sig, x)
                       for sig, x in zip(keys.split(), xs))
        c = photos.CREDITS[key]
        return f'''<div><b>{title}</b>
        <div class="cw-board cw-{key}"><img src="@photo/{key}" alt="{title}，放大焊孔一侧" loading="lazy">
        {dots}</div><small>实拍局部　{photos.citation(c)}</small></div>'''
    # The two viewports scale each source around its header. Keep coordinates in CSS in sync.
    oled = figure('oled', 'OLED · 0x3C', [17,30.6,44.2,57.8,71.4,85], 'SDA SCL RST GND 3.3V VIN')
    sensor = figure('sht31', 'SHT31-D · 0x44', [10,23.3,36.6,50,63.3,76.6,90], 'VIN GND SCL SDA ADR RST2 ALR')
    keys = ''.join(button((sig.rstrip('2') if sig not in ('RST','RST2') else
                           ('屏幕 RST' if sig == 'RST' else '传感器 RST')) + ' → ' + pair[0], sig)
                   for sig, pair in signals.items())
    return f'''<section class="cw" id="clock-pins" aria-label="时钟模块实拍认线">
      <div class="cw-line"><b>点一个焊孔，找出它的去向</b><button id="cw-quiz" aria-pressed="false">试着自己接</button></div>
      <div id="cw-ask" hidden aria-live="polite"></div>
      <div class="cw-photos">{oled}{sensor}</div>
      <div class="cw-buttons cw-keys">{keys}</div>
      <div class="cw-summary" id="cw-explain" aria-live="polite"></div>
      <button id="cw-next" hidden>下一根线 →</button></section>'''


def insert(slug, body):
    if slug == 'ch25':
        body = body.replace('<div id="board-test"></div>', probe_board())
    if slug == 'clock':
        lab = (ROOT / 'template/clock.html').read_text()
        return (body.replace('<div id="clock-lab"></div>', lab)
                    .replace('<div id="clock-pins"></div>', wiring())
                    .replace('<div id="clock-download"></div>', download('Clock')))
    if slug in LESSON:
        kit, section = LESSON[slug]
        start = body.index(f'<h2 id="{slug}-{section}">')
        end = body.index('</h2>', start) + 5
        return body[:end] + download(kit) + body[end:]
    return body


def probe_board():
    """Project the four validated nets from the same board file as the download."""
    source = pcb.BOARD.read_text()
    pads = pcb.check(source)
    def xy(point):
        return tuple(round((float(c) - origin) * 15, 2) for c, origin in zip(point, (100, 80)))
    tracks = []
    holes = []
    for segment in pcb.children(pcb.groups(source), "segment"):
        x, y = xy(pcb.point(segment, 'start'))
        a, b = xy(pcb.point(segment, 'end'))
        net = pcb.single(segment, 'net')[0]
        tracks.append(f'<path data-track="{net}" d="M{x} {y}L{a} {b}"/>')
    for net, pair in pads.items():
        for label, pos in pair.items():
            x, y = xy(pos)
            holes.append(f'<button class="bw-pad" data-net="{net}" data-pad="{label}" '
                         f'style="--x:{x/6:.3f}%;top:{y/3:.3f}%" aria-pressed="false"><span>{label}</span></button>')
    def link(a, b, n, m):
        return ' '.join(str(v) for pt in (pads[n][a], pads[m][b]) for v in xy(pt))
    gap = link('R1.2', 'D1.2', 3, 3)
    bridge = link('J2.1', 'J2.2', 1, 2)
    return f'''<section id="board-test" class="cw" aria-label="裸板通断检查" data-case="A">
    <div class="cw-line"><b>通断档　·　裸板已断电</b><div class="cw-buttons">
    {''.join(f'<button data-sample="{case}" aria-pressed="{str(case=="A").lower()}">{case} 板</button>' for case in 'ABC')}</div></div>
    <div class="bw-face"><svg viewBox="0 0 600 300" aria-hidden="true">
      <g stroke="#d9b172" stroke-width="7.5" stroke-linecap="round">
        {''.join(tracks)}<path class="bw-bridge" d="M{bridge}"/>
        <path class="bw-gap" d="M{gap}" pathLength="100" stroke-dasharray="40 20 40"/>
      </g></svg>{''.join(holes)}<span>Drawer　·　40 × 20 mm</span></div>
    <div id="bw-keypad" aria-label="按编号选焊盘"></div>
    <div class="cw-line"><button id="bw-flip">翻到焊接面</button><button id="bw-clear">移开表笔</button></div>
    <div class="cw-summary" id="bw-out" role="status"></div>
    <details open><summary>六次检查　<span id="bw-count"></span></summary><div id="bw-steps"></div></details>
    </section>'''
