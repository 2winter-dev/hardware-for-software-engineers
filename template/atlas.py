"""Offline and online component exhibits, photo studies and wiring panels."""
import base64
import json
from html import escape
from pathlib import Path

from . import photos, site

ROOT = Path(__file__).resolve().parents[1] / 'assets' / 'atlas'
CREDITS = json.loads((ROOT/'credits.json').read_text())


def add_assets(inline, online, web_dir):
    for key in CREDITS:
        name = key + '.jpg'
        data = (ROOT/name).read_bytes()
        inline['atlas'+key] = 'data:image/jpeg;base64,' + base64.b64encode(data).decode()
        if web_dir:
            online['atlas'+key] = site.asset(web_dir, 'atlas-'+name, data)


def photo(key, title, note='', thumb=False):
    local = key.startswith('atlas')
    c = CREDITS[key[5:]] if local else photos.CREDITS[key]
    img = (f'<img src="@photo/{key}" width="{c["width"]}" height="{c["height"]}" '
           f'loading="lazy" decoding="async" alt="{title}">')
    by = photos.citation(c) if c.get('url') else f'<a href="{escape(c["source"])}" target="_blank" rel="noopener">{escape(c["artist"])}</a> · 公有领域'
    if thumb:
        return img, by
    return (f'<figure class="photo"><button type="button" aria-label="放大照片 · {title}">{img}<span>放大 ↗</span></button>'
            f'<figcaption><strong>{title}</strong>{note}<small>{by}</small></figcaption></figure>')


