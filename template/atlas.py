"""Offline and online component exhibits, photo studies and wiring panels."""
import base64
import json
import re
from html import escape
from pathlib import Path

from . import catalog_connect, catalog_core, catalog_motion, catalog_sense, photos, site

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
    'potentiometer': (
        '旋转电位器', '三只脚里，哪一只是滑片？', 'pots', None, '4#ch4-2',
        'M3 14H24V6H65V22H24V14M65 14H88M45 39V24M39 30L45 24L51 30',
        '拧动轴，里面的金属滑片 B 就沿着弧形电阻轨道移动。两端 A、C 之间仍是整条轨道，B 到两端的路却一边变长、一边变短。',
        '看 [Bourns PTV09 的选型表](https://www.bourns.com/docs/Product-Datasheets/ptv09.pdf)。103 表示 10 kΩ，还要选阻值随角度线性变化的版本。音量旋钮常用的对数型也能标 10 kΩ，转到一半时，两段阻值却可能相差很大。旋转编码器输出的是脉冲，不能直接替代。',
        '把电位器单独放在桌上，不接电。用电阻档依次量三对脚，每次都转动旋钮。读数几乎不动的那对就是轨道两端。给剩下的脚贴上 B 标签，再验证 AB 加 BC 是否接近 AC。',
        '只有轻轻按住轴，滑片读数才不乱跳？先夹稳表笔，慢慢转回同一个位置试三次。总在同一处开路，可能是轨道磨损。',
        '去第 8 章试滑片分压。先让 B 靠近接地的 C，再转向 A。测量时要分清断电量电阻和上电量电压。'),
    'ldr': (
        '光敏电阻', '用手遮住正面，阻值往哪边走？', 'photo', None, '21#ch21-1',
        'M3 24H24V17H65V31H24V24M65 24H88M24 1L37 13H30M37 13V6M42 1L55 13H48M55 13V6',
        '光照在感光材料上，能参与导电的载流子增多，电阻就变小。正面有来回折返的纹路。符号上两支朝里的箭头表示光照进来，和 LED 上向外的箭头刚好相反。',
        '对照 [Adafruit 的光敏电阻实拍和测量说明](https://learn.adafruit.com/photocells/overview)。这里用两脚裸件，不分方向。带小旋钮、标着 DO 的板子上还装了比较器，DO 只能告诉你有没有越过门槛，不能当成电阻接到分压器里。',
        '把元件从电路上取下，夹好电阻档表笔。先测桌灯下的阻值，再用不透光的小盒罩住它，等读数稳定。揭开盒子，第三次测量。第一次与第三次应当比较接近。',
        '遮光后显示 OL，先看是不是超出了所选量程。移到明处再测。两只同批零件在同一盏灯下也可能差不少，不宜把读数直接换算成照度。',
        '去第 21 章，把光敏电阻放在分压器下半段。让它的阻值从小变大，记下小灯开始亮时 S 和 T 两处的电压。'),
    'electrolytic': (
        '铝电解电容', '圆筒侧面的浅色条带标哪一极？', 'cap', None, '2#ch2-4',
        'M3 20H39M39 5V35M51 5Q43 20 51 35M48 20H88M24 3V13M19 8H29',
        '把两片铝箔和浸有电解液的隔纸卷起来，装进铝壳。阳极箔上很薄的氧化膜是绝缘层。常见有极性铝电解电容的套管上，带减号的条纹标负极。转动模型，沿着条纹找到那只脚。',
        '假设外壳写着 100 µF、16 V。前者是标称容量，后者是额定电压，别把它当成需要接入的电压。还要核对温度、允许纹波电流和脚距。贴片钽电容的条纹常标正极。可参阅[日本贵弥功的极性说明](https://www.chemi-con.co.jp/en/faq/detail.php?id=alEcapPolarity)。',
        '只拿低压练习用的小电容。先断电，按器件说明放电，用直流电压档确认没有残压，再单独取下，按表的说明用电容档测量。别靠短接引脚放电，也别拿拆机电源的大电容练习。',
        '发现鼓包、渗漏或异常发热就停用。电容档测得接近标称值，也不能证明漏电流和等效串联电阻合格。方向不明时先查手册，不通电试错。',
        '实验台使用无极性电容，只借它观察充放电。把 1 kΩ 串联电阻保留下来，比较 100 µF 和 1000 µF。谁先充到电源电压的六成左右？模型不检验铝电解电容的反接。'),
    'microswitch': (
        '微动开关', '抽屉推到底，灯该断开哪一对脚？', 'limit', None, '4#ch4-5',
        'M3 20H24M24 20L61 8H88M61 32H88M58 32a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M58 8a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
        '压杆带动簧片。越过动作点，公共端 COM 就从常闭端 NC 快速切换到常开端 NO。把手松开，簧片再弹回来。图里画的是松开状态，COM 和上方的触点接通。',
        '看[欧姆龙 D2F 的外形图和端子图](https://omronfs.omron.com/en_US/ecb/products/pdf/en-d2f.pdf)。有的靠柱塞，有的用压杆。为抽屉灯选三端转换型，还要核对最小适用负载，能切换大电流的触点未必适合几毫安的小灯。',
        '拔掉所有线。通断档的一支表笔夹在 COM 上，另一支先碰 NC。松开应通，压下应断。改碰 NO，再做一遍。如果没有标记，先查具体型号的端子图。',
        '用手能让灯灭，推合抽屉却灭不了？先断电检查压杆行程。开关要在关到底之前动作，同时给它留点余量，别让抽屉撞在开关上。',
        '去抽屉灯实验，轮流接 COM 与 NC、COM 与 NO，分别把抽屉关到头。哪一种接法在关上后仍会耗电？'),
    'relay': (
        '电磁继电器', '听见咔嗒一声，灯就一定亮吗？', 'relay', None, '4#ch4-5',
        'M3 20H13V7H34V33H13V20M34 20H43M50 20H59L76 8H89M76 32H89M13 33L34 7',
        '照片里的铜线绕成线圈。线圈通电，铁芯吸引衔铁，衔铁再带动触点。线圈和触点各有自己的引脚，所以能听见动作声，灯那边也可能根本没接电。转台省去了外壳，保留线圈、衔铁和一组转换触点。脚位请看手里那款的端子图。',
        '看[欧姆龙 G5V-1 的线圈表](https://omronfs.omron.com/en_US/ecb/products/pdf/en-g5v_1.pdf)。标准 5 V 版的线圈标称 167 Ω，电流约 30 mA。标着 5 V 说的是线圈，不能用它推算触点允许接多大的负载。带驱动器的模块和裸继电器也不能照搬接线。',
        '只做低压、断电的识别练习。按手册标出的观察方向找到线圈两端，用电阻档量。再用通断档查 COM、NC、NO。松开状态下，COM 应只通向 NC。带内置保护器件的型号另看手册。',
        '线圈有阻值，触点却接触不良，这两件事可以同时发生。先沿触点回路检查接线。不要直接用开发板引脚给线圈供电，也不要用市电做实验。',
        '回到第 4 章，用手指沿着图中的线圈和续流二极管绕一圈。关掉开关管后，线圈里的电流往哪里走？'),
    'npn': (
        'NPN 三极管', '三只脚的小黑块，怎么找基极？', 'transistor', None, '21#ch21-4',
        'M4 20H33M33 6V34M33 14L57 3H85M33 26L57 37H85M48 27L57 37L44 36',
        '两层 N 型材料之间夹着很薄的 P 型基区，形成两个 PN 结。符号左边接基极 B，带箭头的支路接发射极 E，另一支接集电极 C。NPN 的箭头向外。可以把它用作开关，但不能把它当成两只独立二极管来放大信号。',
        '以 2N3904 为例。[安森美的数据手册](https://www.onsemi.com/pdf/datasheet/2n3904-d.pdf)把 1、2、3 脚依次写作 E、B、C。先对照封装图确认观察方向。转台只示意 TO-92 外形，照片里是不同封装，不能把这一组脚号套给所有三脚器件。',
        '找一只已知型号、没有内置电阻的普通硅 NPN 管，单独取下。确认万用表二极管档的红笔为正。红笔接 B，黑笔分别碰 E、C，通常两次都能看到正向压降。再交换表笔，通常都显示超量程。',
        '两组读数能帮助找到基极，却不能可靠地区分 E、C，也不能证明放大能力正常。两向都接近零时，先排除引脚互碰。型号不清楚就停在查资料这一步。',
        '去第 21 章看小灯需要更大电流时的做法，再对照第 4 章的 MOS 管。哪一种驱动要先算基极限流电阻？符号里的 G 和 B 能直接对换吗？'),
    'meter': (
        '数字万用表', '红表笔插在哪里？', 'meter', 'voltmeter', '9#ch9-2',
        'M3 20H29M61 20H88M29 20a16 16 0 1 0 32 0a16 16 0 1 0 -32 0M38 12L45 28L52 12',
        '测电压时，表内的高阻输入接在两个测点之间。切到电流档，电流要流过表里的分流器。图里画的是电压表。',
        '看清插孔旁写的是 V、Ω 还是 A。黑笔插 COM。量低压直流电压时，红笔插标有 V 的孔，选直流电压档。先从干电池练起。',
        '先读电池标签。表笔接在两端，红笔碰正极、黑笔碰负极。交换后读数的符号应改变。转台只示意机身和插孔，实操请认自己的面板。',
        '没有读数，先看电池、档位和表笔接触。电流孔的保险丝熔断时，电压档可能仍然正常。不要把电流档跨在电源两端。',
        '把红、黑表笔各接一个孔，看读数的正负。再让两支笔落在同一节点，看看还剩多少伏。')
}


