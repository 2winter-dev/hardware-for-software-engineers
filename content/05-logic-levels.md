<!--meta
updated: 2026-12-31
change: 按手里有没有板子选走法，接到按钮消抖和呼吸灯。
part: II
num: 5
title: 0 与 1 的电压学
subtitle: 逻辑电平、上下拉与接口
lead: 上一章用万用表找到了按钮上按下才接通的两只脚。现在把按钮接到开发板上，松手时读到 1，按下去反倒读到 0。最奇怪的是，松手时这两只脚明明断开了，那个 1 是从哪儿来的？
goals: 查出输入门限，算出高低电平各自的余量 | 区分推挽与开漏，算出总线上拉电阻的可选范围 | 用按钮理解浮空、上拉、下拉与消抖 | 按照信号的方向、速度和供电条件选电平转换方法
seo_title: GPIO 逻辑电平、上下拉与电平转换
description: 数字输入收到 1.6 V，程序会读到什么？在门限图上找出高低电平之间的不确定区，理解开漏输出为何需要上拉，比较 5 V 与 3.3 V 接口的转换方案。
-->

## 5.1 多高的电压，程序才会读到 1

先在纸上画一根线，从按钮的一只脚连到开发板上标着 IO23 的针脚。这类通用输入输出引脚简称 **GPIO**。在本书的经典 ESP32 开发板上，IO23 对应 GPIO23。找它时认板上印的字，别从排针一头数到第 23 根。我们先让它做输入，读出按钮的状态。下一章再用另一根引脚做输出，控制灯的亮灭。

想象用万用表量这根线。黑表笔接地线 GND，红表笔接 IO23，表上能显示 0.1 V、1.6 V、3.2 V 这样的数。芯片也看这根线相对 GND 的电压，但程序用 `digitalRead` 读取时，只会得到低和高两种结果，分别记作 0 和 1。

**多少伏算低，多少伏算高？** 先假设芯片正常供电，输入电压在允许范围内并且已经稳定。翻到接收端的数据手册，找出厂家给的两条分界线，也叫**输入门限**。

- 低于或等于 `VIL(max)`，厂家保证能认作 0。
- 高于或等于 `VIH(min)`，厂家保证能认作 1。
- 两者之间，手册没有保证。程序照样能读出一个值，换一块板或换个温度就未必相同。

符号里的 I 表示输入，L 和 H 分别是低和高。记不住 min、max 放哪儿也没关系。想想「低，最高能到哪儿？高，最低能从哪儿算起？」