# title, prompt, photo, bench tool, section, schematic path, interior, compare, check, fault, task
PARTS = {
    'resistor': (
        '色环电阻', '哪一头是第一环？', 'resistor', 'resistor', '4#ch4-2', 'M3 20H24V11H65V29H24V20M65 20H88',
        '常见金属膜电阻的陶瓷芯外面有一层导电薄膜。薄膜上切出螺旋槽，电流经过的路变长了。两只引脚可以对调。',
        '转台上是红、红、棕、金。前两环写 22，棕环乘 10，金环表示允许相差 5%。换成橙、橙、棕、金就是 330 Ω。同阻值的两只还要比较额定功率。',
        '把电阻从断电的板子上取下来，用电阻档量两端。220 Ω、±5% 对应 209～231 Ω。若仍并着别的支路，测出来常会偏小。',
        '看到裂纹或焦痕就停用。量出开路，先把表笔短接，确认表笔和插孔没问题，再查电阻。',
        '把电阻放在两个不同的节点之间，试试先用 330 Ω，再用 1 kΩ。串联的小灯哪次更亮？'),
    'led': (
        '发光二极管', '剪掉了长脚，怎样分正负？', 'led', 'led', '4#ch4-3',
        'M3 23H33V12L53 23L33 34V23M53 12V34M53 23H88M46 9L56 1M50 1H56V7M58 13L68 5M62 5H68V11',
        '透明封装里有一小片半导体发光芯片和连接引线。正向通过合适的电流，它就会发光。符号里向外的两支箭头表示光，竖线那边是阴极。',
        '直插灯没剪脚时，长脚通常是阳极。外壳平边常靠阴极。不同颜色、型号的正向压降不同，换灯后要重新计算限流电阻。',
        '取下 LED，用万用表的二极管档分别量两个方向。按表的说明确认测试极性。正向常有读数，可能微亮。表的测试电压不够时，完好的灯也可能不亮。',
        '两向都接近零，先排除引脚碰到一起，再怀疑短路。通电不亮还要查极性和限流电阻，别直接跨接电源。',
        '先放阳极，再放阴极。串联限流电阻，调换两脚看看。实物不要照做反向耐压实验。'),
    'diode': (
        '硅二极管', '管身的一道环是什么？', 'diode', 'diode', '4#ch4-3',
        'M3 20H33V9L53 20L33 31V20M53 9V31M53 20H88',
        '普通整流或开关二极管的核心是一个 PN 结。正向导通，反向在规定范围内只有很小的漏电。带色环的一头通常是阴极，对应符号里那条竖线。',
        '外形和色环不足以确定型号。用来整流先看电流和反向耐压，做高速开关还要查恢复时间。稳压管的用法又不同。',
        '断电、放电后把元件单独取下，二极管档量正反两个方向。许多硅管正向会显示零点几伏，换向显示超量程。',
        '两向都接近零可能短路。两向都超量程也要查接触和表档。二极管档测不出它能承受多少反向电压。',
        '在灯的回路里串入一只硅二极管。保留限流电阻，比较两个方向的电流。'),
    'capacitor': (
        '瓷片电容', '为什么有两只脚却没有正负号？', 'ceramic', 'capacitor', '2#ch2-4',
        'M3 20H39M39 5V35M51 5V35M51 20H88',
        '两片导体之间隔着绝缘的陶瓷。两端加电压时，正负电荷分别聚集在两侧。图上的两根平行线就画出了这层隔开的关系。',
        '普通瓷片无极性。标 472 通常是 47 × 100 pF，合 4.7 nF。容量相同，耐压和介质也可能不同。电解电容要另查极性。',
        '只在低压练习里操作，断电并按说明放电，确认没有残压后再拆下，用电容档测量。小容量测量先看表笔本身的寄生电容。',
        '外壳有裂纹就换一只。电容档读数正常也不能排除漏电或带载故障。不要靠直接短接来放电。',
        '给电容串上一只电阻，比较充电曲线。为了看清变化，可在模型里增大容量。'),
    'switch': (
        '轻触按键', '四只脚中哪两只按下才通？', 'switch', 'switch', '4#ch4-5',
        'M3 23H27M33 21L58 8M63 23H88M27 23a3 3 0 1 1 6 0a3 3 0 1 1 -6 0M57 23a3 3 0 1 1 6 0a3 3 0 1 1 -6 0',
        '按帽下有弹性金属片。按下时金属片与触点接触，松手后弹回。很多四脚常开按键内部先把四只脚连成两组。',
        '常开、常闭说的是松手时的状态。自锁按键按一次保持，再按才恢复。只有外形相近，还不能确定内部接法。',
        '取一只未接电路的按键，给四脚编个号。用通断档找出松手时已经相通的两组，再跨组测一次。按下才通的那一对才是要找的。',
        '按没按都通，先查是不是选到了同一组。只按了一次却记了好几次，还可能是触点回跳，需要消抖。',
        '把开关串在灯的回路里。实验室的开关保持上一次状态，手动切换一次就能模拟按下或松手。'),
    'wire': (
        '跳线', '绝缘皮里面只有一根线吗？', 'jump', 'wire', '9#ch9-1', 'M4 20H86M12 16V24M78 16V24',
        '绝缘皮里可以是一根硬线，也可以是多股细铜丝。带接头的跳线还要靠两端压接的金属端子传电。这里画的是一根公对公跳线。',
        '露出插针的一端叫公头，有插孔的一端叫母头。面包板之间常用公对公。两块板都装好了公排针，就要用母对母线。',
        '把线的两端都拔下来，通断档分别接到两个金属头上。轻动靠近接头的位置，看读数能不能保持稳定。',
        '胶壳还在，金属端子却可能已退进去了。开路或时通时断就换线。颜色是记号，线里并没有规定电流方向。',
        '连两个原本不同的节点，再量通断。若只接在同一片金属夹上的两个孔，电路不会发生变化。'),
    'motor': (
        '有刷直流电机', '转子、电刷和磁铁各在哪里？', 'atlasmotor3', 'motor', '8#ch8-6',
        'M3 20H29M61 20H88M29 20a16 16 0 1 0 32 0a16 16 0 1 0 -32 0M37 27V13L45 23L53 13V27',
        '照片左下是绕线的转子，右下能看到端盖里的电刷。电刷接触换向器，转子转过一段，线圈里的电流就换个方向。',
        '这里讲两根引线、没有内置驱动器的永磁有刷电机。步进电机要依次驱动线圈，带控制板的舵机还需要控制信号。',
        '先查额定电压和堵转电流。断电、拆下接线后，可测两端绕组电阻。表笔和电刷也有电阻，不能只凭这一次读数选驱动器。',
        '启动困难可能是负载卡住、电源限流，也可能是电刷接触不良。先断电检查，不要捏住转轴试电流。',
        '给转动部件留出空间，先在模型里看启动瞬间电流。换向前先停转。'),
    'meter': (
        '数字万用表', '红表笔插在哪里？', 'meter', 'voltmeter', '9#ch9-2',
        'M3 20H29M61 20H88M29 20a16 16 0 1 0 32 0a16 16 0 1 0 -32 0M38 12L45 28L52 12',
        '测电压时，表内的高阻输入接在两个测点之间。切到电流档，电流要流过表里的分流器。图里画的是电压表。',
        '看清插孔旁写的是 V、Ω 还是 A。黑笔插 COM。量低压直流电压时，红笔插标有 V 的孔，选直流电压档。先从干电池练起。',
        '先读电池标签。表笔接在两端，红笔碰正极、黑笔碰负极。交换后读数的符号应改变。转台只示意机身和插孔，实操请认自己的面板。',
        '没有读数，先看电池、档位和表笔接触。电流孔的保险丝熔断时，电压档可能仍然正常。不要把电流档跨在电源两端。',
        '把红、黑表笔各接一个孔，看读数的正负。再让两支笔落在同一节点，看看还剩多少伏。')
}