# These exhibits have related exercises, not equivalent parts in the 3D bench.
GUIDES = {
    'potentiometer': ('ch8.html#knob-demo', '试试旋钮分压'),
    'ldr': ('ch21.html#studio-21', '调一盏感光夜灯'),
    'electrolytic': ('lab.html?demo=rc', '对照无极性电容的充放电'),
    'microswitch': ('projects.html#drawer-lamp', '试装抽屉灯的开关'),
    'relay': ('ch4.html#ch4-5', '看线圈和触点的接法'),
    'npn': ('ch21.html#ch21-4', '比较不同的驱动方法'),
}
FIND = {
    'resistor': ('电阻电容与电感', '色环 欧姆 Ω 220Ω 330Ω 1kΩ 限流 电阻器 resistor'),
    'potentiometer': ('电阻电容与电感', '旋钮 可调电阻 滑片 分压 10k PTV09 pot'),
    'ldr': ('电阻电容与电感', '感光 亮度 夜灯 光敏传感器 LDR photoresistor'),
    'capacitor': ('电阻电容与电感', '陶瓷 无极性 capacitor'),
    'electrolytic': ('电阻电容与电感', '有极性 负极 条纹 capacitor'),
    'led': ('半导体', 'LED 红灯 小灯 阳极 阴极'),
    'diode': ('半导体', '整流 1N4148 1N4007 色环 续流 阴极 diode'),
    'npn': ('半导体', '晶体管 基极 2N3904 BJT TO-92'),
    'switch': ('开关与输入', '四脚 按钮 轻触开关 按键 switch tact'),
    'microswitch': ('开关与输入', '抽屉 感应灯 限位 行程 常开 常闭 NO NC COM D2F'),
    'relay': ('开关与输入', '线圈 触点 relay G5V-1'),
    'motor': ('电机与驱动', '马达 motor'),
    'wire': ('接线与测量', '杜邦线 公对公 公对母 导线 面包板 jumper wire'),
    'meter': ('接线与测量', '表笔 电压表 电流表 multimeter'),
}