在[经典 ESP32 的数据手册](https://documentation.espressif.com/esp32_datasheet_en.pdf)里搜索 `DC Characteristics`。以表中 3.3 V、25 °C 的条件为例，VDD 指这组引脚的供电电压。

| 在手册里找 | 把 3.3 V 代进去 | 对照实际读数 |
|---|---|---|
| VIL 这一行的 Max | `0.25 × 3.3 = 0.825 V` | 0.1 V 落在低电平区，读 0 |
| VIH 这一行的 Min | `0.75 × 3.3 = 2.475 V` | 3.2 V 落在高电平区，读 1 |

还剩 1.6 V。它夹在这两条线中间，手册没说一定会读到什么。即便你连续读到一百次 0，也不能据此认定另一块板一定读到 0。

<figure class="fig fig-pair-fig" id="scene-level">
<div class="pair">
<div class="pair-pane abstract">
<span class="pair-tag">抽象电路图</span>
<svg viewBox="0 0 660 206" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="3.3V 逻辑电平的门限区间与过压区">
  <text x="70" y="34" class="sml lb">输入引脚看到的电压</text>
  <rect x="70" y="52" width="85.8" height="36" fill="#e9f0ee" stroke="#0c5563"/>
  <rect x="155.8" y="52" width="171.6" height="36" fill="#f9ebe7" stroke="#a62d1d"/>
  <rect x="327.4" y="52" width="85.8" height="36" fill="#e9f0ee" stroke="#0c5563"/>
  <rect x="413.2" y="52" width="176.8" height="36" fill="#f3d9d3" stroke="#a62d1d" stroke-width="1.4"/>
  <text x="113" y="75" text-anchor="middle" class="sml acc lb">低电平 0</text>
  <text x="241.6" y="75" text-anchor="middle" class="sml wrn lb">无保证</text>
  <text x="370.3" y="75" text-anchor="middle" class="sml acc lb">高电平 1</text>
  <text x="501.6" y="75" text-anchor="middle" class="sml wrn lb">超过电源电压</text>
  <line x1="70" y1="88" x2="70" y2="98" stroke="#151515"/><text x="70" y="114" text-anchor="middle" class="sml mut">0 V</text>
  <line x1="155.8" y1="88" x2="155.8" y2="98" stroke="#151515"/><text x="155.8" y="114" text-anchor="middle" class="sml mut">0.825 V</text>
  <line x1="327.4" y1="88" x2="327.4" y2="98" stroke="#151515"/><text x="327.4" y="114" text-anchor="middle" class="sml mut">2.475 V</text>
  <line x1="413.2" y1="88" x2="413.2" y2="98" stroke="#151515"/><text x="413.2" y="114" text-anchor="middle" class="sml mut">3.3 V</text>
  <line x1="590" y1="88" x2="590" y2="98" stroke="#151515"/><text x="590" y="114" text-anchor="middle" class="sml wrn">5.0 V</text>
  <line x1="70" y1="96" x2="590" y2="96" stroke="#151515" stroke-width="1.2"/>
  <text x="155.8" y="140" text-anchor="middle" class="tiny mut">VIL</text>
  <text x="327.4" y="140" text-anchor="middle" class="tiny mut">VIH</text>
  <text x="413.2" y="140" text-anchor="middle" class="tiny mut">VDD</text>
  <text x="70" y="172" class="sml">经典 ESP32 在本例中按 VIL(max) = 0.25 × VDD、VIH(min) = 0.75 × VDD 判断。</text>
  <text x="70" y="192" class="sml wrn">超过 3.3 V 先查规格。若把 5 V 直接接进来，引脚可能损坏。</text>
</svg>
</div>
<div class="pair-pane concrete">
<span class="pair-tag">形象对照图</span>
<svg viewBox="0 0 660 216" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="形象对照：3.3V 输入口像限高 3.3V 的门，5V 的车会把杆撞断"><line x1="24" y1="172" x2="640" y2="172" stroke="#151515" stroke-width="2"/><rect x="24" y="174" width="616" height="6" fill="#e6dfcf"/><rect x="176" y="50" width="14" height="122" rx="0" fill="#c9c2b2" stroke="#6f6a5f" stroke-width="1.6"/><rect x="470" y="50" width="14" height="122" rx="0" fill="#c9c2b2" stroke="#6f6a5f" stroke-width="1.6"/><rect x="170" y="46" width="320" height="8" rx="0" fill="#151515" stroke="#151515" stroke-width="0"/><rect x="190" y="86" width="280" height="12" rx="0" fill="#fbfaf6" stroke="#151515" stroke-width="1.4"/><rect x="196" y="86" width="16" height="12" rx="0" fill="#c0392b" stroke="#c0392b" stroke-width="0"/><rect x="228" y="86" width="16" height="12" rx="0" fill="#c0392b" stroke="#c0392b" stroke-width="0"/><rect x="260" y="86" width="16" height="12" rx="0" fill="#c0392b" stroke="#c0392b" stroke-width="0"/><rect x="292" y="86" width="16" height="12" rx="0" fill="#c0392b" stroke="#c0392b" stroke-width="0"/><rect x="324" y="86" width="16" height="12" rx="0" fill="#c0392b" stroke="#c0392b" stroke-width="0"/><rect x="356" y="86" width="16" height="12" rx="0" fill="#c0392b" stroke="#c0392b" stroke-width="0"/><rect x="388" y="86" width="16" height="12" rx="0" fill="#c0392b" stroke="#c0392b" stroke-width="0"/><rect x="420" y="86" width="16" height="12" rx="0" fill="#c0392b" stroke="#c0392b" stroke-width="0"/><rect x="452" y="86" width="16" height="12" rx="0" fill="#c0392b" stroke="#c0392b" stroke-width="0"/><rect x="204" y="54" width="88" height="26" rx="3" fill="#fbfaf6" stroke="#151515" stroke-width="1.4"/><text x="248" y="72" class="sml lb" text-anchor="middle">限高 3.3 V</text><text x="320" y="190" class="sml mut" text-anchor="middle">0 V（GND）</text><path d="M208 166 L208 146 Q 208 136 220 136 L236 136 L250 114 L290 114 L304 136 L318 136 Q 326 136 326 146 L326 166 Z" fill="#e9f0ee" stroke="#0c5563" stroke-width="1.8" stroke-linejoin="round"/><path d="M254 118 L286 118 L292 134 L248 134 Z" fill="#fbfaf6" stroke="#0c5563" stroke-width="1.2"/><circle cx="238" cy="166" r="10" fill="#151515" stroke="#151515" stroke-width="1"/><circle cx="298" cy="166" r="10" fill="#151515" stroke="#151515" stroke-width="1"/><circle cx="238" cy="166" r="4" fill="#c9c2b2" stroke="#c9c2b2" stroke-width="0"/><circle cx="298" cy="166" r="4" fill="#c9c2b2" stroke="#c9c2b2" stroke-width="0"/><text x="266" y="110" class="sml lb" text-anchor="middle" fill="#0c5563">3.3 V 信号</text><text x="164" y="128" class="sml lb" text-anchor="end" fill="#2f5a37">✓ 通过</text><rect x="340" y="58" width="92" height="92" rx="2" fill="#f9ebe7" stroke="#a62d1d" stroke-width="1.8"/><rect x="432" y="102" width="34" height="48" rx="2" fill="#f9ebe7" stroke="#a62d1d" stroke-width="1.8"/><rect x="440" y="108" width="18" height="16" rx="1" fill="#fbfaf6" stroke="#a62d1d" stroke-width="1.2"/><circle cx="358" cy="166" r="11" fill="#151515" stroke="#151515" stroke-width="1"/><circle cx="416" cy="166" r="11" fill="#151515" stroke="#151515" stroke-width="1"/><circle cx="452" cy="166" r="11" fill="#151515" stroke="#151515" stroke-width="1"/><circle cx="358" cy="166" r="4.5" fill="#c9c2b2" stroke="#c9c2b2" stroke-width="0"/><circle cx="416" cy="166" r="4.5" fill="#c9c2b2" stroke="#c9c2b2" stroke-width="0"/><circle cx="452" cy="166" r="4.5" fill="#c9c2b2" stroke="#c9c2b2" stroke-width="0"/><text x="386" y="78" class="sml lb" text-anchor="middle" fill="#a62d1d">5 V 传感器</text><text x="386" y="112" class="big lb" text-anchor="middle" fill="#a62d1d">5 V</text><polygon points="342,80 356,86 346,92 360,98 342,104" fill="#a62d1d"/><path d="M436 80 L424 86 L434 92 L420 98 L438 104" fill="none" stroke="#a62d1d" stroke-width="2.2" stroke-linejoin="round"/><path d="M360 70 l6 -10 l3 8 l9 -7 l-2 9 l10 1" fill="none" stroke="#a62d1d" stroke-width="1.6" class="anim-blink"/><text x="386" y="144" class="sml lb" text-anchor="middle" fill="#a62d1d">✗ 过压</text><text x="590" y="30" class="sml lb" text-anchor="middle">输入口看到的电压</text><rect x="570" y="151.51999999999998" width="18" height="20.480000000000018" rx="0" fill="#dcebe0" stroke="#8fbfa0" stroke-width="1"/><rect x="570" y="120.8" width="18" height="30.719999999999985" rx="0" fill="#f4ead6" stroke="#d9c49a" stroke-width="1"/><rect x="570" y="87.52" width="18" height="33.28" rx="0" fill="#cfe6ea" stroke="#0c5563" stroke-width="1"/><rect x="570" y="44.0" width="18" height="43.519999999999996" rx="0" fill="#f3d4cd" stroke="#a62d1d" stroke-width="1"/><text x="594" y="168" class="tiny">0 区：判 0</text><text x="594" y="137" class="tiny mut">不确定</text><text x="594" y="105" class="tiny">1 区：判 1</text><text x="594" y="66" class="tiny wrn">过压风险</text><line x1="564" y1="87.5" x2="570" y2="87.5" stroke="#151515" stroke-width="1.4"/><text x="562" y="91.52" class="mono tiny" text-anchor="end">3.3</text><text x="562" y="174.0" class="mono tiny" text-anchor="end">0</text><text x="36" y="210" class="sml mut">3.3 V 的门框撑不住 5 V 的车：5 V 信号进 3.3 V 引脚前，必须先分压或做电平转换。</text></svg>
</div>
<!--scene:level-->
</div>
<figcaption>抽象图用经典 ESP32 举例，5 V 超出了它的输入规格。实拍里，Uno 发给液晶屏的信号先经过 4050。两种场景都要先看接收端能承受多高的电压。</figcaption>
</figure>

换成另一块板给 GPIO 送信号，先查它**最高会输出多少伏**。手册里的 VIH 还有一列 Max，写的是 `VDD + 0.3 V`，本例算出来是 3.6 V。即使只接一根信号线，5 V 也已经超出规格。接收端断电时，不能照搬 3.6 V 这个数。

再问一句，信号稍微变差一点，还读得对吗？这次要把两份手册摊开。发送端看输出，符号用 O。接收端看输入，符号用 I。假设在实际负载下，发送端保证高电平至少有 2.8 V，低电平至多有 0.4 V。

- 送 1 时，电压往下掉才麻烦。还能掉 `VOH(min) − VIH(min) = 2.8 − 2.475 = 0.325 V`。
- 送 0 时，电压往上升才麻烦。还能升 `VIL(max) − VOL(max) = 0.825 − 0.4 = 0.425 V`。

这两份余量叫**噪声容限**。如果其中一个算出负数，说明即使没有额外干扰，也不能保证每次都读对。

还记得[第 2 章的分压器](ch2.html#ch2-3)吗？两只相同的电阻把 5 V 分成两半，理想中点是 2.50 V。假如要拿这个电压表示 1，余量够大吗？在[门限实验](#lab)里试一试。这里只把算出的数字填到网页上。

1. 选「0.25 / 0.75 VDD」，把输入调到 2.50 V。程序能读 1，余量只有 `2.50 − 2.475 = 0.025 V`，也就是 25 mV。点「保存当前值作对照」。
2. 把电压往下调一格，变成 2.45 V。只少了 50 mV，结果就成了「无保证」。再看低电平那条线，要降到 0.825 V 或更低，才能有把握地说「这次会读到 0」。
3. 保持 2.45 V，改选「0.30 / 0.70 VDD」。现在又能保证读 1 了。这一例的高电平下限是 2.31 V，还有 140 mV 的余量。

再看一次第 2 章接表后的 2.38 V。它比第一种下限低，比第二种下限高。同一份读数要配上接收端的规格，才知道能不能信。网页里换一项就能比较两种输入，手里的芯片能否换门限得另查手册。

## 5.2 GPIO 的几种模式：给引脚一个确定的默认值

回到开头的四脚按钮。按[上一章的方法](ch4.html#ch4-5)，从两组触点里各挑一只脚。松手时这两只脚断开，按下才接通，这种按钮叫**常开按钮**。把纸上的图补全。圆点就是 GPIO23 读电压的地方。

> `3.3 V → 上拉电阻 → ● → 按钮 → GND`，把 GPIO 输入接在 ● 上。

- **松开**。按钮处断开，输入脚本身又只取很小的电流，电阻上的压降很小。圆点处接近 3.3 V，程序读 1。
- **按下**。圆点通过按钮接地，电压接近 0 V，程序读 0。电阻两端这时几乎承受全部 3.3 V，限制了流过按钮的电流。

松手后，圆点还能通过电阻连到电源，开头的 1 就是这么来的。这只电阻叫**上拉电阻**。试着在纸上把它擦掉，留一个缺口。此时松手，圆点两边的路都断了，电压没有了准头，这叫**浮空**。要是用导线把缺口补上呢？按下按钮就会把电源和地短接。两种情况都只在纸上推演。

把按钮和电阻的位置对调，电阻从圆点接到地，就叫**下拉电阻**。再用笔沿着线走一遍。松手时，圆点通过电阻接地，读 0。按下时，圆点接到 3.3 V，读 1。同一只按钮，换个接法，读数就倒过来了。

本章实验沿用第一种接法。GPIO23 支持内部上拉，设置 `INPUT_PULLUP` 就能接通芯片里的上拉电阻，板子外面看不到这只电阻。程序里可以用 `bool pressed = (digitalRead(23) == LOW);` 表示「读到低电平，就算按下」。

| 模式 | 引脚在做什么 | 常用在哪儿 | 要留意什么 |
|---|---|---|---|
| 无上下拉输入 | 只读外部电压，取的电流很小，叫高阻输入 | 外部电路会给出高、低电平 | 拔掉信号线后可能浮空 |
| 上拉输入 | 内部经电阻连到 VDD | 按钮另一端接地，松开读 1 | 内部上拉较弱，未必适合长线或高速信号 |
| 下拉输入 | 内部经电阻连到 GND | 按钮另一端接兼容的高电平电源，松开读 0 | 先查引脚有没有内部下拉 |
| 推挽输出 | 能主动把电压拉高，也能拉低 | 通过限流电阻点 LED、给数字输入送信号 | 两个输出若一个拉高、一个拉低，会产生过大电流 |
| 开漏输出 | 只能主动拉低，松开后靠上拉电阻回到高电平 | 多个设备共享信号线，如 I2C | 没有上拉，大家都松开时就会浮空 |

经典 ESP32 内部上下拉电阻的典型值是 45 kΩ。并非每个 GPIO 都有这些功能。[乐鑫硬件设计问答](https://docs.espressif.com/projects/esp-faq/en/latest/hardware-related/hardware-design.html)列出了例外，例如 GPIO34–39 只能输入，没有可由软件启用的内部上下拉。

### 上拉电阻越小越好吗

想象一条信号线靠电阻接到 3.3 V，另一端有个开关能把线接地。开关闭合时，电阻越小，开关要承受的电流越大。开关放开时，导线和输入脚总有一点电容，电阻越大，电压升回高电平就越慢。用手按按钮，几微秒的差别不容易察觉。换成第 7 章的 I2C 总线，一个时钟周期可能只有几微秒。

:::tip 同一块板，为什么 100 kHz 正常，400 kHz 却偶发超时
第 7 章会用到 I2C，好几块板可以共用同一根数据线。这里先挑这一根线来算。假设上拉到 3.3 V，线上总电容 100 pF。各个设备把线拉低时，即使有 3 mA 电流从引脚流进芯片，仍能把电压压在 0.4 V 以内。手册把这叫「灌电流」。

1. 阻值太小，拉低费力。`Rmin = (3.3 − 0.4) / 0.003 ≈ 967 Ω`，所选电阻要**不小于**这个值。
2. 阻值太大，释放后上升太慢。由第 2 章的 RC 曲线，从 30% 升到 70% 所需时间约为 `0.8473 × R × C`。4.7 kΩ 对应 398 ns，满足标准模式 1000 ns 的上限，超过快速模式的 300 ns。
3. 反过来算，快速模式允许的最大阻值为 `300 ns / (0.8473 × 100 pF) ≈ 3.54 kΩ`。和第一步合起来，粗算的可选范围约为 **0.97 至 3.54 kΩ**。

两块模块如果在同一根线上各带一个 4.7 kΩ 上拉，实际是并联，等效只有 2.35 kΩ。若总电容仍是 100 pF，上升时间约 199 ns，在范围内。再接模块，电容也会变，记得重新核算。

实际要用总线上驱动能力最弱的器件核对下限。计算推导见 [TI 的 I2C 上拉电阻选型说明](https://www.ti.com/lit/an/slva689a/slva689a.pdf)。
:::

## 5.3 开漏与「线与」：一条线挂多个设备

<figure class="fig">
<svg viewBox="0 0 660 216" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="开漏输出与上拉电阻形成的线与总线">
  <line x1="80" y1="36" x2="600" y2="36" stroke="#151515" stroke-width="1.6"/>
  <text x="80" y="26" class="sml acc lb">3V3</text>
  <line x1="340" y1="36" x2="340" y2="64" stroke="#151515" stroke-width="1.6"/>
  <rect x="326" y="64" width="28" height="40" fill="#fff" stroke="#151515" stroke-width="1.3"/>
  <text x="366" y="82" class="sml">R（上拉）</text>
  <text x="366" y="97" class="tiny mut">4.7 kΩ</text>
  <line x1="340" y1="104" x2="340" y2="126" stroke="#151515" stroke-width="1.6"/>
  <circle cx="340" cy="126" r="4.5" fill="#0c5563"/>
  <line x1="340" y1="126" x2="580" y2="126" stroke="#151515" stroke-width="1.6"/>
  <circle cx="580" cy="126" r="4.5" fill="#fff" stroke="#151515" stroke-width="1.4"/>
  <text x="590" y="130" class="sml">SDA</text>
  <text x="500" y="114" class="sml acc">总线：多个设备共享</text>
  <line x1="340" y1="126" x2="340" y2="148" stroke="#151515" stroke-width="1.6"/>
  <line x1="340" y1="148" x2="300" y2="148" stroke="#151515" stroke-width="1.6"/>
  <line x1="300" y1="148" x2="300" y2="158" stroke="#151515" stroke-width="1.6"/>
  <line x1="300" y1="164" x2="300" y2="176" stroke="#151515" stroke-width="1.6"/>
  <line x1="281" y1="158" x2="281" y2="176" stroke="#151515" stroke-width="1.8"/>
  <line x1="300" y1="176" x2="300" y2="188" stroke="#151515" stroke-width="1.6"/>
  <line x1="300" y1="188" x2="340" y2="188" stroke="#151515" stroke-width="1.6"/>
  <line x1="340" y1="188" x2="340" y2="196" stroke="#151515" stroke-width="1.6"/>
  <line x1="326" y1="196" x2="354" y2="196" stroke="#151515" stroke-width="1.6"/>
  <line x1="331" y1="201" x2="349" y2="201" stroke="#151515" stroke-width="1.6"/>
  <line x1="336" y1="206" x2="344" y2="206" stroke="#151515" stroke-width="1.6"/>
  <line x1="281" y1="167" x2="240" y2="167" stroke="#151515" stroke-width="1.4"/>
  <text x="232" y="171" text-anchor="end" class="sml">GPIO 控制</text>
  <text x="260" y="150" text-anchor="end" class="sml mut">开漏管</text>
  <text x="282" y="92" text-anchor="end" class="sml mut">高电平：没人拉低，靠上拉</text>
  <text x="252" y="190" text-anchor="end" class="sml mut">低电平：芯片内部开关导通</text>
</svg>
<figcaption>从上拉电阻下面的圆点出发，向右是共用的数据线 SDA，向下是这台设备接地的开关。开关断开后，别的设备还能把 SDA 拉低吗？</figcaption>
</figure>

沿图找到上拉电阻下面的圆点，再往下看。这里原来是按钮，现在换成了芯片里的开关。配置成**开漏输出**后，程序写 0，开关闭合，把线接到地。写 1，开关断开，芯片松开了这根线。

图里只画了一只开关。试着在圆点和地之间再画一只，和原来的并联，分别标为 A 和 B。A 松开了，线上就一定能读到 1 吗？

| A 的动作 | B 的动作 | 共用线路稳定后的读数 |
|---|---|---|
| 释放 | 释放 | 1，由上拉电阻提供 |
| 拉低 | 释放 | 0 |
| 释放 | 拉低 | 0 |
| 拉低 | 拉低 | 0，上拉电阻仍限制总电流 |

只有所有设备都释放，线路才是 1，这叫「线与」。I2C 在应答时就利用了这一点。发送方放开数据线，接收方把它拉低，发送方再从引脚读到 0，就知道对面有设备应答。

:::sw 三态输出和开漏有什么不同
三态输出可以主动输出高、主动输出低，也能断开驱动进入高阻态。开漏只能主动拉低或释放。总线上若有多路推挽驱动，必须确保同一时刻只有获准的设备驱动，其余进入高阻态。高阻只描述这一端的状态，线上仍可能有其他器件施加的电压。
:::

另一件容易漏掉的事是上拉电阻接到哪里。假如模块的电阻接到 5 V，它释放线路后，电压就会趋向 5 V。即使 ESP32 只负责读取，仍会过压。

## 5.4 5 V 与 3.3 V 互连的五种方案

先在图上画箭头。比如一块 5 V 模块向 ESP32 报告测量结果，箭头指向 ESP32，要查前两行。若 ESP32 还要向它发指令，再画一根反向的箭头，重新核对接收方的高低门限。一根线上轮流收发的 I2C 则要看双向开漏那一行。

| 信号方向 | 方案 | 适用场景 | 用之前先看 |
|---|---|---|---|
| 5 V → 3.3 V | 电阻分压，上 10 kΩ、下 15 kΩ | 慢速高阻单向输入 | 查高低电平与容差，见 2.3 节 |
| 5 V → 3.3 V | 3.3 V 供电且输入耐 5 V 的缓冲器 | 单向数字信号 | 查具体型号与掉电条件 |
| 3.3 V → 5 V | 5 V 供电、TTL 门限的缓冲器 | 驱动 5 V 逻辑 | 核对输入门限和输出负载 |
| 双向开漏 | 两侧上拉的 MOSFET 转换电路 | I2C | 两侧均需验算上拉和电容 |
| 方向明确 | 双电源、带方向控制的转换器 | SPI 等推挽接口 | MISO 与 MOSI 的方向相反 |

### 一根 10 kΩ 电阻能不能把 5 V 降下来

假设接收端只从信号线取 1 µA。单独串联的 10 kΩ 电阻上只有 `1 µA × 10 kΩ = 0.01 V` 压降。输入端仍可能接近 4.99 V，远超本例的允许范围。若内部保护结构开始导通，实际电压可能变低，但那已经超出这里假设的正常工作条件，不能依靠它来转换电平。

回到第 2 章的 10 kΩ、15 kΩ 分压器。按当时的容差和输入条件，输出最低约 2.83 V，高电平余量为 `2.83 − 2.475 ≈ 0.36 V`。最高约 3.18 V，也要检查。再反过来想，若新模块只保证输出 4.0 V，即使阻值完全准确，分压后也只有 2.4 V，原来的结论就不成立了。

## 5.5 接口设计的五条清单

1. **松手时谁决定电压？** 用合适的上拉或下拉给需要读取的输入脚一个默认值。
2. **不用的引脚**先查芯片和板级原理图，按推荐方式禁用输入或设置偏置，不能一律设为输出。
3. **按住按钮还能启动吗？** 经典 ESP32 在复位时会读取 GPIO0、2、5、12、15 的电平，用来决定部分启动配置。手册称这些脚为 strapping pins。第一次接按钮，先避开[这些引脚](ch11.html#ch11-2)。
4. **长线先降速**，保证信号有合适的回流路径，根据实际波形和接口规范选终端与保护元件。
5. **断电改线**，核对 GND、电源、信号再通电。普通 GPIO 接口没有热插拔保证。

:::pit 计数器自己加了一次，先看发生在什么时候
如果按钮一直没人碰也会自己跳，先查输入有没有浮空、回线有没有松动。如果只在按下或松开的瞬间多算了几次，检查机械触点的回跳。如果按住一秒就多出十次，先看程序是否每 100 ms 只要读到低就加一。三种现象，修法各不相同。
:::

<div id="button-demo"></div>

还没买板子，就先用[电压门限实验](#lab)试一下 0.07 V 和 3.3 V。已经有开发板，先在[第 11 章](ch11.html#ch11-5)看到连续报数，再回到这里。做完后想让按一下只记一次，可以接着试[呼吸灯](ch22.html#studio-22)。

:::lab 动手实验 · 按下为什么读到 0
第一次用开发板可以先在纸上推演。实做前先读[万用表的用法](ch9.html#ch9-2)、[上电前的检查](ch10.html#ch10-3)和[怎样上传程序](ch11.html#ch11-5)。本例使用经典 ESP32 DevKitC V4 和 Arduino-ESP32 3.x。

1. 开发板先只接 USB。把下面的代码单独保存为 `button.ino`，上传后打开串口监视器，速率选 115200。即使按钮还在手里，屏幕上也应该连续出现 `released`，意思是「松开了」。这正是内部上拉起作用时的读数。
2. 拔掉电源。四脚按键先单独拿在手上，用通断档找到松手不通、按下才通的一对脚。
3. 接成 `GPIO23 → 1 kΩ 电阻 → 按键 → GND`。把图上的圆点标在 GPIO23 和 1 kΩ 电阻之间。上方的上拉电阻在芯片里，新加的 1 kΩ 在圆点下方，和按钮串联。确认接线后再通电。

```cpp title="button.ino"
void setup() {
  Serial.begin(115200);
  pinMode(23, INPUT_PULLUP);
}
void loop() {
  Serial.println(digitalRead(23) == LOW ? "pressed" : "released");
  delay(100);
}
```

按住一秒，再松开。读数应从 `released` 变成一串 `pressed`，然后回到 `released`。按住时，上方约 45 kΩ 的内部上拉与下方 1 kΩ 的电阻组成分压器，GPIO23 约为 `3.3 × 1 / (45 + 1) = 0.072 V`，远低于 0.825 V。

一直显示 `pressed`，断电检查有没有选到按键内部常通的一对脚。一直显示 `released`，断电检查按键有没有插错孔，回线是否接到 GND。只有很快的点按偶尔没显示，可能是程序每隔 100 ms 才看一次，手已经松开了。

**按了一次，为什么打印了十来行？** 看最后的 `delay(100)`。每隔约 100 ms，程序就问一次「现在还按着吗？」。按住一秒，它就问了十来次。要统计「按了几次」，得记住上一次的状态，只在松开变为按下的那一刻加一。

机械触点刚碰上时还会弹开几下，这叫**回跳**。看下面这段记录，第 2 ms 和第 6 ms 都从高变低了。手指只按了一次，直接数变化却会得到两次。先不改上面的程序，换到纸上试一种办法。假设每 1 ms 读一次，新状态连续保持 10 ms 才算数。

| 时刻 | 读到的电平 | 程序怎么处理 | 已确认的次数 |
|---|---|---|---|
| 0 ms | 高，原本就松开 | 记为松开 | 0 |
| 2 ms | 低 | 可能按下了，开始计时 | 0 |
| 4 ms | 高 | 又弹开了，取消这次计时 | 0 |
| 6 ms | 低 | 重新计时 | 0 |
| 16 ms | 一直低 | 低电平满 10 ms，确认按下 | 1 |
| 80 ms | 仍然低 | 还在按住，没发生新变化 | 1 |

松开时也等高电平稳定 10 ms，再允许下一次按下计数。这个办法叫**消抖**。10 ms 是本次练习的起点，实际还要看开关回跳的时间和需要多快响应。

**松开再按下，下一次计数发生在哪一毫秒？** 接着上面的表往下走，每次电平变化都记下时间。仍按每毫秒采一次来算。

- 第 90 ms 变高，第 96 ms 又变低。高电平只维持了 6 ms，程序还没确认松手。哪怕低电平一直保持到第 110 ms，计数也仍是 1。
- 第 120 ms 变高，这回一直保持到第 135 ms 才变低，之后持续为低。到第 130 ms 才算确认松手，再到第 145 ms 才确认下一次按下，计数变成 2。

现在拿回上面那段代码，看看最后的 `delay(100)`。它每隔约 100 ms 才读一次，根本看不到这些细节。想把纸上的判断写进程序，先把「刚读到的电平」「它上次变化的时刻」「已经确认的状态」分开记。每次读到变化就重新计时，满 10 ms 才更新确认状态，只有确认状态从松开变成按下才加一。
:::

## 本章小结

- 想知道会读到 0 还是 1，查接收端的输入门限。再和发送端的输出保证值相减，算出两边各有多少余量。
- 上拉接到电源，下拉接到地。按钮按下读到 0 还是 1，取决于接法。
- 推挽输出能主动拉高和拉低。开漏输出只能拉低或释放，大家都释放，线路才靠上拉回到高电平。
- 5 V 与 3.3 V 互连，先画信号方向，再核对电压。分压适合慢速、单向、高阻输入，单串电阻不能保证输入不过压。
- 复位时的引脚状态也会影响启动。改线前断电，核对供电、地和信号电压再开机。

**练习 5-1**　一个 5 V 供电的超声波模块 ECHO 脚输出 5 V 脉冲，直接接 ESP32 的 GPIO 可以吗？在 ECHO 与 GPIO 之间串一颗 10 kΩ 电阻可以吗？应该怎么做？（参考答案见附录 C。）
