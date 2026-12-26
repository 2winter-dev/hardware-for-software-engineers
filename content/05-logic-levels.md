<!--meta
part: II
num: 5
title: 0 与 1 的电压学
subtitle: 逻辑电平、上下拉与接口
lead: 软件里的 0 和 1 是公理；硬件里的 0 和 1 是电压区间，还带误差、噪声、上拉和「禁区」。这一章讲的是数字电路真正的接口规范——也是新手烧板的第一大来源。
goals: 说清 Vih / Vil / 噪声容限，知道为什么 5 V 输出不能直接进 3.3 V 引脚 | 分清推挽与开漏输出，会算上拉电阻，理解「线与」总线 | 说清浮空输入为什么是灾难，会用上拉/下拉给引脚一个确定的默认值 | 能列出 5 V 与 3.3 V 互连的五种方案并选出正确的
seo_title: GPIO 逻辑电平、上下拉与电平转换
description: 数字输入收到 1.6 V，程序会读到什么？在门限图上找出高低电平之间的不确定区，理解开漏输出为何需要上拉，比较 5 V 与 3.3 V 接口的转换方案。
-->

## 5.1 0 和 1 不是一个电压，是一个区间

数字芯片不关心「精确是 3.3 V」，它只分两档：

- 输入电压低于 `VIL`（输入低电平上限）→ 认定为 0；
- 输入电压高于 `VIH`（输入高电平下限）→ 认定为 1；
- 夹在中间？**不确定。** 芯片可能读成 0，也可能读成 1，甚至随温度、噪声来回跳。