def exhibits():
    pages = []
    for slug, entry in PARTS.items():
        title, prompt, _, tool, chapter, _, inside, compare, check, fault, task = entry
        anchor = 'museum-' + slug
        meta = {'anchor': anchor, 'kind':'exhibit', 'title':title, 'subtitle':prompt,
                'updated':'2026-12-31', 'change':'加入实拍、转台、测量方法和故障排查。',
                'seo_title':title+'实物辨认、模型和测量方法', 'description':prompt + inside + '对照照片练习选型、测量和排查故障。'}
        num, link = chapter.split('#')
        body = f"""[← 元件博物馆](museum.html) · [回第 {num} 章](ch{num}.html#{link})

<div id="atlas-table"></div>

## 里面有什么

{inside}

## 外形相近，怎么选

{compare}

## 试着量一次

{check}

**遇到意外的读数**　{fault}

## 到实验室试试

{task}

[把{title}放进实验室](lab.html?part={tool}) · [看看其他元件](museum.html)
"""
        pages.append(dict(meta=meta, anchor=anchor, file='82-museum.md', body=body))
    return pages


def index():
    items = []
    for slug, (title, prompt, key, *rest) in PARTS.items():
        img, by = photo(key, title, thumb=True)
        items.append(f'<div><a href="museum-{slug}.html">{img}<strong>{title} ↗</strong><span>{prompt}</span></a><small>{by}</small></div>')
    return '<div class="at-grid">' + ''.join(items) + '</div>'


def turntable(slug):
    title, _, key, tool, _, symbol, *_ = PARTS[slug]
    name, caption = photos.CAPTIONS.get(key, ('有刷电机的内部结构','对照四张照片，找出带绕组的轴、金属外壳和电刷。'))
    return f"""<div class="at-table" data-atlas="turn" data-item="{slug}">
    {photo(key,name,caption)}
    <div class="at-stage">
      <canvas width="640" height="460" tabindex="0" role="img" aria-label="{title}三维示意模型，用方向键旋转"></canvas>
      <div class="at-keys"><button data-spin="-1" aria-label="向左转">↶</button><button data-spin="0">回正</button><button data-spin="1" aria-label="向右转">↷</button></div>
      <small>拖动模型看另一面。结构示意，尺寸与照片可能不同。</small>
    </div></div>
    <div class="at-sign"><svg viewBox="0 0 92 40" aria-hidden="true"><path d="{symbol}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>电路图里的{('电压表' if slug=='meter' else title)}<a href="lab.html?part={tool}">放到实验台 →</a></div>"""