CATALOGS = {
    'core': catalog_core, 'connect': catalog_connect,
    'sense': catalog_sense, 'motion': catalog_motion,
}
REFS = {}
CAPTIONS = {'atlasmotor3': ('有刷电机的内部结构', '对照四张照片，找出带绕组的轴、金属外壳和电刷。')}
SOURCES = dict.fromkeys(PARTS, 'atlas.py')
for catalog in CATALOGS.values():
    if PARTS.keys() & catalog.PARTS.keys():
        raise ValueError('Duplicate part in ' + catalog.__name__)
    if not (catalog.PARTS.keys() == catalog.FIND.keys() == catalog.GUIDES.keys() == catalog.REFS.keys()):
        raise ValueError('Incomplete exhibit in ' + catalog.__name__)
    SOURCES.update(dict.fromkeys(catalog.PARTS, Path(catalog.__file__).name))
    PARTS.update(catalog.PARTS)
    GUIDES.update(catalog.GUIDES)
    FIND.update(catalog.FIND)
    REFS.update(catalog.REFS)
    CAPTIONS.update(catalog.CAPTIONS)

GROUPS = ('电阻电容与电感', '半导体', '开关与输入', '电源与保护', '接线与测量',
          '芯片与开发板', '传感器', '电机与驱动', '显示与声音')

