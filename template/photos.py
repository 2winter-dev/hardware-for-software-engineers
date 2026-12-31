"""Licensed photographs and the features to look for in each example."""
import base64
from html import escape
import json
from pathlib import Path
import re

from . import scenes, site

DIRECTORY = Path(__file__).resolve().parents[1] / 'assets' / 'photos'
CREDITS = json.loads((DIRECTORY/'credits.json').read_text())
# Anchor -> group of photos. Keep source and licence beside every instance.
LAYOUT = {
    '1-h4':'meter cell', '1-2':'led resistor',
    '2-1':'bread jump', '2-3':'pots', '2-4':'ceramic cap',
    '3-1':'holder', '3-2':'reg', '3-3':'pcb',
    '4-h2':'resistor pots', '4-h3':'ceramic cap', '4-h4':'inductor',
    '4-3':'diode led', '4-4':'transistor reg', '4-h5':'switch limit', '4-h6':'relay',
    '5-2':'switch', '6-3':'mcu board', '7-2':'serial', '7-3':'analyzer',
    '8-1':'photo tof', '8-3':'stepper micro2',
    '9-2':'meter meter4', '9-3':'power', '9-4':'bread clips', '9-5':'analyzer scope',
    '9-h4':'oscprobe', '9-6':'solder jump', '10-3':'probe power',
    '11-1':'dev uno', '11-h7':'board', '12-1':'header socket',
    '13-2':'tof', '14-1':'micro micro2', '15-1':'tof micro2', '17-6':'gnss', '17-9':'amp speaker', '18-1':'dev',
    '19-1':'badgeevent',
    '21-1':'photo pots', '22-3':'switch led', '23-4':'sht31', '24-3':'oledbefore oled',
    '25-1':'limit pcb', '26-4':'bank usbtest',
    '20-1':'duckfront duckhand', '20-3':'duckparts', '20-5':'radxa',
}
CAPTIONS = {
    'bank': ('移动电源的输入和输出', '这款把两只口分开了。大口旁边是 OUT-5V，小口旁边是 IN-5V。换一款电源，先看自己的标注。'),
    'usbtest': ('串在 USB 线上的测量仪', '上面一排红字是 0.33 A，下面一排蓝字是 4.69 V。这是读表示例，照片里测的设备和本章的板子不同。'),
    'sht31': ('Adafruit SHT31-D 温湿度模块', '先找到中间带小孔的黑色芯片。再从左往右看下排焊孔，SCL 在 SDA 左边。这里用的是没有侧面插座的版本。'),
    'oledbefore': ('128 × 32 I²C 屏幕，焊接前', '放大看屏幕下沿，排针已经穿过六个焊孔，周围还能看见一圈金色。这时接触未必可靠。'),
    'oled': ('同一块屏幕，焊接后', '看六个焊点，先从两端找 SDA 和 VIN。这是带 RST 的六脚版，右边的 VIN 和它旁边的 3.3V 是两个不同的脚。'),
    'duckfront': ('飞特版 Microduck 正面', '先找红鞋和黄色鞋底。从右边那只鞋往上看，黑色的舵机一路排到髋部。小鸭子正对着你，画面右边是它的左腿。'),
    'duckhand': ('脖子上的舵机和线束', '沿着红嘴往下看，脖子上叠着两颗舵机，线在旁边弯成了圈。想想它低头时哪段线会被拉紧。照片记录装配过程，通电测试时请用支架承托。'),
    'duckparts': ('社区第一批打印件', '从桌上两块黄色鞋底开始，找出各自相连的黑色支架。试着把它们和上面的整机照片对上。早期样件的眼圈还是红色，认零件要看孔位和形状。'),
    'radxa': ('Radxa ZERO 3W 正反面', '放大右图，先找顶部的 microSD 卡槽，再往下找标着 Onboard eMMC 的芯片。图里这块板带板载存储，本章选的是没有这颗芯片的版本。'),
    'badgeevent': ('社区里的会牌长什么样？', '这块 PyBadge 正在跑 PyBadger 的名牌示例。中间写着 Blinka，右手边有两颗圆键。待会儿咱们自己写个程序，让它按一下就换张名片。'),
    'amp': ('MAX98357A 数字功放模块', '蓝色小板上，靠近正负标记的两个焊孔是扬声器输出端。先对照丝印找出正、负输出，再找另一侧的电源和信号脚。'),
    'speaker': ('一对动圈扬声器', '黑色圆锥是振膜。翻到背面查阻抗和额定功率，参数不明就先别接。照片只用来认结构。'),
    'meter': ('数字万用表与表笔', '从下往上看。红黑线插在最右侧两个孔里，左边的 20A 和 mA 两孔空着。再找旋钮尖端指着的 V，屏幕右侧也有一个 V。'),
    'meter4': ('另一块表的直流电压档', '找黑笔的 COM、红笔的电压插孔，再认旋钮旁的直线和虚线。孔位和档位随型号变化，先读面板上的字。'),
    'cell': ('一节 AA 干电池', '凸起的小圆帽通常是正极。沿筒身找 +、− 和标称电压，再跟表笔读数对照。'),
    'led': ('直插红色 LED', '先找到透明外壳里的两片金属。看不到完整的脚长时，查外壳平边和手册，再用二极管档核实极性。'),
    'resistor': ('轴向引线电阻', '两头各有一根线，中间是色环。试着在照片里找出间距稍大的那一环。这里只认外形，阻值要另读。'),
    'bread': ('免焊面包板正面', '找出中间的深槽和两侧的红蓝标线。先把金属夹的方向猜出来，再用通断档验证。'),
    'jump': ('两端带针的跳线', '捏住黑色胶壳，看看两头露出的金属针。两头都要插进面包板时，就选这种公对公的线。'),
    'clips': ('面包板背面的金属夹', '右下角单独取出了一小片。把它想象成装回原位的样子，就能看出哪些孔会连在一起。'),
    'pots': ('旋转电位器', '轴在上方，三个接线片在下方。用表找出总阻值不随旋转变化的那一对，剩下的就是滑动端。测前要断电。'),
    'cap': ('铝电解电容', '看圆筒侧面的浅色条带，沿着条带找负号。再找外壳上的容量和耐压。剪过的引脚不能靠长短辨极性。'),
    'ceramic': ('瓷片电容', '两根脚从同一侧伸出。图中 472 表示 47 × 10² pF，也就是 4.7 nF。这类普通瓷片电容不分正负。'),
    'holder': ('电池盒', '先看每节电池的朝向，再看两头的金属连接。电池放得并排，电路里仍可能是串联。'),
    'reg': ('7805 线性稳压器', '黑色塑封、三条腿、带圆孔的散热片。外形相似的器件不少，查引脚要用完整型号和手册标明的观察方向。'),
    'pcb': ('贴片元件和电路板丝印', '找白色的字母和数字。它们是位置编号，可以拿来和原理图对照。浅色小方块两头的银灰部分是焊端。'),
    'inductor': ('几种线圈与磁芯', '先看下方圆环上绕的铜线。旁边的线圈换了形状，有的还包上外壳。不要靠颜色判断电感量。'),
    'diode': ('玻璃封装二极管', '看左边的黑环。它标出阴极，对应符号里的一横。别把这道环当成电阻色环。'),
    'transistor': ('几种晶体管封装', '从左到右看尺寸差别。小黑块也有三条腿，单凭外形无法认定哪条是基极、集电极或发射极。'),
    'switch': ('轻触按键', '看中间这颗，按帽在顶面，两侧伸出弯脚。断电后先找本来就相通的一对，按下再找新接通的脚。'),
    'limit': ('微动开关', '看外壳侧面的金属压杆。机器运动到某个位置时能压下它，所以常拿来检测行程终点。'),
    'relay': ('拆去外壳的继电器', '下方是铜线绕成的线圈，右上角是触点。先在图里把控制侧和被控制的那一侧分开。'),
    'mcu': ('双列直插单片机', '两排引脚像两把梳子。找外壳端部的缺口或圆点，再拿手册定位 1 脚。'),
    'board': ('SparkFun ESP32 Thing Plus', '一头有 USB 口，另一头是带金属屏蔽罩的模组。这块红板和书里的 DevKitC 布局不同，不能按相同孔位插线。'),
    'dev': ('ESP-WROOM-32 开发板实例', '沿两侧读引脚名，再找 USB 口、按键和模组上的型号。图中是同系列开发板，做实验请按自己那块板的丝印和引脚图接线。'),
    'uno': ('Arduino Uno R3', '对比另一块板的 USB 接口和两侧排母。能用同一套 IDE，并不意味着供电、逻辑电平和引脚编号相同。'),
    'serial': ('USB 转串口小板与面包板', '沿白色 USB 线找到蓝色小板，再看彩色线通向哪里。这是一套独立示例，照接之前还要核对电平。'),
    'analyzer': ('USB 逻辑分析仪', 'USB 线接电脑，彩色线接待测信号。先找地线和通道编号，再打开软件选对应的通道。'),
    'photo': ('三种尺寸的光敏电阻', '仔细看正面来回折返的图案。试着遮住感光面，观察阻值怎样变化。'),
    'tof': ('Adafruit VL53L0X 测距板', '中间是测距器件，沿底边能读到 VIN、GND、SCL 和 SDA。这是 Adafruit 版。第 13 章用 Pololu #2490，孔位请对照该章的原厂照片。'),
    'stepper': ('28BYJ-48 步进电机与驱动板', '顺着彩色线束找到驱动板。先看它和旁边三线舵机的区别，再决定程序要往哪块板发信号。'),
    'micro': ('SG90 微型舵机', '看白色舵臂和另一头的三孔插头。它和本章实操的 FS90 外形相似，线序、供电和脉宽范围要分别查。'),
    'micro2': ('装好十字舵盘的微型舵机', '看蓝色外壳顶上的黑色十字件，它固定在输出轴上。图中只示范结构。实操用 FS90，第一次试转先卸掉舵盘。'),
    'power': ('可调直流电源', '找两组数字旁的单位，再找下方对应的旋钮和输出端子。图里的读数只用来认面板，实验要重新设置电压和限流。'),
    'scope': ('数字示波器', '左边看波形，右边找垂直档位、时基和触发控制。沿着探头线找到它插入的通道。'),
    'oscprobe': ('示波器探头', '图里手握的是探头外壳，露在最前面的是测量端。普通台式示波器的地夹可能连着保护地，接前先确认参考点。'),
    'solder': ('电烙铁和支架', '金属弹簧筒用来放烙铁，手只握绝缘手柄。即使刚关电，烙铁头也可能很烫。'),
    'probe': ('一对表笔', '弯头插进万用表，尖端碰测点。检查金属尖、护指挡圈和绝缘层是否完好。'),
    'header': ('排针', '长针通常用来插接，短针焊在板上。买之前数清针数，再查相邻两根针的中心距。'),
    'socket': ('排母', '正面一排孔用来接排针。行距、针距和方向都要对，插得进去也要逐脚查信号。'),
    'gnss': ('Adafruit GPS 接收模块', '浅色方块是天线，旁边一排小孔用于连接主控。能接收卫星信号和能把坐标传到手机上是两件事。'),
}