def insert(anchor, body):
    if anchor == 'museum':
        return body.replace('<div id="atlas-index"></div>', index())
    if anchor.startswith('museum-'):
        return body.replace('<div id="atlas-table"></div>', turntable(anchor[7:]))
    if anchor == 'teardowns':
        nav = ''.join(f'<a href="#teardowns-{i}">{row[0]}</a>' for i,row in enumerate(CUTS.values(), 1))
        body = body.replace('<div id="atlas-nav"></div>', '<nav class="at-nav" aria-label="选一件日用品">'+nav+'</nav>')
        for key in CUTS:
            body = body.replace(f'<div id="atlas-{key}"></div>', study(key))
    if anchor in ('ch13','ch14'):
        target = 'ch13-2' if anchor == 'ch13' else 'ch14-1'
        marker = '<h2 id="'+target+'"'
        if marker in body:
            pos = body.index('</h2>',body.index(marker))+5
            body = body[:pos]+pin_panel('tof' if anchor=='ch13' else 'servo') + body[pos:]
    return body


# The camera-facing side of #2490 has the row at left, VDD at the top.
# Servo order is a labelled cable example, not a connector footprint.
PINS = {
    'tof': [
        ('VDD','留空','载板上的稳压输出，约 2.8 V。本章从 VIN 供电，VDD 不接线。'),
        ('VIN','3V3','找左排第 1 脚。给载板供电的同时，这一路也决定主机侧 I²C 信号的上拉电压。'),
        ('GND','GND','找右排第 1 脚。方形焊盘在第三个孔，两边以这一根地线为共同参考。'),
        ('SDA','GPIO21','找右排第 6 脚。数据线既传指令，也带回距离读数。'),
        ('SCL','GPIO22','找右排第 3 脚。本例由 ESP32 发出时钟，双方按这个节拍收发。'),
        ('XSHUT','留空','关断输入。本例只用一块板，保持载板原有的上拉即可。'),
        ('GPIO1','留空','测距芯片的中断输出。这个程序主动查询读数，无需另接中断线。')
    ],
    'servo': [
        ('SIG','GPIO18','橙色或黄色线常用来送脉冲。只让开发板发信号，不能靠这只脚给电机供电。'),
        ('V+','独立电源 +5 V','红色线常在中间。电源正极只接舵机，不与开发板的供电脚相连。'),
        ('GND','电源负极与板上 GND','棕色或黑色线常作回路。舵机电流回到独立电源负极，另用一根线把这个负极接到 ESP32 的地。')
    ]
}


