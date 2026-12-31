<!--meta
updated: 2026-12-31
change: 一步步追踪第二次按 B 的过程，分清有没有读到按键、有没有换页，以及屏幕上到底画了什么。
part: IV
num: 19
title: 做一枚可编程电子会牌
subtitle: 拆开看按键和屏幕，做一张能翻页的中文工牌
lead: 茶歇时，有人指着你胸前的小屏幕问「小白，你在做什么？」你按了一下 B，名字换成了「宠物定位器」。又按了一下 B，什么都没发生。第二次按键到底有没有被读到？
goals: 对着实拍找出屏幕、按键、主控和存储芯片 | 自己设计两页中文名片，导出能上板的文件 | 用串口记录分清按键、换页和显示 | 比较 PyBadge、AI Passport 和电子纸会牌的做法
seo_title: 可编程电子徽章拆解与实战，用 PyBadge 做中文电子会牌
description: 跟着 PyBadge 正反面实拍认识电子会牌，在浏览器里制作两页中文工牌，用 CircuitPython 实现按键换页，再拆解社区 AI Passport 的电阻按键与 Badger 2040 的电子纸刷新。
-->

## 19.1 散会了，胸前这块板还能做什么？

先看看那两颗按键旁边写了什么。A 选姓名，B 选项目。要是你正看着项目页，再按一次 B，屏幕当然可以纹丝不动。可要是 B 键刚好接触不良，你看到的也是同一个画面。咱们就来做这样一枚会牌，顺便想办法分清这两种情况。

