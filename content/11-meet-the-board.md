<!--meta
updated: 2026-12-31
change: 增加两块开发板的实拍对照，沿着 USB 插座找主控和串口。
part: III
num: 11
title: 认识一块开发板
subtitle: ESP32-DevKitC V4 的第一段程序
lead: 插上 USB，板上的红灯亮了。可你还没写程序，它怎么就亮了？那是电源灯。想知道自己写的程序有没有跑起来，先让板子向电脑打声招呼，每秒报一个数。等数字动起来，再接回第 9 章的红灯，看看它能不能跟着报数一起闪。
goals: 对着板型与排针表找到 IO18、IO21、IO22 | 认出启动脚、输入专用脚与闪存引脚 | 完成 Arduino-ESP32 安装、编译和上传 | 用串口计数和外接灯验证自己的程序
seo_title: ESP32-DevKitC V4 入门与 Arduino 点灯
description: 认清经典 ESP32 开发板的排针和 GPIO 编号，在 Arduino IDE 里配置板卡并上传第一段程序。用串口计数和外接 LED 检查程序是否真的运行。
-->

## 11.1 先认板型，再认排针

先把手里的板子和下图比一比。让元件面朝自己，USB 口朝下，数一数左右两排各有多少根针。本章用的是乐鑫 **ESP32-DevKitC V4**，两侧各 19 针，金属罩上能读到经典 ESP32-WROOM-32 系列的型号。手里如果是 30 针的板子，或是 C3、S3，先找它自己的排针表，位置和默认引脚可能都不同。