# Keep the page-turning order in sync with the shelves.
ORDER = sorted(FIND, key=lambda slug: GROUPS.index(FIND[slug][0]))
PAIRS = [('potentiometer', 'encoder', '两种旋钮'), ('switch', 'microswitch', '两种按键'),
         ('capacitor', 'electrolytic', '两种电容'), ('npn', 'mosfet', '开关管'),
         ('servo', 'stepper', '指针怎么动'), ('tof', 'sonar', '两种测距方式'),
         ('esp32', 'uno', '两块开发板')]

# Related exhibits reached from the individual pages, without extra filter buttons.
RELATED = [*PAIRS,
    ('header','socket'), ('breadboard','wire'), ('aa','holder'), ('meter','usbtest'),
    ('slide','dip-switch'), ('relay','hbridge'), ('fuse','pptc'), ('regulator','buck'),
    ('diode','schottky'), ('zener','varistor'), ('inductor','ferrite'), ('led','rgb-strip'),
    ('resistor','ldr'), ('timer555','crystal'), ('avr','esp32'), ('opamp','npn'),
    ('optocoupler','relay'), ('bridge','diode'), ('terminal','header'), ('serial','usbtest'),
    ('sht31','dht22'), ('ntc','ds18b20'), ('pir','reed'), ('bmp280','sht31'),
    ('gps','adxl345'), ('loadcell','ntc'), ('mic','speaker'), ('buzzer','speaker'),
    ('i2s-amp','speaker'), ('oled','lcd1602'), ('matrix','seven-segment'), ('motor','vibration')]


def script():
    folder = Path(__file__).parent
    models = []
    for name, catalog in CATALOGS.items():
        models.append((folder / f'catalog_{name}.js').read_text())
        models.append(f'if ({json.dumps(list(catalog.PARTS))}.includes(id)) {{'
                      f'model_{name}(id,{{box,tube,face,steel,brass,dark,red}});return faces}}')
    return (folder/'atlas.js').read_text().replace('/*__EXHIBITS__*/', '\n'.join(models))


def caption(slug, key):
    return CAPTIONS.get(slug) or CAPTIONS.get(key) or photos.CAPTIONS[key]


def destination(slug, tool, title):
    return GUIDES[slug] if tool is None else ('lab.html?part='+tool, f'把{title}放进实验室')


def exhibits():
    pages = []
    for slug in ORDER:
        entry = PARTS[slug]
        title, prompt, _, tool, chapter, _, inside, compare, check, fault, task = entry
        anchor = 'museum-' + slug
        meta = {'anchor': anchor, 'kind':'exhibit', 'title':title, 'subtitle':prompt,
                'updated':'2026-12-31', 'change':'加入实拍、转台、测量方法和故障排查。',
                'seo_title':title+'实物辨认、模型和测量方法', 'description':prompt + inside + '对照照片练习选型、测量和排查故障。'}
        num, link = chapter.split('#')
        target, label = destination(slug, tool, title)
        body = f"""[← 元件博物馆](museum.html) · [回第 {num} 章](ch{num}.html#{link})

<div id="atlas-table"></div>

## 里面有什么

{inside}

## 外形相近，怎么选

{compare}

## 试着量一次

{check}

**遇到意外的读数**　{fault}

## 接下来做什么

{task}

[{label}]({target}) · [看看其他元件](museum.html)
"""
        if slug in REFS:
            name, url = REFS[slug]
            url = url.replace('(', '%28').replace(')', '%29')
            body += f'\n资料参考 · [{name}]({url})\n'
        pair = next((p for p in RELATED if slug in p[:2]), None)
        if pair:
            a, b = pair[:2]
            body += f'\n[并排比较 · {PARTS[a][0]}和{PARTS[b][0]}](museum.html?compare={a},{b}#catalogue)\n'
        pages.append(dict(meta=meta, anchor=anchor, exhibit_source=SOURCES[slug], body=body))
    return pages


