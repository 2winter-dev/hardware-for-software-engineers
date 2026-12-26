"""In-use photos. Each marker points to x%, y% of the uncropped image.
The last field of its position is the direction in which to offset its number.
"""
from html import escape

# Photo key, title, alt text, takeaway, then a list of points to inspect.
SCENES = {
    'badgefront': ('badgefront', '正面 · 哪两颗键可以换页？',
        'PyBadge 正面，左侧是方向键，右侧是 A、B 两键，屏幕下方有一排方灯。',
        '拿纸挡住最下面一排灯，屏幕上的名字还看得见吗？屏幕有自己的背光。咱们的程序没用这五颗灯。',
        [(87.8, 37.8, 'down', 'A 和 B', '右上方是 A，左下方是 B。按键旁边印的字母，和程序读到的数字怎么对应？'),
         (50, 46, 'up', '彩色液晶屏', '从左到右 160 个像素，从上到下 128 行。黑色边框不算在里面。'),
         (49.7, 80.3, 'down', '五颗彩灯', '沿着底边数。这排 NeoPixel 可以单独编程，也能帮你区分标准版和只有一颗灯的 LC 版。')]),
    'badgeback': ('badgeback', '背面 · 程序和图片藏在哪儿？',
        'PyBadge 背面，Micro USB 接口在顶边，两条黑色排母之间有方形主控和一颗较小的存储芯片。',
        '把 USB 口朝上，在左边找 RESET 复位键，再去右边找电源开关。认好位置，装好程序后再试复位。',
        [(49.4, 14.7, 'down', 'Micro USB', '这一个口兼顾供电和传文件。只能充电的线能让屏亮起来，电脑上却看不到盘。'),
         (49.6, 52.8, 'right', '主控 SAMD51', '大方块里运行着 CircuitPython。它读按键，根据 code.py 的判断选择要显示的图片。'),
         (47, 69.8, 'left', '外置 Flash', '这个小黑块有 2 MB 的存储空间。复制到 CIRCUITPY 里的脚本和图片，拔掉电源后还留在这里。')]),
    'loop': ('ledbuttons', '按下按键，哪条路接通了？',
        '一块接着电池的面包板上，三颗 LED 各有一个按键，旁边接着电阻。',
        '照片用的是 9 V 电池。对照抽象图只看电流走哪条路，别把图里的 3.3 V 直接换成 9 V。',
        [(69, 59, 'right', '电池', '从电池扣上的红线出发，看看它接到了面包板的哪一排孔。'),
         (36, 41, 'up', '限流电阻', '找到带色环的那一只。电流经过它时，电阻会分担一部分电压。'),
         (16, 52, 'down', '按键和灯', '挑一颗灯，找到下面的按键。按下后，还要有一条路通回电池的黑线，灯才会亮。')]),
    'series': ('breadresi', '两只电阻没碰到，怎么就串联了？',
        '两只电阻在面包板左边上下排列，橙色跳线和红、黑电源线分别接到板上的孔。',
        '把下方红线当作电源正端、上方黑线当作参考点。要量分压点的电压，黑表笔接上方电源轨，红表笔应该碰哪一列？',
        [(18, 14, 'right', '上面的电阻', '先找色环，再沿着弯下来的金属脚，找到它插入的孔。'),
         (22.5, 29.5, 'right', '分压点', '中间沟槽上方，两个引脚插在同一列。孔底的金属夹把它们接在了一起。'),
         (19.5, 41, 'right', '下面的电阻', '它从分压点跨过沟槽，另一脚通过橙线接到下方电源轨。这里没有分岔，流过两只电阻的电流相等。')]),
    'strip': ('rgbstrip', '一条灯带，哪里串联，哪里并联？',
        '一段 12 V 模拟 RGB 灯带，两组铜焊盘之间有三颗白色灯珠和三只贴片电阻。',
        '假设电压不变，接长一段，两段都开红灯。新的一段多了一条并联支路，电源就要多提供一份电流。',
        [(22, 52, 'up', '一段有三颗灯珠', '每颗白色灯珠里都有红、绿、蓝三种发光芯片。我们只追踪红色这一路。'),
         (35.7, 51, 'down', '段内串联', '黑色小块是电阻。三枚红色芯片和一只限流电阻串成一条支路。'),
         (90.5, 51, 'up', '段与段并联', '看右边的铜焊盘。每一段的红色支路都跨接在 +12V 和 R 两条线上。')]),
    'rc': ('rcbench', '面板上哪两个数决定充电有多快？',
        '电容充放电实验台，面板上印有三档电阻、三档电容和充放电切换标记。',
        '在纸上选 10 kΩ 和 1 000 μF，算出 τ = 10 秒。从零开始充电，10 秒后约到最终电压的 63%。这是按标称值估算的结果。',
        [(38, 67, 'down', '切换开关', '找到 CHARGING 和 DISCHARGING。这两个位置分别对应充电和放电。'),
         (48, 44, 'up', '电阻 R', '找中间三条锯齿线，最上面标着 10 kΩ。'),
         (59.5, 70, 'down', '电容 C', '右下方三组平行短线代表电容。读一读最左边那一组，1 000 μF 等于 0.001 F。')]),
    'battery': ('celltest', '表上有 1.588 V，装进手电筒就一定亮吗？',
        '万用表的两支表笔分别碰到一节干电池的两极，显示屏读数是 1.588。',
        '照片只告诉我们近似开路电压。想知道带载时掉了多少伏，还要让灯接入回路，再量一次电池两端的电压。',
        [(37, 16, 'right', '读数', '先看小数点。这块表显示 1.588 V，一节标着 1.5 V 的新电池出现这个读数并不奇怪。'),
         (35, 41, 'right', '档位', '沿旋钮指示端找直流电压档。测电压用 V 孔，别把红表笔插进电流孔。'),
         (74, 66, 'up', '两个测点', '黑笔碰负极，红笔碰正极。仔细找找，照片里还没有接上消耗电能的灯。')]),
    'mosfet': ('sceneMosfet', '控制板怎样让小风扇转起来？',
        '圆形控制板用夹线连到一块小驱动板，红蓝两根电机线通向蓝色风扇。',
        '在照片上分两次找线。第一次看控制信号到哪儿，第二次看电机电流经过哪块板。两条路在 MOSFET 上碰了头。',
        [(42, 40, 'left', '控制板', '圆板的 GPIO 负责发出开关信号。沿着夹线往右找。'),
         (66.5, 53.5, 'right', 'MOSFET 驱动板', '这里的 N 沟道 MOSFET 导通时，会接通电机回到地的那条路。'),
         (52.5, 69.5, 'down', '风扇电机', '顺着电机的红蓝两根线往回看。带动扇叶的电流不用穿过 GPIO。')]),
    'level': ('levelshift', '5 V 的板子怎样给 3.3 V 的屏幕发指令？',
        'Arduino Uno 在下方，通过面包板上的 4050 芯片连接左上方的液晶屏。',
        '同一条复位信号，经过 4050 后换了电压范围。这里用的是液晶屏，具体输入门限要查这块屏的手册。',
        [(47, 74, 'right', 'Arduino Uno', '找到下方的蓝板。从 D3 引脚沿橙线出发，看看它先接到了哪里。'),
         (64, 34, 'up', '4050 芯片', '面包板上这颗长条芯片用 3.3 V 供电，负责把信号转换到屏幕能接受的范围。'),
         (37, 23, 'left', '液晶屏', '顺着另一段橙线找到屏幕的 RST 引脚。它收到的是转换后的复位信号。')]),
    'uart': ('uartpower', '同一根串口线，右图为什么少接了一根？',
        '两块树莓派 Pi Zero 分别从串口线和独立 USB 接口供电，右图的红线悬空。',
        '这套线的白线接在板子的 TX 上。假如树莓派发出字母 A，就沿白线找抽象图里的波形。换一根线要重新核对引脚和电平。',
        [(68, 33, 'right', '收发和共地', '看右图 B。绿线接板子 RX，白线接 TX，黑线接 GND。'),
         (59, 21, 'down', '空着的红线', '左图 A 由串口线供电。右图 B 让这根供电线空着。'),
         (85, 68, 'left', '独立供电', '看右下角的 USB 插头。B 已经有了电源，不要再接上红线。')]),
    'bridge': ('sceneMotor', '电机反转，为什么不用交换两根线？',
        'Arduino 连接面包板上的按键、蓝色旋钮和 L293D，右侧有一只直流电机。',
        '回到抽象图，把导通的一对开关换成另一对。电机两端的高低电平互换，电流方向也就反过来了。',
        [(22, 68, 'down', '换向按键', '这套程序用按下和松开来决定转向。旁边蓝色的旋钮用来调快慢。'),
         (60, 69, 'down', 'L293D 驱动芯片', '长条黑色芯片里有两座 H 桥。照片里这台电机用到其中一座。'),
         (85, 76, 'up', '直流电机', '从右边的电机沿红黑线往回找，两条线都通向驱动输出，换向时不用拔线。')]),
}