def citation(c):
    source = escape(c['source'])
    name = {'Public domain':'公有领域', 'Copyrighted free use':'允许自由使用'}.get(c['license'],c['license'])
    return (f'<a href="{source}" target="_blank" rel="noopener" title="{escape(c["title"])}">{escape(c["artist"])}</a>'
            f' · <a href="{escape(c["url"])}" target="_blank" rel="noopener">{escape(name)}</a>')


def insert(num, body):
    def application(match):
        cards = []
        for key in match[1].split(','):
            item = CREDITS[scenes.SCENES[key][0]]
            cards.append(scenes.render_card(key, item, citation(item)))
        return ('<div class="pair-pane application"><span class="pair-tag">实际使用图</span>'
                + ''.join(cards) + '</div>')

    body = re.sub(r'<!--scene:([a-z,]+)-->', application, body)

    def gallery(match):
        keys = LAYOUT.get(match[1])
        if not keys:
            return match[0]
        cards = []
        for key in keys.split():
            title, caption = CAPTIONS[key]
            c = CREDITS[key]
            cards.append(f'''<figure class="photo">
              <button type="button" aria-label="放大照片 · {title}"><img src="@photo/{key}" width="{c['width']}" height="{c['height']}" alt="{title}" loading="lazy" decoding="async"><span>放大 ↗</span></button>
              <figcaption><strong>{title}</strong>{caption}
              <small>{citation(c)}</small></figcaption>
              </figure>''')
        return match[0] + '<div class="photos">' + ''.join(cards) + '</div>'
    return re.sub(r'<h[23] id="ch(' + str(num) + r'-h?\d+)">.*?</h[23]>', gallery, body)


def assets(web_dir):
    inline, online = {}, {}
    used = set(' '.join(LAYOUT.values()).split())
    scene_photos = {scene[0] for scene in scenes.SCENES.values()}
    if used != CAPTIONS.keys() or used | scene_photos != CREDITS.keys():
        raise ValueError("Every photo needs a caption, credit and place in the book")
    for name in sorted(used | scene_photos):
        ext = CREDITS[name].get('ext', 'jpg')
        mime = {'jpg': 'image/jpeg', 'webp': 'image/webp'}[ext]
        filename = f'{name}.{ext}'
        data = (DIRECTORY / filename).read_bytes()
        inline[name] = f'data:{mime};base64,' + base64.b64encode(data).decode()
        if web_dir:
            online[name] = site.asset(web_dir, filename, data)
    return inline, online


def resolve(body, urls):
    return re.sub(r'@photo/(\w+)', lambda m: urls[m[1]], body)