def pin_art(sensor):
    if sensor:
        top = '''<rect x="28" y="12" width="142" height="196" rx="4" fill="#167654"/>
        <path d="M51 28H83V80H148M51 112H124V165H96M54 193H115V177" fill="none" stroke="#62ad80" stroke-width="2"/>
        <g fill="#e0e9e5" stroke="#b3beb4" stroke-width="3"><circle cx="143" cy="39" r="13"/><circle cx="143" cy="181" r="13"/></g>'''
        art = '''<rect x="77" y="93" width="57" height="29" rx="3" fill="#1b2735"/>
        <g fill="#3f435f"><circle cx="89" cy="106" r="5"/><circle cx="121" cy="106" r="5"/></g>
        <path d="M76 28V59M103 28V59M114 29V53M89 146V174M126 145V151" stroke="#bbb390" stroke-width="8" stroke-dasharray="11 3"/>
        <rect x="67" y="33" width="36" height="19" fill="#272c33"/><rect x="141" y="114" width="15" height="17" fill="#292d32"/>'''
        back = '<text text-anchor="middle" x="79" y="110" fill="#d2eedc" font-size="10">irs11a</text>'
        for i,(pin,*_) in enumerate(PINS['tof']):
            y = 26+28*i
            back += f'<text text-anchor="end" x="132" y="{y+4}" fill="white" font-size="11">{pin}</text>'
        return (f'<g class="at-mirror">{top}</g><g class="at-front">{art}</g><g class="at-back">{back}</g>', [(42,26+i*28) for i in range(7)])
    return ('''<g class="at-mirror">
    <rect x="28" y="34" width="138" height="12" rx="2" fill="#6477b3"/>
    <rect x="44" y="18" width="106" height="84" rx="5" fill="#344f9b"/>
    <path d="M54 26H139V99H54Z" fill="#4a64af"/>
    <path d="M59 17V11H85V17" fill="#e0ded0" stroke="#b1aea1"/>
    <path d="M63 10V3H81V10" fill="#faf9e5" stroke="#b1aea1"/>
    <g fill="none" stroke-width="5"><path d="M45 85Q12 85 32 123L68 147" stroke="#79482e"/><path d="M45 91Q23 92 47 120L100 147" stroke="#cb413d"/><path d="M45 97Q32 100 62 113L132 147" stroke="#df8a27"/></g>
    <rect x="49" y="145" width="102" height="61" rx="4" fill="#1f2d42"/>
    <path d="M68 149V162M100 149V162M132 149V162" stroke="#8394a7" stroke-width="12"/>
    </g>
    <g class="at-front"><rect x="56" y="49" width="81" height="35" rx="1" fill="#e4ecfe"/>
    <text text-anchor="middle" x="97" y="72" fill="#263348" font-size="16" font-weight="bold">FS90</text></g>
    <g class="at-back"><path d="M68 26H135M68 38H135M70 94H128" stroke="#324f8b" stroke-width="3"/></g>''',
            [(132,184),(100,184),(68,184)])


def pin_panel(kind):
    sensor = kind == 'tof'
    name = 'Pololu #2490' if sensor else 'FEETECH FS90'
    source = '2490' if sensor else '2818'
    note = ('光窗朝自己，把七个孔放在左侧。先找到方形的 GND 焊盘。翻到背面，孔跑到右边，最上面的仍然是 VDD。'
            if sensor else '这里只演示一种线束方向。翻面后左右互换。认线请对照手里的型号说明，不能只认颜色或左右位置。')
    detail = ('VL53L1X 等型号也用这种外形的载板。再核对包装上的芯片型号，不能只凭板色或背面编号选库。'
              if sensor else '看到 FS90R 先停一下。它能连续转，表现和本章要用的位置舵机不同。')
    art, positions = pin_art(sensor)
    controls = nodes = ''
    default = 2 if sensor else 0
    for i, (pin,target,hint) in enumerate(PINS[kind]):
        x,y = positions[i]
        active = 'true' if i == default else 'false'
        nodes += (f'<button type="button" data-at-pin="{i}" title="{pin} · {target}" aria-label="{pin}，{target}" '
                  f'style="--x:{x/2}%;top:{y/2.2:.2f}%" aria-pressed="{active}"><i></i></button>')
        controls += (f'<button type="button" data-at-pin="{i}" data-hint="{hint}" aria-pressed="{active}">'
                     f'<b>{pin}</b><i>{"⋯" if target=="留空" else ""}</i><span>{target}</span></button>')
    return f'''<section id="pin-{kind}" data-atlas="pin" class="at-pins at-{kind}" aria-label="{name} 断电认线">
    <div class="at-line"><b>{name} · 断电认线</b><a href="https://www.pololu.com/product/{source}/pictures" target="_blank" rel="noopener">看同型号实拍 ↗</a></div>
    <p>{note}点选引脚，看看接线图里哪一段变成了橙色。</p>
    <div class="at-wiring"><div>
      <div class="at-device">
        <svg viewBox="0 0 200 220" role="img" aria-label="{name} 结构示意">{art}</svg>{nodes}
      </div>
      <div class="at-line"><small>示意图</small><button class="at-flip" aria-pressed="false" type="button">翻到背面 ↻</button></div>
    </div>
    <div class="at-connections">{controls}</div></div>
    <div class="at-help" aria-live="polite">{PINS[kind][default][2]}</div>
    <details><summary>用自己的实拍对照接线</summary>
    <p>把手里的零件拍清楚。选一张照片，再点上面的引脚名，最后在照片里点出同一个位置。标记由你手动放置，网页不会自动认脚。照片仅供本页临时使用。</p>
    <label>选择照片 <input class="at-file" type="file" accept="image/jpeg,image/png,image/webp"></label>
    <div class="at-local" hidden><img alt="自己选择的零件照片"></div>
    <p class="at-status" role="status"></p><button type="button" class="at-clear" hidden>移除照片与标记</button>
    </details>
    <small>{detail}</small></section>'''