def render_card(key, credit, citation):
    photo, title, alt, takeaway, points = SCENES[key]
    pins, steps = [], []
    for i, (x, y, direction, label, detail) in enumerate(points, 1):
        if not (0 < x < 100 and 0 < y < 100 and direction in ('up','down','left','right')):
            raise ValueError(f"Invalid photo marker in scene {key}")
        label, detail = escape(label), escape(detail)
        pins.append(f'<button type="button" class="scene-pin {direction}" data-point="{i}" '
                    f'style="left:{x}%;top:{y}%" aria-label="标记 {i}，{label}" aria-pressed="false">{i}</button>')
        steps.append(f'<button type="button" class="scene-step" data-point="{i}" aria-pressed="false">'
                     f'<span>{i}</span><span><strong>{label}</strong>{detail}</span></button>')
    return f'''<div data-scene="{key}" class="scene-card{' panorama' if credit['width'] / credit['height'] > 1.85 else ''}">
        <div class="scene-heading"><strong>{escape(title)}</strong>
          <button type="button" class="scene-toggle" aria-pressed="true">隐藏标记</button></div>
        <div class="scene-content">
          <div class="scene-picture">
            <button type="button" class="scene-open" aria-label="放大实拍 · {escape(title)}">
              <img src="@photo/{photo}" width="{credit['width']}" height="{credit['height']}" loading="lazy" decoding="async" alt="{escape(alt)}">
            </button>
            {''.join(pins)}
          </div>
          <div class="scene-steps">{''.join(steps)}</div>
        </div>
        <div class="scene-takeaway">{escape(takeaway)}</div>
        <small class="scene-credit">实拍 · {citation}</small>
      </div>'''