以[经典 ESP32 的数据手册](https://documentation.espressif.com/ESP32_DataSheet_en.pdf)中直流特性为例，3.3 V 供电时，低电平上限 `VIL(max) = 0.25 × VDD = 0.825 V`，高电平下限 `VIH(min) = 0.75 × VDD = 2.475 V`。这两条边界是判定保证，实际翻转点可能在两者之间。

<figure class="fig fig-pair-fig">
<div class="pair">
<div class="pair-pane abstract">
<span class="pair-tag">抽象电路图</span>
<svg viewBox="0 0 660 206" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="3.3V 逻辑电平的门限区间与过压区">
  <text x="70" y="34" class="sml lb">输入引脚看到的电压</text>
  <rect x="70" y="52" width="86" height="36" fill="#e9f0ee" stroke="#0c5563"/>
  <rect x="156" y="52" width="164" height="36" fill="#f9ebe7" stroke="#a62d1d"/>
  <rect x="320" y="52" width="104" height="36" fill="#e9f0ee" stroke="#0c5563"/>
  <rect x="424" y="52" width="166" height="36" fill="#f3d9d3" stroke="#a62d1d" stroke-width="1.4"/>
  <text x="113" y="75" text-anchor="middle" class="sml acc lb">低电平 0</text>
  <text x="238" y="75" text-anchor="middle" class="sml wrn lb">不确定区（禁区）</text>
  <text x="372" y="75" text-anchor="middle" class="sml acc lb">高电平 1</text>
  <text x="507" y="75" text-anchor="middle" class="sml wrn lb">超过电源电压</text>
  <line x1="70" y1="88" x2="70" y2="98" stroke="#151515"/><text x="70" y="114" text-anchor="middle" class="sml mut">0 V</text>
  <line x1="156" y1="88" x2="156" y2="98" stroke="#151515"/><text x="156" y="114" text-anchor="middle" class="sml mut">0.8 V</text>
  <line x1="320" y1="88" x2="320" y2="98" stroke="#151515"/><text x="320" y="114" text-anchor="middle" class="sml mut">2.5 V</text>
  <line x1="424" y1="88" x2="424" y2="98" stroke="#151515"/><text x="424" y="114" text-anchor="middle" class="sml mut">3.3 V</text>
  <line x1="590" y1="88" x2="590" y2="98" stroke="#151515"/><text x="590" y="114" text-anchor="middle" class="sml wrn">5.0 V</text>
  <line x1="70" y1="96" x2="590" y2="96" stroke="#151515" stroke-width="1.2"/>
  <text x="156" y="140" text-anchor="middle" class="tiny mut">VIL</text>
  <text x="320" y="140" text-anchor="middle" class="tiny mut">VIH</text>
  <text x="424" y="140" text-anchor="middle" class="tiny mut">VDD</text>
  <text x="70" y="172" class="sml">ESP32（3.3 V CMOS）：VIL ≤ 0.25 × VDD ≈ 0.8 V，VIH ≥ 0.75 × VDD ≈ 2.5 V</text>
  <text x="70" y="192" class="sml wrn">5 V 输出直接接进来，落在「过压」区：引脚可能损坏</text>
</svg>
</div>
<div class="pair-pane concrete">
<span class="pair-tag">形象对照图</span>
<svg viewBox="0 0 660 216" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="形象对照：3.3V 输入口像限高 3.3V 的门，5V 的车会把杆撞断"><line x1="24" y1="172" x2="640" y2="172" stroke="#151515" stroke-width="2"/><rect x="24" y="174" width="616" height="6" fill="#e6dfcf"/><rect x="176" y="50" width="14" height="122" rx="0" fill="#c9c2b2" stroke="#6f6a5f" stroke-width="1.6"/><rect x="470" y="50" width="14" height="122" rx="0" fill="#c9c2b2" stroke="#6f6a5f" stroke-width="1.6"/><rect x="170" y="46" width="320" height="8" rx="0" fill="#151515" stroke="#151515" stroke-width="0"/><rect x="190" y="86" width="280" height="12" rx="0" fill="#fbfaf6" stroke="#151515" stroke-width="1.4"/><rect x="196" y="86" width="16" height="12" rx="0" fill="#c0392b" stroke="#c0392b" stroke-width="0"/><rect x="228" y="86" width="16" height="12" rx="0" fill="#c0392b" stroke="#c0392b" stroke-width="0"/><rect x="260" y="86" width="16" height="12" rx="0" fill="#c0392b" stroke="#c0392b" stroke-width="0"/><rect x="292" y="86" width="16" height="12" rx="0" fill="#c0392b" stroke="#c0392b" stroke-width="0"/><rect x="324" y="86" width="16" height="12" rx="0" fill="#c0392b" stroke="#c0392b" stroke-width="0"/><rect x="356" y="86" width="16" height="12" rx="0" fill="#c0392b" stroke="#c0392b" stroke-width="0"/><rect x="388" y="86" width="16" height="12" rx="0" fill="#c0392b" stroke="#c0392b" stroke-width="0"/><rect x="420" y="86" width="16" height="12" rx="0" fill="#c0392b" stroke="#c0392b" stroke-width="0"/><rect x="452" y="86" width="16" height="12" rx="0" fill="#c0392b" stroke="#c0392b" stroke-width="0"/><rect x="204" y="54" width="88" height="26" rx="3" fill="#fbfaf6" stroke="#151515" stroke-width="1.4"/><text x="248" y="72" class="sml lb" text-anchor="middle">限高 3.3 V</text><text x="320" y="190" class="sml mut" text-anchor="middle">0 V（GND）</text><path d="M208 166 L208 146 Q 208 136 220 136 L236 136 L250 114 L290 114 L304 136 L318 136 Q 326 136 326 146 L326 166 Z" fill="#e9f0ee" stroke="#0c5563" stroke-width="1.8" stroke-linejoin="round"/><path d="M254 118 L286 118 L292 134 L248 134 Z" fill="#fbfaf6" stroke="#0c5563" stroke-width="1.2"/><circle cx="238" cy="166" r="10" fill="#151515" stroke="#151515" stroke-width="1"/><circle cx="298" cy="166" r="10" fill="#151515" stroke="#151515" stroke-width="1"/><circle cx="238" cy="166" r="4" fill="#c9c2b2" stroke="#c9c2b2" stroke-width="0"/><circle cx="298" cy="166" r="4" fill="#c9c2b2" stroke="#c9c2b2" stroke-width="0"/><text x="266" y="110" class="sml lb" text-anchor="middle" fill="#0c5563">3.3 V 信号</text><text x="164" y="128" class="sml lb" text-anchor="end" fill="#2f5a37">✓ 通过</text><rect x="340" y="58" width="92" height="92" rx="2" fill="#f9ebe7" stroke="#a62d1d" stroke-width="1.8"/><rect x="432" y="102" width="34" height="48" rx="2" fill="#f9ebe7" stroke="#a62d1d" stroke-width="1.8"/><rect x="440" y="108" width="18" height="16" rx="1" fill="#fbfaf6" stroke="#a62d1d" stroke-width="1.2"/><circle cx="358" cy="166" r="11" fill="#151515" stroke="#151515" stroke-width="1"/><circle cx="416" cy="166" r="11" fill="#151515" stroke="#151515" stroke-width="1"/><circle cx="452" cy="166" r="11" fill="#151515" stroke="#151515" stroke-width="1"/><circle cx="358" cy="166" r="4.5" fill="#c9c2b2" stroke="#c9c2b2" stroke-width="0"/><circle cx="416" cy="166" r="4.5" fill="#c9c2b2" stroke="#c9c2b2" stroke-width="0"/><circle cx="452" cy="166" r="4.5" fill="#c9c2b2" stroke="#c9c2b2" stroke-width="0"/><text x="386" y="78" class="sml lb" text-anchor="middle" fill="#a62d1d">5 V 传感器</text><text x="386" y="112" class="big lb" text-anchor="middle" fill="#a62d1d">5 V</text><polygon points="342,80 356,86 346,92 360,98 342,104" fill="#a62d1d"/><path d="M436 80 L424 86 L434 92 L420 98 L438 104" fill="none" stroke="#a62d1d" stroke-width="2.2" stroke-linejoin="round"/><path d="M360 70 l6 -10 l3 8 l9 -7 l-2 9 l10 1" fill="none" stroke="#a62d1d" stroke-width="1.6" class="anim-blink"/><text x="386" y="144" class="sml lb" text-anchor="middle" fill="#a62d1d">✗ 过压</text><text x="590" y="30" class="sml lb" text-anchor="middle">输入口看到的电压</text><rect x="570" y="151.51999999999998" width="18" height="20.480000000000018" rx="0" fill="#dcebe0" stroke="#8fbfa0" stroke-width="1"/><rect x="570" y="120.8" width="18" height="30.719999999999985" rx="0" fill="#f4ead6" stroke="#d9c49a" stroke-width="1"/><rect x="570" y="87.52" width="18" height="33.28" rx="0" fill="#cfe6ea" stroke="#0c5563" stroke-width="1"/><rect x="570" y="44.0" width="18" height="43.519999999999996" rx="0" fill="#f3d4cd" stroke="#a62d1d" stroke-width="1"/><text x="594" y="168" class="tiny">0 区：判 0</text><text x="594" y="137" class="tiny mut">不确定</text><text x="594" y="105" class="tiny">1 区：判 1</text><text x="594" y="66" class="tiny wrn">过压风险</text><line x1="564" y1="87.5" x2="570" y2="87.5" stroke="#151515" stroke-width="1.4"/><text x="562" y="91.52" class="mono tiny" text-anchor="end">3.3</text><text x="562" y="174.0" class="mono tiny" text-anchor="end">0</text><text x="36" y="210" class="sml mut">3.3 V 的门框撑不住 5 V 的车：5 V 信号进 3.3 V 引脚前，必须先分压或做电平转换。</text></svg>
</div>
</div>
<figcaption>限高杆代表按 3.3 V 接口设计的目标范围。图中的 3.3 V 是供电电压，超过它不代表立即击穿。5 V 已经超出这款芯片的输入规格。</figcaption>
</figure>

- **噪声容限**。发送端保证输出高电平至少 `VOH(min) = 2.8 V`，接收端要求至少 2.475 V，高电平余量只有 `2.8 − 2.475 = 0.325 V`。低电平反过来算，用 `VIL(max) − VOL(max)`。留意保证值对应的负载电流。
- **耐受范围**。这款芯片高电平输入上界为 `VDD + 0.3 V`。3.3 V 供电时是 3.6 V，不能接 5 V。掉电后也不能照搬 3.6 V。

## 5.2 GPIO 的几种模式：给引脚一个确定的默认值

芯片内部一个 GPIO 引脚，可配置成下面几种状态：

| 模式 | 行为 | 典型用途 | 坑 |
|---|---|---|---|
| 浮空输入 | 完全不驱动，听外部信号 | 外接已有强驱动源的信号 | **悬空时电压随机**，像天线一样收噪声 |
| 上拉输入 | 内部经约 45 kΩ 接到 VDD | 按键对地、开漏总线 | 内部上拉较弱，长线/高速不够 |
| 下拉输入 | 内部经约 45 kΩ 接到 GND | 按键接 VDD | 同上 |
| 推挽输出 | 主动输出高或低，两个管子轮流导通 | 点 LED、驱动数字输入 | 两个推挽输出不能直接并线（打架） |
| 开漏输出 | 只能主动拉低；拉高靠外部上拉电阻 | I2C、中断线、多设备共享 | 释放后无上拉会浮空 |

**为什么浮空是灾难**：引脚等效于一个几十 pF 的电容加极高阻抗，环境里的电磁噪声足以把它推到 0 和 1 之间来回。现象是：按键没按，计数器自己加；电机一转，串口就乱码。要保证信号始终有驱动，或用上拉或下拉给它一个确定的默认值。

按键等慢速输入可以先用内部上拉。经典 ESP32 GPIO34–39 无内部上下拉。I2C 这样的开漏总线要同时考虑拉低电流和上升时间，才能确定上拉电阻的范围。

:::tip 同一块板，为什么 100 kHz 正常，400 kHz 却偶发超时
假设总线上拉到 3.3 V，总电容 100 pF，所有设备都能在灌入 3 mA 时把低电平保持在 0.4 V 以内。

1. 阻值太小，拉低费力。`Rmin = (3.3 − 0.4) / 0.003 ≈ 967 Ω`，所选电阻要**不小于**这个值。
2. 阻值太大，释放后上升太慢。由第 2 章的 RC 曲线，从 30% 升到 70% 所需时间约为 `0.8473 × R × C`。4.7 kΩ 对应 398 ns，满足标准模式 1000 ns 的上限，超过快速模式的 300 ns。
3. 两块模块如果在同一根线上各带一个 4.7 kΩ 上拉，等效只有 2.35 kΩ。若总电容仍是 100 pF，上升时间约 199 ns。再接模块，电容也会变，记得重新核算。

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
<figcaption>开漏输出只能拉低，不能主动拉高；高电平由外部上拉电阻提供。这条线把很多设备「线与」在一起：任何一个拉低，整条线就是低，适合共享总线与中断线。</figcaption>
</figure>

开漏输出有三个直接后果：

1. **高电平靠上拉**：所以波形上升沿是 RC 充电曲线，而不是由芯片直接驱动——速度取决于 R 和总线电容。
2. **线与（Wired-AND）**：多个设备的开漏脚直接并到同一根线，谁都可以把它拉低，谁都不打架；只有全部放开时，上拉电阻才让线回到高。I2C 的 ACK、SDA、SCL 都是这个原理。
3. **可以做电平转换**：如果上拉电阻接到 5 V，而芯片引脚是 5 V 容忍的开漏脚，总线上就是 5 V——但这要看芯片手册是否「5 V tolerant」，ESP32 的 GPIO **不是**。

:::sw 软件工程师视角：上拉、开漏、三态就是默认值和 null
- 上拉电阻 = **默认值**：没人发言时，总线是 1；
- 开漏 = **只能反对，不能赞成**：每个设备只能拉低（投一票否），沉默即通过；这就是 reset 线的经典接法；
- 三态输出 = **没有主人**（类似 `null`）：既不驱动高也不驱动低，把线让给别人——推挽输出强行并线会短路，就像两个线程同时写同一块内存且各不相同；
- 浮空输入像**未初始化变量**。即使连续两次读到同一个值，也不能相信下次还一样。
:::

## 5.4 5 V 与 3.3 V 互连的五种方案

| 方向 | 方案 | 适用场景 | 代价 / 限制 |
|---|---|---|---|
| 5 V → 3.3 V | 电阻分压，上 10 kΩ、下 15 kΩ | 慢速高阻单向输入 | 查高低电平与容差，见 2.3 节 |
| 5 V → 3.3 V | 3.3 V 供电且输入耐 5 V 的缓冲器 | 单向数字信号 | 查具体型号与掉电条件 |
| 3.3 V → 5 V | 5 V 供电、TTL 门限的缓冲器 | 驱动 5 V 逻辑 | 核对输入门限和输出负载 |
| 双向开漏 | 两侧上拉的 MOSFET 转换电路 | I2C | 两侧均需验算上拉和电容 |
| 方向明确 | 双电源、带方向控制的转换器 | SPI 等推挽接口 | MISO 与 MOSI 的方向相反 |

**最稳的答案是查手册**：确认 5 V 侧输出高电平 `VOH`，3.3 V 侧的绝对最大输入电压和 `VIH`；两边都满足再直连，否则上电平转换。电源 5 V 同理——别把外部 5 V 直接接到 3V3 引脚，那是绕过稳压器往 3.3 V 轨灌电压。

## 5.5 接口设计的五条清单

1. **每个输入都有确定默认值**：内部上拉/下拉或外部电阻，不留浮空脚。
2. **不用的引脚**先查芯片和板级原理图，按推荐方式禁用输入或设置偏置，不能一律设为输出。
3. **启动脚要查 strapping**：ESP32 的 GPIO0 / 2 / 5 / 12 / 15 在复位时参与配置采样，各脚作用不同。先避开会干扰默认电平的外设（第 11 章细讲）。
4. **长线先降速**，保证信号有合适的回流路径，根据实际波形和接口规范选终端与保护元件。
5. **断电改线**，核对 GND、电源、信号再通电。普通 GPIO 接口没有热插拔保证。

:::pit 踩坑实录：没人碰的计数器为什么自己加一
一位同学把霍尔传感器模块的 OUT 接到了 ESP32 的 GPIO，传感器是「开漏输出，需要上拉」，但他既没开内部上拉也没加外部电阻。代码跑起来后，计数器每隔几秒自己 +1；用手摸了摸线，数字跳得更欢。原因：引脚浮空，线当成了天线，收进来的工频噪声偶尔跨过 VIH。接上 10 kΩ 上拉到 3.3 V 后，一切安静。**凡是「我没碰它它自己变」的输入，先怀疑浮空。**
:::

:::lab 动手实验 · 按下为什么读到 0
经典 ESP32 DevKit，Arduino-ESP32 3.x。先不接外设，上传以下代码。确认 GPIO23 已设为输入后，断电，再把常开按键与 1 kΩ 电阻串联，接在 GPIO23 与 GND 之间。四脚按键先用通断档找到按下才导通的两个脚。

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

打开 115200 波特串口，松开应显示 `released`，按住时显示 `pressed`。约 45 kΩ 内部上拉与 1 kΩ 串联分压，按住时约 `3.3 × 1 / 46 = 0.072 V`。若一直按下，先检查是否误接了按键内部常通的一对脚。这里每次报告状态，统计按下次数还需要消抖与边沿检测。
:::

## 本章小结

- 0 和 1 是电压区间：ESP32 约 `VIL ≤ 0.8 V`、`VIH ≥ 2.5 V`；中间是不确定区，5 V 落在过压区。
- 推挽输出主动驱动高低；开漏只能拉低，靠上拉回到高，因此能「线与」、能挂共享总线。
- 无驱动时输入可能浮空，按需求加上拉或下拉。
- 5 V 与 3.3 V 互连优先选专用电平转换；分压只适合慢速单向高阻输入；串电阻不能解决过压。
- 不用的脚、启动脚、长线、热插拔各有清单，一查便知。

**练习 5-1**　一个 5 V 供电的超声波模块 ECHO 脚输出 5 V 脉冲，直接接 ESP32 的 GPIO 可以吗？在 ECHO 与 GPIO 之间串一颗 10 kΩ 电阻可以吗？应该怎么做？（参考答案见附录 C。）