# Three photographs of each device. The diagram represents functional groups.
CUTS = {
    'mouse': ('无线鼠标', 'Logitech M210', ('桌面反光 → 比较纹理 → 无线传输', '移动量与按键一起发给接收器', '滚轮转动 → 挡光脉冲 → 滚动量'), '为什么指针不动时仍能滚动网页？',
      '移动和滚动用两套检测结构。反过来，指针能移动，也不能证明滚轮的光路一定畅通。','ch8.html#ch8-1',[
        ('mouse2','桌面的光','透镜和传感器','看透明件两边的黑色器件。光源照亮桌面，传感器连续看两帧纹理，算出这段时间内移动了多少。'),
        ('mouse','电路板','鼠标主板','在实拍里找回透镜旁的黑色部件。移动量、按键和滚轮信息都会送到板上的电路，再由无线链路发给接收器。'),
        ('mouse3','滚轮的光','滚轮光电传感器','看蓝色器件和黑色器件之间的空隙。滚轮的码盘转过这里，光被交替挡住和放过。这条光路不需要看见桌面。')]),
    'tooth': ('电动牙刷', 'Braun Oral-B 3756',('底座磁场变化 → 线圈感应 → 充电', '按键 → 控制电路 → 电机驱动', '电机 → 传动机构 → 刷头运动'),'把牙刷拿离充电座，为什么还能转？',
      '能量暂时存在电池里。充电线圈和电机都用到了线圈，却分别负责接收能量和产生运动。','ch3.html#ch3-4',[
        ('tooth2','接收能量','尾端感应线圈','找找绕在黑色支架上的细铜线。充电时，底座产生变化的磁场，手柄线圈中感应出电压。'),
        ('tooth3','控制电机','控制板与按键','找红色板子上的小按键。按钮只需要把动作告诉控制电路，电机的工作电流另有通路。'),
        ('tooth','产生运动','取下外壳的手柄','从右端铜色线圈开始看，一直看到左端的白色连接轴。电机和传动机构把电池提供的电能变成刷头的运动。')]),
    'remote': ('遥控器','Sanyo 红外遥控器',('手指按下 → 按键触点接通', '触点状态 → 排线 → 控制芯片', '按键编码 → 红外光脉冲 → 电视机'),'遥控器上有很多键，为什么只要一个发射端？',
      '按不同的键，发射电路会送出不同的脉冲序列。接收端从时序中分辨按下了哪个键。','ch5.html#ch5-2',[
        ('remote5','按键位置','面板与按键开口','先在面板上找一颗橙色键。每个开口固定一处按压位置，按下后，下面的触点会改变连接状态。'),
        ('remote4','排线传递','后盖打开后的电路板','沿上方银灰色的一排导线往下找。许多按键可以按行和列分组，接入较少的引脚。仅凭照片还读不出每个键所在的行列。'),
        ('remote','生成信号','控制芯片与板上元件','找到黑色的长方形芯片和旁边的元件。控制电路把键值编码成脉冲，驱动红外发射端。手指按多久和发射序列有多长是两件事。')]),
    'keys': ('机械键盘','Cherry G80-3000',('手指 → 键帽 → 轴体', '单侧按压 → 平衡机构 → 中间轴体', '轴体动作 → 触点接通 → 键盘扫描'),'手指只按住 Shift 最左端，右边怎么也跟着动？',
      '平衡结构让长键尽量平稳地压向中间的轴。两边都能动，不等于电路上有三只独立的按键。','ch4.html#ch4-5',[
        ('keys2','翻看键帽','右 Shift 键背面','绿色长条上有几个不同的固定点。想象手指只在一侧用力，键帽会往哪边倾斜？'),
        ('keys3','两边支撑','长键的平衡结构','中间是白色十字轴心，两边还有支撑件。找一找它们和上一张照片里的哪些位置对应。'),
        ('keys','触点动作','另一块同系列键盘的黑轴','普通字母键通常只需要一颗轴。常见机械轴压下后触点接通，控制器扫描并消抖，再报告键位。轴色不同，手感也可能不同。')]),
    'speaker': ('蓝牙音箱','Philips BT6000A/12',('手机 → 无线信号 → 蓝牙接收', '音频处理 → 功率放大 → 扬声器', '线圈受力 → 振膜运动 → 空气振动'),'声音变大时，哪一段需要提供更多能量？',
      '信号告诉音箱振膜应该怎样动，驱动扬声器的能量主要来自供电。把音量调高，功放就要向扬声器送出更大的电信号。','ch17.html#ch17-9',[
        ('speaker','打开外壳','外壳、主板和电池','左侧是一整块主板，另一半能看到扬声器背部和线束。先沿着线找一找，哪些可能是电源线？不能只靠颜色下结论。'),
        ('speaker3','处理与放大','蓝牙音箱主板','看这块板上不同尺寸的芯片。蓝牙接收、音频处理和功率放大分工不同，确认具体是哪一颗要查丝印和手册。'),
        ('speaker2','推动空气','箱体和发声单元','圆形振膜来回推动空气。箱体还有不同外形的振动部件，看到一张膜，不一定就有一组单独的驱动线。')]),
    'band': ('智能手环','M2 Health Bracelet',('发光 → 皮肤反射 → 光电信号', '传感器板 → 软排线 → 主板', '采样 → 数据处理 → 屏幕显示'),'为什么手腕一晃，读数可能也跟着跳？',
      '贴合程度和环境光都会改变收到的光。仅凭这张照片，不能判断厂商如何处理运动干扰，也不能推断测量精度。','ch8.html#ch8-2',[
        ('band2','光学窗口','靠近皮肤的传感器小板','两边形状相近的光学器件和中央的器件隔开排列。发出的光有一部分会被反射回来，接收电路把变化变成电信号。'),
        ('band3','柔性连接','传感器板和主板','顺着金色软排线找到主板。传感器靠近皮肤，显示器朝向眼睛，两边弯折连接，节省了高度。'),
        ('band','显示结果','手环内部的显示面','找中间深色的矩形和右侧的小电路板。屏幕上的一个数已经过多次采样和处理。')])
}