如果你刷到过有人把比赛发的电子徽章改成[随身音乐盒](https://forum.trae.cn/t/topic/179889)，那块板就是这里要拆解的 AI Passport。社区还有人用[彩屏做会场名片](https://learn.adafruit.com/pybadger-event-badge)，用[电子纸做断电后仍能看的胸牌](https://learn.pimoroni.com/article/getting-started-with-badger-2040)。挑哪一块，先看你希望它做什么。

| 手头的板子 | 值得拆开看的一处设计 | 本章可以跟着做什么 |
|---|---|---|
| Adafruit PyBadge 标准版 | 八个按键只用三根信号线读回来 | [做中文会牌](#badge-lab)，再把程序复制到实物上 |
| FoloToy AI Passport | 三颗按键共用一个模拟输入 | [按键分压实验](#badge-adc)，沿着 ESP32-C3 的源码找出判断条件 |
| Pimoroni Badger 2040 | 画面更新得少，处理器就可以多睡一会儿 | [读名牌程序](#ch19-8)，试着改长名字，找出哪一行真的刷了屏 |

**这三种板子不用都买。** 接下来的上板步骤只适用于第一行的 PyBadge。它已经把屏幕和按键接好了。没板子也可以做完两次网页实验、导出自己的作品，在电脑上给两张图找一次错。如果你正在用活动发的会牌，先留下原来的程序和资料，确认能不能恢复，别急着改写。

咱们说的「工牌」只展示你愿意公开的内容。见面时，对方用眼睛就能读。不要放门禁凭据、工号、手机号或只有团队内部才能看的地址。

## 19.2 先给自己做一张

点 **A**，写一个别人能叫出口的昵称。点 **B**，写下你正在做的东西。最后一行给对方留个开口的机会。「来聊聊电子围栏」就比「项目负责人」更容易接上话。

<div id="badge-lab"></div>

试着把姓名页的「小白」换成自己的昵称。按板子右侧的 **B、B、A**，看屏幕下方那行以 `PAGE` 开头的字。第一次 B 换成项目页，第二次 B 还在项目页，A 又回到你刚写的名字。网页按键旁边的黄色只用来提示当前页，实物按键不会跟着变色。

### 留意那句「仍在本页」

从姓名页开始，按一下 B，屏幕下方会出现 `PAGE /project.bmp`。再按一次 B。那行字还在，可旁边已经写着「仍在本页，没有新日志」。原来，`PAGE` 记的是换页。屏幕下方留下的那行字，还是第一次按 B 时写的。

试着只改项目页，把第一行换成「桌面指针」。按 A，确认姓名没变，再按 B，看刚才的新字还在不在。这样，咱们在网页里就做完了两项检查。两页各自记得自己写了什么，而且同一个键按两次也不会翻回去。

点「下载会牌 ZIP」，在电脑上解压 `bichon-badge.zip`。先分别打开两张图，看看名字和项目有没有写反。为什么要在这一步检查中文？板子显示的是已经画好的图片，每一笔都在里面。电脑导出的图上如果已经是方块，板子也只能照着画方块。换一台能显示这些字的电脑重新导出，再检查一次。

| 文件 | 先检查什么 | 最后放在哪里 |
|---|---|---|
| `name.bmp` | 有你的名字，旁边没有多余的后缀 | 板子上的 `CIRCUITPY` 根目录 |
| `project.bmp` | 能读出项目名称，画面和第一张不同 | 同上 |
| `code.py` | 用文本编辑器打开，能找到两张图的文件名 | 同上，最后复制它 |
| `LICENSE.txt` | 程序和会牌模板的 MIT 许可 | 跟着电脑上的原件保存，分享程序时一起带上 |

网页会当场重画预览。真板上的图要等你重新导出并复制过去才会变。以后只换名字，重新导出，把新的 `name.bmp` 换上去就行。

## 19.3 按一下 B，信号走了哪条路？

拿到板子，先别通电。把屏幕朝向自己，找到右边斜着排的两颗白色按键。看清楚哪颗是 B，再像翻书一样把板子翻到背面，保持 USB 口朝上。点下面的「实际使用图」，试着在背面找出运行程序的芯片。

<figure class="fig fig-pair-fig" id="scene-badge">
<div class="pair">
<div class="pair-pane abstract">
<span class="pair-tag">信号路径</span>
<svg viewBox="0 0 570 228" role="img" aria-label="八个按键接入移位寄存器，主控用时钟和锁存信号控制读取，数据回到主控，主控从外置闪存读图，通过 SPI 驱动屏幕。">
<defs><marker id="badgearrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#145c6d"/></marker></defs>
<g stroke="#145c6d" stroke-width="1.6" fill="#e5f0ef">
<rect x="12" y="40" width="83" height="63" rx="6"/><rect x="135" y="40" width="110" height="63" rx="6"/>
<rect x="349" y="27" width="101" height="88" rx="6" fill="#d7e8fc"/>
<rect x="490" y="40" width="70" height="63" rx="6"/>
<rect x="286" y="165" width="227" height="48" rx="6" fill="#fff2d9" stroke="#95612e"/>
</g>
<g fill="none" stroke="#145c6d" stroke-width="2" marker-end="url(#badgearrow)">
<path d="M95 72H133"/><path d="M349 47H247"/><path d="M349 74H247"/><path d="M245 96H347" class="anim-flow"/><path d="M450 72H488"/><path d="M382 115V163"/><path d="M418 165V117" class="anim-flow"/>
</g>
<g text-anchor="middle">
<text x="53" y="68" class="big lb">8 个按键</text><text x="53" y="87">按下 B</text>
<text x="190" y="68" class="big lb">移位寄存器</text><text x="190" y="87">先存，再逐位读</text>
<text x="297" y="40">锁存 LATCH</text><text x="297" y="67">时钟 CLOCK</text><text x="297" y="114">数据 OUT</text>
<text x="399" y="55" class="big lb">主控</text><text x="399" y="76">SAMD51</text><text x="399" y="97" class="mono">code.py</text>
<text x="470" y="63" class="mono">SPI</text><text x="525" y="68" class="big lb">彩屏</text><text x="525" y="87">160×128</text>
<text x="351" y="145">读请求</text><text x="449" y="145">像素</text>
<text x="399" y="185" class="big lb">2 MB 外置 Flash</text><text class="mono" x="399" y="201">name.bmp  /  project.bmp</text>
</g>
<text x="14" y="154" class="lb acc">试着用手指沿箭头走一遍</text>
<text x="14" y="177">按键的数据先到主控。</text><text x="14" y="198">屏幕收到的已经是要画的像素。</text>
</svg>
</div>
<div class="pair-pane concrete">
<span class="pair-tag">形象对照图</span>
<svg viewBox="0 0 570 180" role="img" aria-label="把八个按键想成一排信箱，只有 B 有信。锁存拍下同一时刻的状态，逐一读出，B 对应 0 号位置，A 对应 1 号。">
<text x="17" y="22" class="big lb">给一排信箱拍张照，只有 B 里有信</text>
<g fill="#edf1f3" stroke="#7894a1" stroke-width="1.5">
<rect x="17" y="40" width="56" height="57" rx="6"/><rect x="85" y="40" width="56" height="57" rx="6"/><rect x="153" y="40" width="56" height="57" rx="6"/><rect x="221" y="40" width="56" height="57" rx="6"/>
<rect x="289" y="40" width="56" height="57" rx="6"/><rect x="357" y="40" width="56" height="57" rx="6"/><rect x="425" y="40" width="56" height="57" rx="6"/><rect x="493" y="40" width="56" height="57" rx="6" fill="#ffdd88" stroke="#946329"/>
<path d="M30 78h30M98 78h30M166 78h30M234 78h30M302 78h30M370 78h30M438 78h30" stroke-width="4"/>
<path d="M505 66h32v22h-32zM505 66l16 13 16-13" fill="white" stroke="#946329"/>
</g>
<g text-anchor="middle" class="lb"><text x="45" y="60">左</text><text x="113" y="60">上</text><text x="181" y="60">下</text><text x="249" y="60">右</text><text x="317" y="60">选择</text><text x="385" y="60">开始</text><text x="453" y="60">A</text><text x="521" y="60">B</text>
<text x="45" y="118">7</text><text x="113" y="118">6</text><text x="181" y="118">5</text><text x="249" y="118">4</text><text x="317" y="118">3</text><text x="385" y="118">2</text><text x="453" y="118">1</text><text x="521" y="118">0</text></g>
<path d="M521 125v21h-58l8-6m-8 6 8 6" stroke="#145c6d" fill="none" stroke-width="2"/>
<text x="17" y="153" class="big acc lb">程序读到 0 号键按下，查表找到 project.bmp</text>
</svg>
</div>
<!--scene:badgefront,badgeback-->
</div>
<figcaption>切换「抽象图」「形象图」「实际使用图」。信箱下面的数字是本章程序拿到的按键编号。图里省去了供电、地和屏幕的控制线。</figcaption>
</figure>

如果把八颗键各接到一根输入脚，主控就得留出八根脚。PyBadge 在按键和主控之间加了一颗**移位寄存器**。翻到背面的实拍图，顺着顶边往右看，靠近右上角安装孔的那颗两侧带细脚的黑色芯片就是它。

把八个按键想成一排信箱。主控先发个锁存信号，记下同一瞬间哪几个信箱有信。接着用时钟打拍子，沿一根数据线把刚才的状态一位位读回来。这样只要一根锁存线、一根时钟线和一根数据线。把[按键编号表](https://learn.adafruit.com/pybadge-conference-badge-multi-language-unicode-fonts/pybadge-buttons)和[板子上的引脚名](https://github.com/adafruit/circuitpython/blob/10.2.1/ports/atmel-samd/boards/pybadge/pins.c#L62-L64)放在一起看，就能分清两套数字。

- `board.BUTTON_OUT` 是数据线。它接到主控的 PB30，八个键都从这儿读。打开[开源硬件设计文件](https://github.com/adafruit/Adafruit-PyBadge-PCB)，在原理图里找同名信号，就能从移位寄存器一路追到主控。
- `event.key_number` 是这次发生变化的键。B 对应 0，A 对应 1。这里的 0 跟前面 ESP32 上的 GPIO0 没有关系。

主控选好图片，再用 [SPI](ch7.html) 把像素送到屏幕。想从图走到代码，打开[这块板的屏幕初始化文件](https://github.com/adafruit/circuitpython/blob/10.2.1/ports/atmel-samd/boards/pybadge/board.c)，搜 `busio_spi_construct`，再往下找屏幕的宽和高。厂商已经替我们写好了这段代码，待会儿只要用 `board.DISPLAY`。

### 两张图需要多少地方？

先用手指沿着屏幕上边从左划到右，想象一路数过 160 个小点。这样的横排从上到下一共有 128 排，算起来是 `160 × 128 = 20,480` 个像素。这里把红、绿、蓝各放进一个字节，一个像素占 3 字节。BMP 每行要补齐到 4 字节的整数倍。刚好 `160 × 3 = 480`，每行都不用补。加上开头的 54 字节，每张就是 **61,494 字节**，两张一共 122,988 字节。你可以在电脑上看文件属性，找「大小」这一行，别看「占用空间」。

[板上的主控](https://learn.adafruit.com/adafruit-pybadge/pinouts)只有 192 KB 的运行内存（RAM），里面还得放解释器和程序运行时的数据。咱们把图片留在 2 MB 的外置闪存（Flash）里。`OnDiskBitmap` 先打开文件，需要画到哪里，再去读对应的像素。切页时偶尔能看出画面在刷新，这是拿读取时间换内存。文件的 24 位颜色和屏幕实际显示的颜色也可能有细微差别。

## 19.4 电脑上先抓一次错

打开[本章配套项目](https://github.com/2winter-dev/hardware-for-software-engineers/tree/main/projects/conference-badge)。如果下载了全书离线包，在 `projects/conference-badge/` 里能找到同一份文件。这里有一套现成的示例。留着它，另外建一个练习文件夹，把刚才网页导出的文件解压到里面。

有 Python 3.9 或更新版本的话，在配套项目目录打开终端，先检查自带的示例，再检查你自己的。第二条命令里的路径换成你的练习文件夹。Windows 也可以把 `python3` 换成 `py -3`。

```sh
python3 check_badge.py
python3 check_badge.py "你的练习文件夹"
```

每次应该看到三行 `PASS`。前两行分别检查文件大小、宽高和编码，第三行比较两张图的像素。**让检查失败一次**。只在练习文件夹里，把 `project.bmp` 暂时移出去，复制一份 `name.bmp`，给副本改名 `project.bmp`。再跑第二条命令。

这回前两行照样通过，最后一行却报 `FAIL`。设想把这两张图放上板子，从姓名页按 B，程序确实换了文件，眼睛能看出来吗？把原来的项目图放回去，确认三行重新通过。没有 Python，也可以把两张图并排打开，检查方向、字形和内容。

### 看懂了检查结果，再决定动哪个文件

| 看到的结果 | 到哪儿找原因 | 改完怎样确认 |
|---|---|---|
| 找不到 `name.bmp` | 打开解压后的文件夹，看图片是不是还隔着一层目录 | 传给脚本的是直接包含两张图的那个文件夹 |
| 提示缺少 BM 文件头 | 是不是只把一张 PNG 的后缀改成了 bmp？ | 用网页重新导出，先核对前两行 PASS |
| 两个文件都通过，最后说像素完全一样 | 打开两张图，看是否把同一页复制了两次 | 只换掉重复的那一张，再看第三行 |
| 三行都通过，字却显示成了方块 | 检查导出时的预览，再打开生成的 BMP | 看到正确的字形才继续。检查程序不会认字 |

**没买会牌，能先跑一下换页程序吗？**

拿两张纸片，一张写姓名，一张写项目。开机先放姓名页。每听到一次「按下」，A 选姓名，B 选项目。已经在最上面的那页就别再拿一次。试试依次按 A、B、B、A，把开机那次也算上，你一共摆了几次纸片？

回到配套项目 `projects/conference-badge`，确认能看到 `test_badge.py` 和 `code.py`。网页导出的压缩包里没有测试文件。运行下面这行。

```sh
python3 -m unittest -v test_badge.ButtonTests
```

测试会给 `code.py` 临时配上模拟的按键和屏幕，在电脑上执行同一段换页代码。直接用电脑的 Python 打开 `code.py` 则可能连 `board` 模块都找不到。

- `test_empty_queue_repeat_release_and_other_buttons` 会按刚才的顺序操作，还夹进了松手、没按键和按方向键的情况。打开 `test_badge.py` 找到这个名字。`(0, True)` 代表按下 B，`(0, False)` 代表松开 B。跟着这串动作再摆一遍，应该只有**姓名、项目、姓名**三次。测试会把程序打印的页名和交给模拟屏幕的页面各核对一遍。
- `test_wrong_size_prevents_display` 假装第一张图有 320 像素宽。程序应该在显示任何一页之前停下来，指出 `/name.bmp` 尺寸不对。它真的拦下了这张图，这项测试才会通过。

终端会显示两个 `ok` 和最后的 `OK`。换页日志已经被测试收起来核对了，所以看不到逐行的 `PAGE`。你自己画的那两张图仍要交给前面的 `check_badge.py` 检查。暂时没有实物的话，可以直接读第 19.6 节，对照纸片找出第二次按 B 时跳过了哪几行。

## 19.5 一根 USB 线，把名字送上屏幕

准备一块可以改写的 [Adafruit PyBadge 标准版 #4200](https://www.adafruit.com/product/4200)、一根能传数据的 Micro USB 线和一台电脑。按[型号对照表](https://learn.adafruit.com/adafruit-pybadge/which-board)核对实物。先摆在干燥、绝缘的桌面上，只用 USB 供电。这个版本是桌面演示，拔线后液晶屏会熄灭。做成能戴着走的版本还需要合适的供电、外壳和固定方式。

:::warn 先留下回来的路
如果是借来的板子、单位工牌，或者里面还有需要保留的活动程序，先停在网页这一步。写入新固件可能覆盖原程序。确认有权改写、备份了文件、拿得到原固件和恢复步骤，再操作自己的实验板。这里不接锂电池，也不改充电电路。
:::

### 认清两个盘，文件就不会放错

先认两个盘名。`BADGEBOOT` 用来装运行环境，`CIRCUITPY` 用来放你自己的程序和图片。同一块板在不同阶段会显示不同的盘名，不用等两个盘一起出现。

把开关拨到 ON，插上 USB。如果电脑已经出现 `CIRCUITPY`，先把里面的文件完整备份到电脑。用文本编辑器打开 `boot_out.txt`，读第一行的 CircuitPython 版本和板名。已经是 PyBadge，版本是本章核对过的 11.0.1 或 10.2.1，就直接去下一小节。

如果还没装，先打开 [PyBadge 的固件下载页](https://circuitpython.org/board/pybadge/)。确认页面标题是 PyBadge，下载适用的 CircuitPython `.uf2` 文件到电脑。第一次做可以选 11.0.1，下载页若已更新，可从旧版本入口找对应版本。这里装的是能在板子上执行 Python 的运行环境。

1. 对照[官方安装照片](https://learn.adafruit.com/adafruit-pybadge/installing-circuitpython)，快速按两下背面的 RESET。等板子显示引导画面，电脑通常会出现名为 `BADGEBOOT` 的盘。
2. 这个盘收的是固件。先看 `INFO_UF2.TXT`，对照[引导器说明](https://learn.adafruit.com/adafruit-pybadge/updating-the-bootloader)核对型号。对不上就停下来。确认后把刚下载的 `.uf2` 拖进引导盘，等待写完，过程中不要拔线。
3. 引导盘消失，接着出现 `CIRCUITPY`。打开 `boot_out.txt` 核对安装结果。这个盘才收你的名牌图片和脚本。

### 放好三份文件，看看第一屏

把原有程序备份好，先复制 `name.bmp` 和 `project.bmp`，最后放 `code.py`。三个文件都放在打开 `CIRCUITPY` 就能看到的那一层。别把整个文件夹拖进去，也别把 ZIP 当成程序。保留原有的系统文件。文件写入可能触发自动重载，所以让程序最后到。

```text
CIRCUITPY/
    boot_out.txt      ← 板子提供，读它确认版本
    name.bmp          ← 第一次开机就显示
    project.bmp       ← 按 B 时显示
    code.py           ← 在板子上运行
```

等文件写入结束，按[官方保存说明](https://learn.adafruit.com/adafruit-pybadge/creating-and-editing-code)同步或安全弹出磁盘，暂时留着 USB 线供电。看见姓名页后，按住 B 约半秒再松手，停一会儿再按一次，最后按 A。这里每隔约 0.1 秒扫描一次按键，太快的一碰可能正好落在两次扫描之间。

## 19.6 第二次按 B，程序走到哪一行？

打开电脑上的 [code.py](https://github.com/2winter-dev/hardware-for-software-engineers/blob/main/projects/conference-badge/code.py)。从 `make_page` 看起。它把一张图放进一个显示组，可以把组想成一页画布。程序启动时两页都建好，`active` 记着当前是哪页。下面几行是主循环里负责换页的部分。

```python
key = event.key_number
if event.pressed and key in pages and key != active:
    active = key
    board.DISPLAY.root_group = pages[active]
    print("PAGE", files[active])
```

还记得 B 对应 0，A 对应 1 吗？开机时 `active` 是 1。第一次按 B，`key` 是 0，`key != active` 成立，于是 `active` 改成 0，屏幕换到项目页，最后打印一行 `PAGE`。

第二次按 B，就算按键被读到了，`key` 和 `active` 也都是 0。最后一个条件没通过，下面三行都跳过了。松手时，第一个条件 `event.pressed` 就过不了。换成左方向键，中间的 `key in pages` 又过不了，因为程序只给 A 和 B 分配了页面。

对照[串口控制台图解](https://learn.adafruit.com/adafruit-pybadge/kattni-connecting-to-the-serial-console)，打开这块板的 USB 串口。进入控制台后先别按 Ctrl+C，它会中断正在运行的程序。按 A 确认屏幕回到了名字，记住日志最后一行的位置，再试一次。

| 你的动作 | 预期看到的画面 | 新增的串口记录 |
|---|---|---|
| 按 B，松开 | 项目 | `PAGE /project.bmp` |
| 再按 B，松开 | 还是项目 | 没有新的 PAGE |
| 按左方向键 | 还是项目 | 没有新的 PAGE |
| 按 A，松开 | 姓名 | `PAGE /name.bmp` |

**没有新增 PAGE，能证明没按到吗？** 还不能。打印发生在判断之后。做个小改动，在练习副本里找到 `key = event.key_number`，紧接着加下面这一行。让 `print` 和 `key` 左边对齐，保留原来的换页判断。

```python
print("KEY", key, "DOWN" if event.pressed else "UP")
```

保存，把改过的 `code.py` 放回板上。等姓名出现，再慢慢按两次 B，每次都松开。下面是按代码推出来的预期记录，试着在自己的日志里圈出哪一行只出现过一次。

```text
KEY 0 DOWN
PAGE /project.bmp
KEY 0 UP
KEY 0 DOWN
KEY 0 UP
```

看第二个 `KEY 0 DOWN`，它说明程序又收到了一次按下事件。往下直接就是 `KEY 0 UP`，中间没有新的 `PAGE`，这回程序保留了原来那一页。现在就能回答开头的问题了。要是手里的实物连第二个 `DOWN` 都没打出来，就得回头查按键了。至于图片上的名字有没有画对，仍然得亲眼看屏幕。

### 把会牌改成展台工牌

展台上没人按键时，你可能希望先展示项目。找到启动时的 `active = A`，把它改成 `active = B`，只改这一行。重新保存脚本后，预计第一屏变成项目，第一次按 B 不换页，按 A 还能介绍自己。想恢复原样，把最初下载的 `code.py` 复制回去。网页预览始终按出厂示例演示，改过的程序以板上的结果为准。

**还没买板子？** 在电脑上复制一份完整的 `conference-badge` 项目，只改副本里 `code.py` 的 `active = A`，把 A 换成 B。回到副本目录，再跑第 19.4 节的 `python3 -m unittest -v test_badge.ButtonTests`。这次有一项失败，找到 `First differing element 0`，它指的是开机显示的第一页。

拿起纸片重走一遍。开机是项目，按 A 切到姓名，按 B 回到项目，再按 B 保持原样，最后按 A 回到姓名。一共摆了四次。测试还在等原先的「姓名、项目、姓名」三次。改回 A，确认测试重新通过。若决定保留新功能，就得把测试里预期的页名和模拟屏幕显示的顺序一起更新，再核对哪些页面被重复使用了。

### 卡在这里，下一步查什么

| 现象 | 先拿到一条证据 | 接着怎么做 |
|---|---|---|
| 屏幕亮，电脑没新盘 | 换一根确认传过文件的数据线，直接接电脑 | 核对板上原来运行的程序。只有进入引导或文件盘模式，才会看到相应盘符 |
| 只见引导盘 | 打开 `INFO_UF2.TXT` 核对板名 | 按 19.5 安装对应的 UF2。不要格式化磁盘 |
| 一开机就报错，姓名也不见了 | 读报错最后一行，再找前面的 `OPEN` 文件名 | 两张图启动时都会打开。查项目页有无漏复制、文件夹多套一层或文件名多了后缀 |
| 按 B 没换页 | 加上 `KEY` 日志，分开看按下和松开 | 没事件就慢按并对照键位。有 `PAGE` 却看起来一样，先把板上的两张图复制回电脑比较 |
| 找不到某个模块或属性 | 记下原始报错、`boot_out.txt` 和文件名 | 对照[示例环境](https://github.com/2winter-dev/hardware-for-software-engineers/tree/main/projects/conference-badge)。别在电脑上用普通 Python 跑 `code.py` |

## 19.7 拆另一块会牌，三个键为什么只用一根线？

回到开头的 [FoloToy AI Passport](https://github.com/FoloToy/ai-passport)。这是一块 ESP32-C3 会牌，竖屏有 240 × 320 个像素。它的上、下、确定三个键共用 GPIO0。要是只读高和低，三个键再加上松开，共四种状态，怎么分得清？

打开这版[板级引脚表](https://github.com/FoloToy/ai-passport/blob/155ab185987b006487be8140b56cdb06755f90ce/components/bsp/include/bsp_pins.h#L37-L81)，搜 `BSP_BTN_MV_TABLE`。在它上面能找到一只 10 kΩ 的上拉电阻。按不同的键，另一边接到地的电阻就不一样。还记得[第 2 章两只电阻共用的那个孔](ch2.html#scene-series)吗？这里就在同样的位置读电压。

<section id="badge-adc" aria-label="试试 AI Passport 的三个按键">按「下」时，10 kΩ 和 1 kΩ 分压，GPIO0 约为 300 mV。开启 JavaScript 可以试另外两个键。</section>

先点「下」。上面 10 kΩ，下面 1 kΩ，下面这只分到总电压的十一分之一，约 300 mV。点「确定」，下面换成 2.2 kΩ，读数涨到约 595 mV。程序用 ADC 把电压变成数字，这样一根信号线就能区分几种动作。图里每次只按一颗键，只算标称值。

接着点 **446 mV**，再点 **447 mV**。电压只差 1 mV，为什么候选键变了？打开[按键驱动](https://github.com/FoloToy/ai-passport/blob/155ab185987b006487be8140b56cdb06755f90ce/components/bsp/src/bsp_button.c#L55-L85)，先读 `window_of()`，再读 `decoder_feed()`。

1. 前者先分档。从 150 mV 起，低于 447 mV 都算「下」。恰好等于 447 mV 就算「确定」。图里的滑块演示到这一步。
2. 后者记下候选键出现的时间。从空闲开始，新候选要稳定至少 40 ms 才确认。若已经按住一个键，这版源码给变化留了 120 ms。只在边界闪了一下的读数，未必能变成一次真正的按键。
3. 最后在[应用示例](https://github.com/FoloToy/ai-passport/blob/155ab185987b006487be8140b56cdb06755f90ce/main/demo_button.c#L72)里找 `demo_button_key`，看程序拿到按键事件后做了什么。想改界面，先找这里，保留已经能认键的驱动。

这就是两种会牌的区别。PyBadge 给八颗键各留一个位置，可以记录同一瞬间好几颗键的状态。AI Passport 用电压区分三个键，省了信号线。假如同时按下两个键，两条接地支路会并联，不能靠这四档还原所有组合。上面的阻值和门限只针对这里引用的硬件和代码版本，别照搬到第 11 章的开发板。

## 19.8 只想挂一天名字，电子纸怎么做？

如果想一直把名字展示给别人看，隔几小时才换一次，看看 [Badger 2040](https://learn.pimoroni.com/article/getting-started-with-badger-2040)。电子纸靠环境光看清字，画好一页，掉电后画面也能留下来。把写着联系方式的会牌借给别人之前，记得先刷成一张不含个人信息的画面。

这次只改一行资料。没有实物也可以把下面两个文件并排打开，跟着程序走一遍。

1. 在 [badge.txt](https://github.com/pimoroni/badger2040/blob/f2b3dbc61e8c92376217c06045ec11a8aff1df8c/badger_os/badges/badge.txt#L2) 的副本里，把第二行改成 `Bo`，再试 `Bichon Workshop`。先用英文，排除字库缺字的干扰。
2. 在 [badge.py](https://github.com/pimoroni/badger2040/blob/f2b3dbc61e8c92376217c06045ec11a8aff1df8c/badger_os/examples/badge.py#L56-L176) 里搜 `draw_badge`，找到 `measure_text`。程序量排版后的宽度，名字放不下就试小一号的字。你在网页编辑器里输入长名字时，也做了这件事。
3. 找到 `display.update()`。前面一直在准备画面，到这里才让电子纸刷新。接着找 `display.halt()`，看看画完以后板子怎么等待下一次操作。手头恰好有相同版本的 Badger 2040 和 BadgerOS，就先备份原来的资料文件，按指南替换第二行，重新打开名牌应用，比较两次字号。

它用的是 MicroPython 和 BadgerOS。咱们给 PyBadge 做的 ZIP 不能直接放上去。现在再选一次，想随手翻页，还是希望关掉电源名字也留着？这次你已经能说出这两种需求分别适合哪种屏幕。

## 本章小结

给朋友演示时，可以让他拿着会牌按 B，自己看串口。一个人报看到的画面，另一个人报收到的事件。两边说的不一样，沿着「按键、选页、文件、屏幕」往回找。把板型、固件版本、两张样图和预期日志一起交给下一位同学，他就能重做你的实验。

本章用浏览器验证了编辑与导出，用电脑上的模拟按键检查了换页程序。书里的串口记录是预期结果，实物写入、按键手感、屏幕刷新和佩戴续航还没有实测。

**练习 19-1**　从姓名页开始，按 B 后收到了 `KEY 0 DOWN` 和 `PAGE /project.bmp`，画面却还是你的名字。再按 B 只有 `KEY 0 DOWN` 和 `KEY 0 UP`。先查按键，还是先查图片？怎样只改一处就验证自己的猜想？（参考答案见附录 C。）