def plain(text):
    # Short comparison cells and search snippets link to the full exhibit for references.
    return re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', text)


def index():
    items = []
    for slug in ORDER:
        group, words = FIND[slug]
        title, prompt, key, _, _, _, _, compare, check, fault, _ = PARTS[slug]
        img, by = photo(key, title, thumb=True)
        fields = {'group': group, 'find': f'{title} {words} {prompt}', 'slug': slug,
                  'hint': caption(slug, key)[1], 'choose': plain(compare), 'check': plain(check), 'fault': plain(fault)}
        data = ' '.join(f'data-{k}="{escape(v)}"' for k, v in fields.items())
        items.append(f'<div {data}><a href="museum-{slug}.html">{img}<strong>{title} ↗</strong>'
                     f'<span>{prompt}</span></a><small>{by}</small></div>')
    buttons = ''.join(f'<button type="button" data-filter="{g}" aria-pressed="false">{g}'
                      f' <small>{sum(row[0] == g for row in FIND.values())}</small></button>' for g in GROUPS)
    pairs = ''.join(f'<button type="button" data-pair="{a},{b}">{title}</button>' for a,b,title in PAIRS)
    return f"""<section id="catalogue" data-atlas="catalogue" aria-label="找元件">
    <div class="at-modes" hidden><button data-mode="list">找元件</button><button data-mode="compare">并排比较</button>
      <button data-mode="quiz">看图认件</button></div>
    <div class="at-filter" hidden><div><input type="search" aria-label="按名字、用途或型号找元件" placeholder="试试「旋钮」或 2N3904">
    <button type="button" data-clear>重置</button></div>
    <div><button type="button" data-filter="" aria-pressed="true">全部</button>{buttons}</div>
    <small role="status"></small></div>
    <div class="at-grid">{''.join(items)}</div>
    <div class="at-compare" hidden><div class="at-pairs">{pairs}</div>
      <div class="at-cols"><select aria-label="左边的元件"></select><select aria-label="右边的元件"></select></div>
      <div class="at-result" aria-live="polite"></div></div>
    <div class="at-quiz" hidden></div></section>"""


def turntable(slug):
    title, _, key, tool, _, symbol, *_ = PARTS[slug]
    target, label = destination(slug, tool, title)
    if tool: label = '放到实验台'
    name, note = caption(slug, key)
    sign = {
        'encoder': 'A、B 两路脉冲', 'dip-switch': '每位独立通断', 'breadboard': '中缝两侧的连接',
        'usbtest': '电流表串入供电线', 'serial': 'TX、RX 交叉连接', 'meter': '电路图里的电压表',
        'aa': '长线为正极', 'holder': '两节串联', 'terminal': '两路独立的接点',
        'esp32': '主控板示意', 'uno': '主控板示意', 'avr': '芯片与引脚示意',
        'header': '排针示意', 'socket': '排母示意',
    }.get(slug, title + ('示意' if slug in REFS else '的电路符号'))
    return f"""<div class="at-table" data-atlas="turn" data-item="{slug}">
    {photo(key,name,note)}
    <div class="at-stage">
      <canvas width="640" height="460" tabindex="0" role="img" aria-label="{title}三维示意模型，用方向键旋转"></canvas>
      <div class="at-keys"><button data-spin="-1" aria-label="向左转">↶</button><button data-spin="0">回正</button><button data-spin="1" aria-label="向右转">↷</button></div>
      <small>拖动模型看另一面。结构示意，尺寸与照片可能不同。</small>
    </div></div>
    <div class="at-sign"><svg viewBox="0 0 92 40" aria-hidden="true"><path d="{symbol}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>{sign}<a href="{target}">{label} →</a></div>"""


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