<figure class="fig">
<svg viewBox="0 0 660 464" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ESP32-DevKitC V4 正面排针定位图，Micro-USB 向下。左排第一脚 3V3，右排第 1、7 脚 GND，第 3 脚 IO22，第 6 脚 IO21，第 9 脚 IO18。">
<text x="205" y="22" class="lb" text-anchor="end">J2</text><text x="455" y="22" class="lb">J3</text>
<rect x="214" y="30" width="232" height="393" rx="8" fill="#203538" stroke="#151515"/>
<rect x="255" y="19" width="150" height="60" fill="#24474b" rx="2"/>
<path d="M265 52V34H282V52H299V34H316V52H333V34H350V52H367V34H384V52H395" stroke="#d3ad48" stroke-width="2.5" fill="none"/>
<text x="330" y="69" text-anchor="middle" class="tiny wht">2.4 GHz 天线</text>
<rect x="255" y="79" width="150" height="128" fill="#e0ddd6" rx="3"/>
<text x="330" y="118" text-anchor="middle" class="lb">ESP32-WROOM-32</text>
<text x="330" y="146" text-anchor="middle" class="sml">芯片 · Flash · 晶振</text>
<text x="330" y="187" text-anchor="middle" class="tiny mut">模组屏蔽罩</text>
<rect x="248" y="249" width="64" height="39" rx="3" fill="#151515" stroke="#9dafac"/>
<rect x="334" y="245" width="76" height="48" rx="3" fill="#151515" stroke="#9dafac"/>
<text x="280" y="273" text-anchor="middle" class="wht sml">稳压器</text><text x="372" y="273" text-anchor="middle" class="wht sml">USB 转串口</text>
<circle cx="271" cy="318" r="5" fill="#ef7d6d"/><text x="286" y="322" class="sml wht">5 V 电源指示灯</text>
<rect x="247" y="359" width="44" height="28" fill="#e0ddd6" rx="4"/><text x="269" y="377" class="sml lb" text-anchor="middle">EN</text>
<rect x="368" y="359" width="44" height="28" fill="#e0ddd6" rx="4"/><text x="390" y="377" class="sml lb" text-anchor="middle">BOOT</text>
<rect x="300" y="389" width="60" height="43" fill="#c9c6bd" stroke="#151515" rx="4"/>
<text x="330" y="452" class="lb" text-anchor="middle">Micro-USB</text>
<circle cx="228" cy="48" r="4" fill="#0c5563" stroke="#fbfaf6"/><text x="205" y="52" text-anchor="end" class="mono acc lb">3V3</text>
<text x="75" y="52" class="sml acc">传感器电源</text>
<circle cx="432" cy="48" r="4" fill="#0c5563" stroke="#fbfaf6"/><text x="455" y="52" text-anchor="start" class="mono acc lb">GND</text>
<text x="501" y="52" class="sml acc">地</text>
<circle cx="228" cy="67" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="205" y="71" text-anchor="end" class="mono mut">EN</text>
<circle cx="432" cy="67" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="455" y="71" text-anchor="start" class="mono mut">IO23</text>
<circle cx="228" cy="86" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="205" y="90" text-anchor="end" class="mono mut">VP</text>
<circle cx="432" cy="86" r="4" fill="#0c5563" stroke="#fbfaf6"/><text x="455" y="90" text-anchor="start" class="mono acc lb">IO22</text>
<text x="501" y="90" class="sml acc">SCL</text>
<circle cx="228" cy="105" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="205" y="109" text-anchor="end" class="mono mut">VN</text>
<circle cx="432" cy="105" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="455" y="109" text-anchor="start" class="mono mut">TX</text>
<circle cx="228" cy="124" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="205" y="128" text-anchor="end" class="mono mut">IO34</text>
<circle cx="432" cy="124" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="455" y="128" text-anchor="start" class="mono mut">RX</text>
<circle cx="228" cy="143" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="205" y="147" text-anchor="end" class="mono mut">IO35</text>
<circle cx="432" cy="143" r="4" fill="#0c5563" stroke="#fbfaf6"/><text x="455" y="147" text-anchor="start" class="mono acc lb">IO21</text>
<text x="501" y="147" class="sml acc">SDA</text>
<circle cx="228" cy="162" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="205" y="166" text-anchor="end" class="mono mut">IO32</text>
<circle cx="432" cy="162" r="4" fill="#0c5563" stroke="#fbfaf6"/><text x="455" y="166" text-anchor="start" class="mono acc lb">GND</text>
<text x="501" y="166" class="sml acc">地</text>
<circle cx="228" cy="181" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="205" y="185" text-anchor="end" class="mono mut">IO33</text>
<circle cx="432" cy="181" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="455" y="185" text-anchor="start" class="mono mut">IO19</text>
<circle cx="228" cy="200" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="205" y="204" text-anchor="end" class="mono mut">IO25</text>
<circle cx="432" cy="200" r="4" fill="#0c5563" stroke="#fbfaf6"/><text x="455" y="204" text-anchor="start" class="mono acc lb">IO18</text>
<text x="501" y="204" class="sml acc">点灯 / 舵机</text>
<circle cx="228" cy="219" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="205" y="223" text-anchor="end" class="mono mut">IO26</text>
<circle cx="432" cy="219" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="455" y="223" text-anchor="start" class="mono mut">IO5</text>
<circle cx="228" cy="238" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="205" y="242" text-anchor="end" class="mono mut">IO27</text>
<circle cx="432" cy="238" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="455" y="242" text-anchor="start" class="mono mut">IO17</text>
<circle cx="228" cy="257" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="205" y="261" text-anchor="end" class="mono mut">IO14</text>
<circle cx="432" cy="257" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="455" y="261" text-anchor="start" class="mono mut">IO16</text>
<circle cx="228" cy="276" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="205" y="280" text-anchor="end" class="mono mut">IO12</text>
<circle cx="432" cy="276" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="455" y="280" text-anchor="start" class="mono mut">IO4</text>
<circle cx="228" cy="295" r="4" fill="#0c5563" stroke="#fbfaf6"/><text x="205" y="299" text-anchor="end" class="mono acc lb">GND</text>
<text x="75" y="299" class="sml acc">地</text>
<circle cx="432" cy="295" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="455" y="299" text-anchor="start" class="mono mut">IO0</text>
<circle cx="228" cy="314" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="205" y="318" text-anchor="end" class="mono mut">IO13</text>
<circle cx="432" cy="314" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="455" y="318" text-anchor="start" class="mono mut">IO2</text>
<circle cx="228" cy="333" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="205" y="337" text-anchor="end" class="mono mut">D2</text>
<circle cx="432" cy="333" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="455" y="337" text-anchor="start" class="mono mut">IO15</text>
<circle cx="228" cy="352" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="205" y="356" text-anchor="end" class="mono mut">D3</text>
<circle cx="432" cy="352" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="455" y="356" text-anchor="start" class="mono mut">D1</text>
<circle cx="228" cy="371" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="205" y="375" text-anchor="end" class="mono mut">CMD</text>
<circle cx="432" cy="371" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="455" y="375" text-anchor="start" class="mono mut">D0</text>
<circle cx="228" cy="390" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="205" y="394" text-anchor="end" class="mono mut">5V</text>
<circle cx="432" cy="390" r="4" fill="#c9a227" stroke="#fbfaf6"/><text x="455" y="394" text-anchor="start" class="mono mut">CLK</text>
</svg>
<figcaption>正面排针按乐鑫 V4 用户指南排列，中央器件为功能示意。IO18 在右排 J3 的第 9 脚，代码里填 18。J3 第 18 脚标着 D0，它连着闪存。</figcaption>
</figure>

先认清手上的三样东西。整块能插 USB 的板子叫**开发板**。上半部有金属罩的那一小块叫**模组**，ESP32 芯片就在里面。两边一排排金属针叫**排针**，把模组和板上电路的接点引出来，方便你接跳线。

图上右边那排针叫 J3。拿张纸盖住右侧的注释，从天线一端往下数。第 1 脚是 GND（地），第 3 脚是 IO22，第 6 脚是 IO21，第 9 脚是 IO18。今天先找到 IO18，用它点灯。第 13 章会用 21、22 读距离，第 14 章再把 18 腾出来控制舵机。

### 数针之前，先看板上的小字