def layers(key, labels):
    # An exploded stack. Each layer is both a pointer target and a keyboard button.
    result = []
    for i, label in enumerate(labels):
        if key == 'tooth':
            face = '<rect x="24" y="26" width="106" height="28" rx="14"/><circle cx="43" cy="40" r="8" fill="none" stroke="white"/>'
        elif key in ('mouse', 'band'):
            face = '<rect x="28" y="13" width="99" height="50" rx="24"/><rect x="62" y="20" width="30" height="36" rx="5" fill="white" opacity=".6"/>'
        elif key in ('remote','keys'):
            face = '<rect x="16" y="17" width="122" height="46" rx="6"/>'+''.join(f'<rect x="{22+x*16}" y="{23+y*18}" width="12" height="12" rx="2" fill="white" opacity=".6"/>' for x in range(7) for y in range(2))
        else:
            face = '<rect x="18" y="16" width="120" height="48" rx="8"/><circle cx="45" cy="40" r="19" fill="#fff" opacity=".6"/><circle cx="110" cy="40" r="19" fill="#fff" opacity=".6"/>'
        if i == 1:
            face = '<rect x="19" y="17" width="118" height="50" rx="6"/><path d="M34 18V38H75M130 41H90L71 60H47" fill="none" stroke="white" stroke-width="2"/><rect x="61" y="24" width="29" height="22" rx="1" fill="#1d3343"/>'
        # Show the component in that particular photograph, rather than a
        # generic board in places such as the Shift-key stabilizer.
        details = {
            ('keys',1): '<path d="M30 42V62H126V42" stroke="currentColor" stroke-width="7" fill="none"/><rect x="63" y="17" width="30" height="30"/><path d="M68 32H88M78 22V42" stroke="white" stroke-width="5"/>',
            ('keys',2): ''.join(f'<rect x="{x}" y="19" width="38" height="40" rx="5"/><path d="M{x+7} 39h24m-12 -12v24" stroke="white" stroke-width="6"/>' for x in (14,59,104)),
            ('remote',2): '<rect x="26" y="28" width="80" height="24"/><path d="M26 32H9M26 46H9M106 31H120V39M106 49H120V42" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="129" cy="40" r="11"/>',
            ('tooth',0): ''.join(f'<ellipse cx="{x}" cy="40" rx="18" ry="27" stroke="currentColor" stroke-width="4" fill="none"/>' for x in range(52,110,9)),
            ('mouse',2): '<rect x="22" y="18" width="13" height="49"/><rect x="120" y="18" width="13" height="49"/><circle cx="78" cy="42" r="28" stroke="currentColor" stroke-width="11" fill="none" stroke-dasharray="9 5"/><path d="M35 42H120" stroke="currentColor" stroke-width="3"/>',
            ('band',0): '<rect x="22" y="18" width="115" height="47" rx="5"/><g fill="white"><circle cx="44" cy="42" r="9"/><circle cx="115" cy="42" r="9"/><rect x="65" y="27" width="27" height="28" rx="4"/></g>',
            ('speaker',0): '<rect x="25" y="15" width="104" height="50" rx="10"/><path d="M35 39H120" stroke="#fff" stroke-width="12" stroke-dasharray="3 4"/>'
        }
        face = details.get((key,i),face)
        result.append(f'<button data-layer="{i}" aria-pressed="{str(i==0).lower()}"><svg viewBox="0 0 156 80" aria-hidden="true">'
                      f'<g transform="translate(23 -5) skewX(-26) scale(1 .82)" fill="currentColor">{face}</g></svg><span>{i+1:02d}　{label}</span></button>')
    return ''.join(result)


def study(key):
    title, model, flow, q, answer, link, items = CUTS[key]
    frames = ''.join(photo('atlas'+pic, name, note).replace('<figure ',f'<figure data-flow="{flow[i]}" ',1)
                     for i,(pic, _, name, note) in enumerate(items))
    return f'''<section class="at-study" data-atlas="study" aria-label="{title}的信号路径">
    <span>{model} · 拆解实拍</span>
    <div class="at-signal" aria-live="polite">{flow[0]}</div>
    <div class="at-stack"><div><small>功能分层示意 · 点选看实拍</small>{layers(key, [row[1] for row in items])}</div>
    <div class="at-frames" aria-live="polite">{frames}</div></div>
    <details><summary>{q}</summary><p>{answer} <a href="{link}">回到课文 →</a></p></details>
    </section>'''