把开发板平放在绝缘桌面，找到金属罩上印的模组名，再看板边的小字。我们要找的是 **IO18**，有些板只写 **18**。手里拿着线也先别插，用笔在纸上画两列小点，标出 USB 口和天线。找出下面四行，再按反方向从板上每个标记读回纸上。

| 从天线端开始数 | 板边标记 | 后面接什么 |
|---|---|---|
| 左排第 1 脚 | 3V3 | 本章空着，第 13 章才给模块供电 |
| 右排第 1、7 脚 | GND | 本章拿其中一脚接 LED 回线 |
| 右排第 3、6 脚 | IO22、IO21 | 分别给时钟 SCL 和数据 SDA 预留 |
| 右排第 9 脚 | IO18 | 今天控制 LED，第 14 章改作舵机信号 |

**J3、9、18 各指什么？** 再看右排第 9 根针，旁边明明印着 IO18，写代码时该填几？J3 是这一整排的名字，9 是这根针在排里的位置。顺着它在板上的走线，就能找到芯片的第 18 号通用输入输出口（GPIO）。所以程序里写 `LED_PIN = 18`。如果从上面数到第 18 根针，旁边写的却是 D0，那根针接着闪存，别往上接灯。

从背面看，左右正好反过来。母头跳线套上排针后还会遮住板边的小字，插之前拍一张正面照。若自己的板子排针和图不同，请按[乐鑫的排针表与实物照片](https://docs.espressif.com/projects/esp-idf/en/release-v4.4/esp32/hw-reference/esp32/get-started-devkitc.html)先查清型号。

同一根 USB 线里，电和数据走两条路。电经过板上的稳压器，变成模组需要的 3.3 V。数据经过 USB 转串口芯片，送到 ESP32 的第一个串口 UART0。电脑从这里发去新程序，板子也能从这里发回消息。只带供电线芯的充电线照样能点亮电源灯，电脑却收不到板子的消息。

[把 ESP32 和 Uno R3 并排放好](museum.html?compare=esp32,uno#catalogue)。试着指出 USB 插座和主控分别在哪里，再看看哪一块板上有能直接插跳线的排母。最后把两块板的逻辑电平各写在一张便签上。接口能对上，电平也能对上吗？如果你的主控还是一颗[单独的芯片](museum-avr.html)，还可以看看[独立的 USB 转串口板](museum-serial.html)替它补上了哪段路。

## 11.2 引脚的三类硬约束

将来想把灯换到另一个脚，先拿这张表排除三个问题。复位时它会不会改变启动方式？它能不能向外输出？它是不是已经接给板上的其他器件了？今天只用 IO18，不必把整张表背下来。

Table: 经典 ESP32 选脚时先排除这些情况

| 类别 | 涉及 GPIO | 会遇到什么 |
|---|---|---|
| 启动配置脚（strapping） | 0、2、5、12、15 | 复位时电平会影响启动。GPIO12 在默认配置下被拉高可能使 3.3 V Flash 供电配置错误 |
| 只能输入 | 34–39，本板引出 34、35、36（VP）、39（VN） | 不能输出或点灯，也没有内部上下拉。接按键需外接偏置电阻 |
| 模组已占用 | 6–11 | 连接 Flash，丝印为 CLK、D0–D3、CMD。别接跳线 |

再查当前项目的占用。GPIO1 和 3 给上传与日志留着。GPIO21、22 留给 I2C。GPIO18 这次点灯，下次给舵机或 SPI 时要先断电移除 LED。GPIO16、17 在部分带 PSRAM 的模组上另有用途。详见[附录 B](appendix-b.html)。

## 11.3 板上的供电树

:::warn 一次只选一个供电入口
乐鑫规定这块板的 Micro-USB、5V 与 GND 排针、3V3 与 GND 排针三种输入互斥。本章只插 USB，移除桌面电源及电池的全部接线。裸模组的 3.3 V 电源脚不能直接接 5 V。
:::

板上的 3V3 可以在余量允许时给小传感器供电。估算一下，若线性稳压器输入 5 V、输出 3.3 V，增加 40 mA 负载，就多了约 `1.7 × 0.040 = 0.068 W` 发热。别忘了模组自身的电流、USB 供电能力与板子散热。舵机的动力电流走独立电源，单端信号需要共同的地参考，详见[第 14 章](ch14.html)。

## 11.4 上电之后发生了什么

第一次用这块板，先认清两个按钮。**按一下 EN 再松开**，板子会重新启动，程序从头跑一遍。这个动作叫复位。**正常运行时让 BOOT 保持松开**。待会儿上传程序，如果进度一直停在 Connecting，再按文末的排查步骤配合使用这两个按钮。

这两个按钮为什么不能随便互换？EN 拉低会让芯片停止运行，释放后重新启动。BOOT 按下会拉低 GPIO0。复位采样时若 GPIO0 为低，且 GPIO2 低或悬空，经典 ESP32 可以进入串口下载模式。烧录工具一般通过 USB 转串口芯片自动完成这套动作。

<figure class="fig">
<svg viewBox="0 0 660 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ESP32 启动流程">
  <defs><marker id="ah12" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#151515"/></marker></defs>
  <rect x="20" y="16" width="104" height="38" rx="3" fill="#0c5563"/>
  <text x="72" y="40" text-anchor="middle" class="sml wht lb">上电 / 复位</text>
  <line x1="124" y1="35" x2="154" y2="35" stroke="#151515" stroke-width="1.4" marker-end="url(#ah12)"/>
  <rect x="158" y="16" width="140" height="38" rx="3" fill="#fff" stroke="#151515"/>
  <text x="228" y="40" text-anchor="middle" class="sml">ROM 引导程序</text>
  <line x1="298" y1="35" x2="328" y2="35" stroke="#151515" stroke-width="1.4" marker-end="url(#ah12)"/>
  <rect x="332" y="16" width="160" height="38" rx="3" fill="#fff" stroke="#151515"/>
  <text x="412" y="40" text-anchor="middle" class="sml">读 strapping 脚电平</text>
  <line x1="492" y1="35" x2="518" y2="35" stroke="#151515" stroke-width="1.4" marker-end="url(#ah12)"/>
  <rect x="522" y="14" width="120" height="42" rx="3" fill="#e9f0ee" stroke="#0c5563"/>
  <text x="582" y="32" text-anchor="middle" class="sml acc lb">GPIO0 是高吗？</text>
  <text x="582" y="47" text-anchor="middle" class="tiny mut">上电瞬间采样</text>
  <path d="M582 56 L582 70 L120 70 L120 86" fill="none" stroke="#151515" stroke-width="1.4" marker-end="url(#ah12)"/>
  <text x="352" y="64" text-anchor="middle" class="tiny acc">是：正常启动</text>
  <path d="M642 35 L655 35 L655 130 L641 130" fill="none" stroke="#151515" stroke-width="1.4" marker-end="url(#ah12)"/>
  <text x="635" y="94" text-anchor="end" class="tiny wrn">否，且 GPIO2 低或悬空</text>
  <rect x="512" y="110" width="128" height="40" rx="3" fill="#f9ebe7" stroke="#a62d1d"/>
  <text x="576" y="127" text-anchor="middle" class="sml wrn lb">下载模式</text>
  <text x="576" y="142" text-anchor="middle" class="tiny mut">等电脑通过 USB 烧录</text>
  <rect x="20" y="90" width="180" height="40" rx="3" fill="#fff" stroke="#151515"/>
  <text x="110" y="108" text-anchor="middle" class="sml">bootloader → 分区表</text>
  <text x="110" y="122" text-anchor="middle" class="tiny mut">→ 应用固件</text>
  <line x1="200" y1="110" x2="228" y2="110" stroke="#151515" stroke-width="1.4" marker-end="url(#ah12)"/>
  <rect x="232" y="90" width="150" height="40" rx="3" fill="#fff" stroke="#151515"/>
  <text x="307" y="108" text-anchor="middle" class="sml">初始化时钟 / 看门狗</text>
  <text x="307" y="122" text-anchor="middle" class="tiny mut">→ Arduino 运行时</text>
  <line x1="382" y1="110" x2="410" y2="110" stroke="#151515" stroke-width="1.4" marker-end="url(#ah12)"/>
  <rect x="414" y="90" width="84" height="40" rx="3" fill="#fff" stroke="#151515"/>
  <text x="456" y="108" text-anchor="middle" class="sml">setup()</text>
  <text x="456" y="122" text-anchor="middle" class="tiny mut">一次</text>
  <text x="20" y="168" class="sml mut">其余启动配置取默认值。正常启动后，Arduino 框架会反复调用 loop()。</text>
</svg>
<figcaption>先沿正常启动那条路读图。芯片里固有的 ROM 程序先运行，随后由引导程序（bootloader）带起你写的应用。选到下载模式时，芯片等着接收新程序，原有的闪灯程序就不会跑起来。</figcaption>
</figure>

### 程序放在闪存的哪一块？

图里的引导程序要先翻一张表。表里一行记一块地方，写着它叫什么、从哪儿开始、留了多大空间。这就是**分区表**。试着打开[芯片与分区](https://esp.2winter.com/device)，先看教学示例，不必连板子。

点一下 `app0`，它从 `0x10000` 开始，占了 1280 KiB。再点 `app1`，这两块一样大，能各放一份程序。这样更新时就有地方存新程序，旧的也能先留着。引导程序会参考 `otadata` 里的记录来选择启动哪一份。**光看色带的宽度，既看不出哪个程序正在运行，也看不出程序实际占用了多少字节。**

把鼠标移到最左边，那几块窄得几乎点不到。试试点下方的 `nvs`。断电后还记得的设置，可能就放在这样的小分区里。你自己的板子未必按这个例子分配空间，编译时选的分区方案也会影响结果。

:::lab 都叫 .bin，哪个才是点灯程序？
打开[点灯程序的固件体检](https://esp.2winter.com/inspect#11)。先不用找文件，页面上已经放好了随书编译的例子。看「检查样例」下面那行粗体字，`hello_esp32.ino.bin` 就是应用文件。它只有二百多 KiB，分区却给它留了 1280 KiB。剩下的空间可以留给今后更大的版本。

在「检查样例」里改选「引导程序」。它也能被芯片执行，开头也有镜像标记，但在这份文件里找不到应用描述。再选「分区表」，看提示怎么变。分区表记着程序可以放在哪里，里面没有让灯闪烁的代码。

最后选回「应用程序」。下次在电脑上看到一排扩展名相同的文件，先认文件名中间的 `.bootloader.` 和 `.partitions.`，再拿文件内容核对。改个名字不会让引导程序变成点灯程序。
:::

## 11.5 让电脑先认出板子

先找一块允许覆盖原程序的练习板，断电拔掉所有跳线。接下来要装两样东西。Arduino IDE 是写代码、上传程序和读串口消息的工具。开发板包告诉 IDE，怎样把你写的代码编译成 ESP32 能运行的程序，再把它写进板子。打开 IDE 时会看到「草图」这个词，它指的就是一个 Arduino 项目。比如下面的 `hello_esp32.ino`，通常就放在名叫 `hello_esp32` 的文件夹里。

### 安装开发板包，挑对串口

1. 安装 [Arduino IDE 2](https://www.arduino.cc/en/software/)。打开偏好设置，找到「其他开发板管理器地址」（Additional Boards Manager URLs）。点右侧编辑按钮，把下方地址单独加一行，保留已有的地址，确认保存。第一次安装需要联网。
2. 打开开发板管理器，搜索 `esp32`，找到 **esp32 by Espressif Systems**，初次照本书做，选 **3.3.5**。这是[本书自动编译时用的版本](https://github.com/2winter-dev/hardware-for-software-engineers/blob/main/.github/workflows/firmware.yml)，第 18 章也用它。已有其他项目用的板卡包时，先记下版本，别贸然更换。等到出现已安装标记，记下完整版本。下载困难时可按[乐鑫安装指南](https://docs.espressif.com/projects/arduino-esp32/en/latest/installing.html)使用国内镜像。
3. 打开「工具 → 开发板」，为本例的经典 ESP32 选择 `ESP32 Dev Module`。先看一眼端口列表，裸板只接 USB 数据线，再选刚刚多出来的那个串口。若看不到，先换一条验证过能传数据的线。
4. 记下板型和端口。下面第一个代码框是第 1 步用到的网址，第二个才是要写进板子的 `hello_esp32.ino`。

```text title="开发板管理器地址"
https://espressif.github.io/arduino-esp32/package_esp32_index.json
```

### 端口和板型为什么要分开选

板型决定怎么编译，端口决定发给谁。先拔下裸板，再打开端口菜单。插上 USB，等几秒，关掉菜单再打开。刚多出来的那一项才是要找的端口，Windows 上可能叫 COM5，macOS 上可能以 /dev/cu. 开头，Linux 上可能是 /dev/ttyUSB0。数字会变，别照抄示例。如果显示 Unknown，也可以手动选板型。参见 [Arduino 的开发板和端口图解](https://support.arduino.cc/hc/en-us/articles/4406856349970-Select-board-and-port-in-Arduino-IDE)。

**菜单里没有新端口，问题在 IDE 里吗？** 先去操作系统看一次，做的仍是同一个动作，拔下裸板看一眼，插回去再看一眼。下面三行只选自己电脑那一行。

| 用的系统 | 从哪儿看 | 比较什么 |
|---|---|---|
| Windows | 设备管理器的「端口（COM 和 LPT）」 | 新增的串口名和括号里的 COM 号 |
| macOS | 终端运行 `ls /dev/cu.*` | 两次列表里新出现的设备路径 |
| Linux | 终端运行 `ls /dev/ttyUSB*` | 这类 USB 转串口板通常新增一个 ttyUSB 设备 |

若第一次提示找不到匹配的文件，也记作「没看到」。系统里也没有新增项，先核对数据线、USB 口，再按[乐鑫串口连接指南](https://docs.espressif.com/projects/esp-idf/en/latest/esp32/get-started/establish-serial-connection.html)识别板上的 USB 转串口芯片，查对应的官方驱动。系统已经认出串口，IDE 里却打不开它，先关掉其他正在读这个端口的终端，再核对访问权限。这个阶段改 `LED_PIN` 对端口列表没有影响。

:::tip 上传时如果断线了，会怎样？
打开[点灯固件练习](https://esp.2winter.com/firmware#11)，让「应用写到一半断线」保持选中，点「模拟烧录」。留意最后一块。前三段已经写好，程序却只写了一半。往下看「闪存差异图」。在这块模拟板上，擦除闪存时一次至少擦掉 4096 个字节。这一小块叫一个**扇区**，在图上占一格。选「对照预期结果」，橙色的格子里，至少有一个字节和本来应该写进去的内容不同。

点一下「下一处差异」，看看地址有没有变。再点「恢复备份」，选「正常写入」，重新模拟一次。这回整张图应该没有橙色。切换到「对照烧录前」，怎么又有颜色了？原先板子里装的是心跳程序，刚才写进去的是点灯程序，两份内容当然会有差别。

网页只动内存里的副本，这个实验不用拔真板子的线。
:::

点「文件 → 新建草图」，把默认内容全部换成下面的代码，保存为 `hello_esp32.ino`。也可以直接下载下面的 `.ino` 文件打开。IDE 提示创建同名文件夹时同意即可。

先点工具栏的对勾。电脑会试着把代码编译成板子能执行的程序。看到编译成功，板子里运行的仍然是旧程序。再点右箭头「上传」，这一步才会覆盖板上的程序。等 IDE 提示上传完成，再去看串口。

如果报错，从输出窗口末尾往上翻，找到第一条写明原因的错误。最后一行 exit status 1 只告诉你这次没成功。操作示意见 [Arduino 上传草图指南](https://support.arduino.cc/hc/en-us/articles/4733418441116-Upload-a-sketch-in-Arduino-IDE)。

```cpp title="hello_esp32.ino"
constexpr int LED_PIN = 18;
unsigned long cycles = 0;

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  Serial.println("Hello, ESP32!");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  Serial.print("cycle=");
  Serial.println(++cycles);
  delay(500);
  digitalWrite(LED_PIN, LOW);
  delay(500);
}
```

**从第一行跟到灯亮起来。** 先不用管每个括号，找出下面几个动作就能读懂这份程序。

1. `setup()` 在每次启动时跑一遍。`Serial.begin(115200)` 约定传消息的速率，`pinMode(LED_PIN, OUTPUT)` 把 IO18 设成输出脚。
2. 进入 `loop()`，`HIGH` 把 IO18 置高。如果已经接好下节的红灯，它就在这时亮起来。`++cycles` 把最初的 0 加到 1，串口送出 `cycle=1`。
3. `delay(500)` 等 500 毫秒，刚好半秒。`LOW` 再把 IO18 置低，灯灭半秒。走到最后一个花括号，下一轮又从 `HIGH` 开始。

可以把它和 [Arduino 的 Blink 示例](https://docs.arduino.cc/built-in-examples/basics/Blink)并排看。这里特意用了外接灯，第一轮先让 IO18 空着，靠串口看进度。

### 版本 A：只有串口

上传完成后，点「工具 → 串口监视器」。这个窗口能看到板子发回来的文字。确认选中的仍是刚才上传用的端口，把速率（波特率）选成 **115200**，和程序里的 `Serial.begin(115200)` 对上。窗口开着，轻按一下 EN 再放开。开头可能会刷过几行芯片自带的 ROM 启动信息，往下找这几行。

```text title="预期输出"
Hello, ESP32!
cycle=1
cycle=2
cycle=3
```

第一行问候来自 `setup()`，每次复位只说一次。紧接着就是 `loop()` 打出的第一声报数。每轮要等两次 500 ms，所以数字约每秒加一。打开窗口时已经数到 `cycle=7` 了？先看它会不会接着报 8、9，再按一下 EN，就能从头看到问候和第一声报数。

:::tip 窗口开晚了，还是板子重启了？
在[串口观察台](https://esp.2winter.com/#11-1)里点「单步」。第一行就是 `cycle=7`，它后面的数字怎样变化？再换成「中途重启」，找找哪一行让你改变了判断。两段都可以直接回放，不用接板子。

在[重启示例的曲线](https://esp.2winter.com/?review=1#11-2)下方，把起止行改成 4 和 6。你只会看到 1、2、3 三次连续的报数。再把起始行改成 1，这次看见什么了？前面已经数到 2，第 3 行突然又打了声招呼，接着从 1 数起。要给别人看这个现象，记得把问候前的两行也留下。至于是谁按了复位键，光看这几行可猜不出来。

想看自己板上的输出，可以把 IDE 里的日志复制到「粘贴日志」。也可以先断电，移除电机、舵机等负载，用 USB 数据线接回实验板。关闭 IDE 的串口监视器，在电脑上的 Chrome 或 Edge 里打开[真机日志](https://esp.2winter.com/#11-usb)。核对接线，勾选确认，点「选择串口」，再选刚才上传程序时用的端口。打开串口可能让板子重新启动。

看见「接收中」只代表串口打开了。再等两三秒，找找有没有连续的 `cycle=`。想回 IDE 上传下一版，先点「停止接收」。
:::

**还没有面包板？** 也能试试这三步。先确认原来的程序已经能打印 `Hello, ESP32!`。

1. 把草图里的问候改成 `Hello, Bichon!`，只点对勾编译。打开串口监视器，确认速率是 115200，按一下板子上的 EN。你看到的应该还是 `Hello, ESP32!`。新程序还在电脑里。
2. 关掉串口监视器。如果用的是观察台，先断开连接，腾出串口。回到 IDE 点上传，等它完成。
3. 重新打开串口监视器。只看到 `cycle=` 和数字？问候只在开机时说一次。让窗口开着，再按一下 EN，这回应该能看到 `Hello, Bichon!`。

观察台能认出这两句问候。想换成自己的名字也行，直接读串口原文。观察台的电平图按书里的程序推算，改了延时以后，要自己计时看灯。

### 版本 B：接回同一颗红灯

**先拔掉 USB。** 板子平放在面包板旁边就好。拿两根母对公跳线，带孔的一端套开发板的排针，带针的一端插面包板。上次给灯供电靠的是桌面电源，这次让 IO18 控制灯的亮灭，电流从另一根线回到开发板的 GND。

<figure class="fig">
<svg viewBox="0 0 576 166" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="开发板 IO18 到 a4，经 c4 和 c8 之间的 220 欧电阻、e8 和 e10 之间的红 LED，再由 a10 返回 GND">
  <rect x="14" y="12" width="138" height="132" rx="8" fill="#e3f0ee" stroke="#357168"/>
  <text x="83" y="43" class="big lb" text-anchor="middle">ESP32 · USB</text>
  <text x="126" y="74" class="acc lb" text-anchor="end">IO18</text><text x="126" y="125" class="lb" text-anchor="end">GND</text>
  <g stroke="#718e89" stroke-width="16" opacity=".21"><path d="M225 69V123M359 69V123M484 69V123"/></g>
  <g fill="none" stroke-width="2.2"><path d="M140 70H225V94H359V122H484V70H547V153H173V121H140" stroke="#36424a"/><path d="M140 70H225" stroke="#0c756a"/></g>
  <rect x="259" y="81" width="66" height="26" rx="4" fill="#faf5df" stroke="#785829"/>
  <text x="292" y="99" text-anchor="middle" class="lb">220 Ω</text>
  <circle cx="421" cy="122" r="14" fill="#c63225"/><text x="421" y="97" class="wrn lb" text-anchor="middle">LED</text>
  <g text-anchor="middle" class="lb"><text x="225" y="31">第 4 列</text><text x="359" y="31">第 8 列</text><text x="484" y="31">第 10 列</text>
  <text x="225" y="58">a4</text><text x="484" y="58">a10</text><text x="203" y="99">c4</text><text x="359" y="83">c8</text><text x="359" y="142">e8 (+)</text><text x="484" y="142">e10 (−)</text></g>
</svg>
<figcaption>这张图刻意省掉了电源轨。绿色线从 IO18 走到第 4 列。再从电阻经过 LED，沿黑线绕回 GND。图中每一条竖向浅色带表示面包板上的一组相通插孔。</figcaption>
</figure>

:::lab 只改变接线，保留程序
1. 拔掉 USB。取[第 9 章的面包板](ch9.html#ch9-4)，移除外部电源、两根供电线和原来连接电源轨的红黑跳线。留下 c4 到 c8 的 220 Ω 电阻与 e8 到 e10 的红 LED，阳极在 e8。
2. 先从右排第 9 脚 IO18 接到 a4，再从 GND 接到 a10。这一版不用电源轨。沿着 `IO18 → 220 Ω → LED → GND` 走一遍，检查 a4 和 c4、c8 和 e8、e10 和 a10 各自有没有落在同一组孔里。复核接线后再插 USB。
3. 外接红灯应亮半秒、灭半秒，板上的电源灯保持常亮。每出现一条新计数，正好开始一次亮灯。
4. 把第一个 `delay(500)` 改成 `delay(1500)`，重新上传。先猜现象再按 EN。现在亮 1.5 秒，灭 0.5 秒，计数约两秒加一。
:::

先观察十秒钟。第一版应该约有十次亮起，改完延时后约有五次。两次之间没有改电线，所以只要数字也从每秒一次变成两秒一次，就很容易判断新程序有没有写进去。如果数字变慢了，眼前那颗红灯却从来没灭过，先用一张纸挡住板上的电源灯，再看面包板上的那颗。

### 卡在哪一步，就从那一步找原因

**找不到 Hello，就从复位那一行读。** 在这块裸板上，用 115200 打开监视器，确认上传已经结束，两个按钮都松开。清掉监视器的旧文字，轻按一次 EN 再放开。下面是经典 ESP32 可能打印的几个关键词，括号和数字会因板子而异。

- `rst:` 后面写着这次为什么复位。按了一次 EN，只看到一组启动信息很正常。手已经离开按键，同样的开头却不断出现，就先保留每次的复位原因。
- `boot:` 后面出现 `DOWNLOAD_BOOT` 一类字样，说明这次进了下载模式。上传时用得上它。想看问候时若一直停在这里，先查 BOOT 有没有卡住、IO0 有没有接着别的线。改线前拔 USB，恢复裸板，松开 BOOT。重新插好 USB，打开监视器，再按一下 EN。
- `SPI_FAST_FLASH_BOOT` 表示芯片选了从闪存启动。再往下找问候和连续的 `cycle=`，这才知道刚才那份程序跑到了哪一步。

这些字都没有，先看下表前两行。可对照[乐鑫的启动日志示例](https://docs.espressif.com/projects/esptool/en/latest/esp32/advanced-topics/boot-mode-selection.html)和[上传报错说明](https://docs.espressif.com/projects/esptool/en/latest/esp32/troubleshooting.html)。

Table: 根据两条证据排错

| 看到什么 | 优先检查 |
|---|---|
| 亮电源灯，却没有新端口 | 换数据线或 USB 口，核对 USB 转串口芯片型号与官方驱动 |
| 有端口，监视器里只有乱码 | 确认选的是刚才新增的端口，监视器速率与 `Serial.begin(115200)` 一致。上传速度是另一个设置 |
| 上传停在 Connecting | 关闭占用串口的程序。重试上传，在连接时按住 BOOT，轻按并释放 EN，开始写入后松开 BOOT。完成后松开全部按键再按 EN |
| 不断从 1 开始 | 看是否出现复位日志。断电移除外设，仅接 USB 重测 |
| 计数正常，外接灯不亮 | 断电查是否接到了 IO18，查 LED 极性、GND 和跨列电阻。可将两次延时都改为 3000 ms，用电压档观察 b4 对地电压是否高低交替 |
| 计数正常，灯一直亮 | 确认观察的是外接灯。断电检查 a4 是否误接 3V3 |

做完后先拔 USB，再移除 LED 接线。把接线照、草图和一段正常报数的串口记录放在同一个目录里，顺手记下端口、开发板菜单项和板卡包版本。下一章要给板子接新模块。到时如果拿不准板子还好不好，就能按这份记录再试一次。

### 换板时，先决定哪项能力不可少

| 需求 | 可优先了解 | 移植前重查 |
|---|---|---|
| Wi-Fi 与传感器 | ESP32，或 ESP32-C3 / S3 | 启动脚、USB 方式、I2C 默认脚 |
| 自定义数字时序 | Raspberry Pi Pico（RP2040） | PIO 外设、引脚复用 |
| 定时器与嵌入式外设 | STM32 Nucleo | 具体 MCU 型号、引脚复用与调试器 |
| Linux 与模型推理 | Radxa Zero 3W | 设备树、驱动、供电与存储 |
| 集成屏幕、摄像头和 IMU | M5Stack CoreS3 | 板上已占用的总线与设备地址 |

**资料入口**　[乐鑫 V4 排针与供电说明](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/user_guide.html) · [V4 原理图](https://dl.espressif.com/dl/schematics/esp32_devkitc_v4_sch.pdf) · [启动脚与串口日志](https://docs.espressif.com/projects/esptool/en/latest/esp32/advanced-topics/boot-mode-selection.html) · [GPIO 限制](https://docs.espressif.com/projects/esp-idf/en/latest/esp32/api-reference/peripherals/gpio.html)

**同样是 USB 接到电脑，为什么不能照抄这份引脚表？** 先把板子背面的字抄下来，再对照自己的型号。Arduino 既是开发生态，也是一系列板子。ESP32、STM32、RP2040 则是芯片家族或型号。一块板能用 Arduino 的工具编程，不代表它和 Uno R3 的电气条件一样。

| 先认准这块板 | 从哪里开始 | 本书的接线要重新查什么 |
|---|---|---|
| 经典 ESP32-DevKitC V4 | 本章的串口、EN、BOOT | 3.3 V 逻辑，避开启动配置脚和闪存占用脚 |
| [Arduino Uno R3](https://docs.arduino.cc/hardware/uno-rev3/) | 用 Arduino IDE 选 Uno，先跑 Blink | 这是 5 V 逻辑的 ATmega328P 板，不能把输出直接接给仅耐 3.3 V 的模块 |
| [STM32 NUCLEO-F401RE](https://www.st.com/en/evaluation-tools/nucleo-f401re.html) | 先找到板载 ST-LINK 和用户 LED | 对照原理图把排针名映射到 MCU 管脚，再查复用功能与耐压 |
| [Raspberry Pi Pico 初代](https://www.raspberrypi.com/products/raspberry-pi-pico/) | 先认 BOOTSEL，按官方教程加载对应的 UF2 | RP2040 的 GP 编号和物理脚号分开写，原版 Pico 没有板载 Wi-Fi |

给每块板都写一行「板卡菜单里的名字、电脑看见的接口、控制灯的引脚」。三项有一项拿不准，先用这块板的官方示例。想让板子回一句话，再看[串口收发练习](https://esp.2winter.com/?tool=terminal#11)，先用模拟设备。只在自己的专用练习板运行配套 SerialEcho 时试 PING，别把命令发给其他设备。

## 本章小结

- 板型、排针号和 GPIO 号分别核对。先避开启动脚、闪存脚与只输入的引脚。
- 只用 USB 供电。电源灯说明有电，串口计数证明代码在跑，外接灯证明输出回路也通了。
- 做实验时一次改一件事。先保留程序加上硬件，再保留接线改变时间参数。

**练习 11-1**　你的板子接了一个按键到 GPIO0 与 GND 之间，想问「按键是否按下」。上电时如果有人一直按着它，会发生什么？应该换到哪个 GPIO？（参考答案见附录 C。）
