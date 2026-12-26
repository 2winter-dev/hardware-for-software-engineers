<!--meta
part: III
num: 10
title: 第一次上电
subtitle: 看懂电源面板，找到第一条出错的线
lead: 电源面板明明设了 5.00 V，按下输出后却只剩 0.30 V。是旋钮没调对，还是板子出问题了？先关输出，别急着把电流调大。这一章教你从两行读数追到接错的那根线。
goals: 分清过压、过流与反接 | 能按检查单独立复核低压接线 | 用压降区分电源、线缆与负载问题 | 从供电查到 ESP32 的启动脚和串口日志
seo_title: 第一次上电与 ESP32 启动故障排查
description: 电源设了 5 V，为什么一开输出就只剩 0.3 V？结合电压、电流和限流状态判断故障方向，再沿 ESP32 启动流程排查供电、启动脚与串口日志。
-->

## 10.1 三条红线：电压、电流、方向

在工作台上，先检查三个最容易出错的条件。它们可能同时出错。例如正负极接反后，芯片内部可能出现异常电流，电源跟着进入限流。

Table: 从事故倒推第一道防线

| 要问的问题 | 典型错误 | 先做什么 |
|---|---|---|
| 每个脚能承受多高的电压？ | 5 V 信号直接进 3.3 V GPIO | 对照接收端手册，必要时转换电平 |
| 哪条路径会流过多大电流？ | 电源正负相碰、输出脚互相对抗、舵机卡死 | 算工作与峰值电流，给支路配限流和过流保护 |
| 电流进出的方向对吗？ | 插头看似吻合，正负线序却相反 | 按插头的观察方向核对针号，空载量电压的正负 |

:::tip 面板上的 2 A 去了哪里？
5 V、额定 2 A 的稳压电源接上 1 kΩ 电阻，正常时只有 5 mA。2 A 表示供电能力。若误将输出调到 12 V，即使负载只取 12 mA，接在同一电源上的 5 V 模块也已经过压。电流没超限，不能证明电压正确。
:::

## 10.2 为什么 LED 旁边的电阻救不了整块板？

沿[第 9 章的红灯回路](ch9.html#ch9-4)走，电流必须经过 220 Ω 电阻。再画一条并联的芯片支路，看看流进芯片的电流有没有经过这只电阻。答案就在分叉口。

有些芯片内部有保护结构或寄生结，可以用一只从 GND 指向 VCC 的二极管近似理解。供电正常时这条路基本不导电。反接时，原本应低的 GND 反而比 VCC 高，结可能正向导通，电流只受这条回路上的阻抗和电源能力限制。

<figure class="fig">
<svg viewBox="0 0 680 228" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="左图电源正极接 VCC，芯片的寄生二极管反偏。右图极性接反，异常电流从 GND 经寄生二极管流向 VCC，绕过了 LED 支路。">
  <defs><marker id="ch10arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#a62d1d"/></marker></defs>
  <path d="M340 10V218" stroke="#c9c0ae"/>
  <g transform="translate(16 0)">
    <text x="154" y="22" text-anchor="middle" class="lb acc">正常供电</text>
    <path d="M34 55H250V95 M250 135V173H34 M34 55V91 M34 137V173 M130 55V82 M130 112V131 M130 151V173" fill="none" stroke="#151515" stroke-width="1.6"/>
    <circle cx="34" cy="114" r="23" stroke="#151515" fill="#fff"/>
    <text x="34" y="109" class="lb" text-anchor="middle">+</text><text x="34" y="131" class="lb" text-anchor="middle">−</text>
    <text x="34" y="46" text-anchor="middle" class="sml lb">VCC</text><text x="34" y="190" text-anchor="middle" class="sml lb">GND</text>
    <rect x="121" y="82" width="18" height="30" stroke="#151515" fill="#fff" stroke-width="1.5"/>
    <text x="147" y="101" class="sml">220 Ω</text>
    <path d="M120 131H140L130 151Z M119 151H141 M146 133L155 124H151 M146 141L155 132H151" fill="none" stroke="#151515" stroke-width="1.5"/>
    <text x="163" y="145" class="sml">LED</text>
    <circle cx="130" cy="55" r="3"/><circle cx="130" cy="173" r="3"/>
    <rect x="205" y="67" width="90" height="96" rx="4" fill="none" stroke="#8a8578" stroke-dasharray="3 3"/>
    <path d="M236 134H264L250 96Z M234 96H266" fill="#eee9df" stroke="#151515" stroke-width="1.6"/>
    <text x="220" y="83" class="tiny mut">芯片</text>
    <text x="154" y="212" text-anchor="middle" class="sml acc lb">内部结反偏，LED 支路有限流电阻</text>
  </g>
  <g transform="translate(356 0)">
    <text x="154" y="22" text-anchor="middle" class="lb wrn">反接示意 · 切勿实试</text>
    <path d="M130 55V82 M130 112V131 M130 151V173" fill="none" stroke="#8a8578" stroke-width="1.6"/>
    <path d="M34 138V173H250V135 M250 96V55H34V91" fill="none" stroke="#a62d1d" stroke-width="2.4"/>
    <path d="M127 55H60" fill="none" stroke="#a62d1d" stroke-width="2.4" marker-end="url(#ch10arrow)" />
    <path d="M45 173H104" stroke="#a62d1d" stroke-width="2.4" marker-end="url(#ch10arrow)"/>
    <circle cx="34" cy="114" r="23" stroke="#a62d1d" fill="#fff"/>
    <text x="34" y="109" class="lb wrn" text-anchor="middle">−</text><text x="34" y="131" class="lb wrn" text-anchor="middle">+</text>
    <text x="34" y="46" text-anchor="middle" class="sml lb">VCC</text><text x="34" y="190" text-anchor="middle" class="sml lb">GND</text>
    <rect x="121" y="82" width="18" height="30" stroke="#8a8578" fill="#fff" stroke-width="1.5"/>
    <text x="147" y="101" class="sml mut">220 Ω</text>
    <path d="M120 131H140L130 151Z M119 151H141 M146 133L155 124H151 M146 141L155 132H151" fill="none" stroke="#8a8578" stroke-width="1.5"/>
    <text x="163" y="145" class="sml mut">LED</text>
    <circle cx="130" cy="55" r="3" fill="#a62d1d"/><circle cx="130" cy="173" r="3" fill="#a62d1d"/>
    <rect x="205" y="67" width="90" height="96" rx="4" fill="none" stroke="#a62d1d" stroke-dasharray="3 3"/>
    <path d="M236 134H264L250 96Z M234 96H266" fill="#f4c9c0" stroke="#a62d1d" stroke-width="2"/>
    <text x="220" y="83" class="tiny wrn">芯片</text>
    <path d="M277 138V94" stroke="#a62d1d" stroke-width="2" marker-end="url(#ch10arrow)"/>
    <text x="154" y="212" text-anchor="middle" class="sml wrn lb">内部结正偏，红色路径绕开 220 Ω</text>
  </g>
</svg>
<figcaption>比较两张图时只看电源圆圈里的正负号。器件方向没动，右图却多了一条危险的导电路径。图中省略了芯片正常工作的其他支路，实际保护结构以具体芯片为准。</figcaption>
</figure>

反接还可能损坏有极性的电容。防反接要在电源入口考虑，例如防呆插头与按电流、压降、散热选型的防反接电路。保险丝主要处理过流，不能代替极性检查。详见 [ADI 对反接时芯片内部电流路径的说明](https://www.analog.com/en/resources/analog-dialogue/articles/2020/01/16/15/21/protecting-and-powering-automotive-electronics-systems-with-no-switching-noise.html)。

## 10.3 上电前四步：给每一步一个停止条件

:::lab 第一次合上输出之前
1. **断电查线。** 拔掉 USB、电池和其他可能供电的线。确认无残压后，检查各电源轨对地、相邻排针间有没有意外低阻。看清芯片方向、电容极性和焊桥。持续低阻且无法解释，停。
2. **空载验电源。** 负载先放一边。查手册的推荐输入范围，核对电源设置。用直流电压档量到线缆末端，黑笔接预期地、红笔接预期正端。符号或数值不符，停。确认后关闭输出。
3. **接最小系统。** 核对启动峰值、电源能力和线路额定值，按负载设置限流。接好这一阶段所需的全部线，检查没有第二路向板子供电。电压、电流预算说不清，停。
4. **上电看结果。** 打开输出，看电压、电流、指示和日志。出现意外持续限流、掉压、异味、异常升温或失控动作，立即切断供电。不要用手摸芯片试温。每次增加一个模块，先断电再回到第一步。
:::

**对照第 9 章**。只有 LED 和 220 Ω 时，预期约 6 mA，10 mA 限流留出了空间。换成开发板，启动时还要给电容充电、运行固件、启动无线电。沿用 10 mA 可能让板子反复复位。两次实验各有自己的电流预算。

## 10.4 不启动？按这棵树查

电路没有明显危险征兆时，沿左栏往下测。某个条件不满足就停在那一行，断电后处理，再从第一行开始。这里以 USB 供电的经典 ESP32 开发板为例。

<figure class="fig">
<svg viewBox="0 0 660 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="供电、稳压、启动脚、串口、应用五级排查流程。每行正常向下查，异常向右查。">
<defs><marker id="down10" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#0c5563"/></marker></defs>
<text x="128" y="19" text-anchor="middle" class="acc lb">通过 ↓ 继续</text>
<text x="447" y="19" text-anchor="middle" class="wrn lb">异常 → 停在本层排查</text>
<g fill="#e9f0ee" stroke="#0c5563">
<rect x="14" y="32" width="228" height="36" rx="4"/><rect x="14" y="86" width="228" height="36" rx="4"/><rect x="14" y="140" width="228" height="36" rx="4"/><rect x="14" y="194" width="228" height="36" rx="4"/><rect x="14" y="248" width="228" height="36" rx="4"/>
</g>
<g text-anchor="middle" class="lb">
<text x="128" y="55">① 板端输入电压正常？</text><text x="128" y="109">② 3V3 轨有约 3.3 V？</text><text x="128" y="163">③ EN 释放、启动脚正确？</text><text x="128" y="217">④ 能看见清晰的启动日志？</text><text x="128" y="271">⑤ 能看到自己的第一条日志？</text>
</g>
<g stroke="#0c5563" stroke-width="1.5" marker-end="url(#down10)">
<path d="M128 68V83"/><path d="M128 122V137"/><path d="M128 176V191"/><path d="M128 230V245"/>
<path d="M242 50H280"/><path d="M242 104H280"/><path d="M242 158H280"/><path d="M242 212H280"/><path d="M242 266H280"/>
</g>
<g fill="#f9ebe7" stroke="#a62d1d">
<rect x="285" y="32" width="358" height="36" rx="4"/><rect x="285" y="86" width="358" height="36" rx="4"/><rect x="285" y="140" width="358" height="36" rx="4"/><rect x="285" y="194" width="358" height="36" rx="4"/><rect x="285" y="248" width="358" height="36" rx="4"/>
</g>
<g text-anchor="middle">
<text x="464" y="55">查 USB 口、线缆、插头与电源保护</text>
<text x="464" y="109">断电移除外设，查稳压器与 3V3 对地低阻</text>
<text x="464" y="163">查 EN 是否被拉低，BOOT 按钮有无卡住</text>
<text x="464" y="217">选对串口与 115200 波特，查驱动、启动配置</text>
<text x="464" y="271">查程序是否已上传，给初始化前后各加一行日志</text>
</g>
</svg>
<figcaption>把板子分成五层检查。供电异常时，串口乱码不能单独证明波特率错了。复位瞬间的短暂跌落也可能被万用表漏掉。</figcaption>
</figure>

### 看上去都是欠压，下一步却不同

Table: 同一负载附近的三份示例记录

| 电源端 | 负载端 | 推断与下一步 |
|---|---|---|
| 5.00 V，0.40 A，CV | 4.60 V | 线缆和接头合计丢掉 0.40 V，往返等效 1 Ω。断电换短线复测 |
| 0.30 V，0.50 A，CC | 约 0.30 V | 关输出。此时端口电压与电流之比只有 0.6 Ω，先查短接、反接 |
| 面板 5.00 V，CV | 稳态 5 V，偶发重启 | 查复位原因，先断电移除会突发取电的外设。有条件再用示波器抓瞬态 |

表里第一行的 1 Ω 来自 `(5.00 − 4.60) / 0.40`。先在电源正负端量一次，再在负载正负端量一次，二者都要在**同一负载状态**下测。只量空载电压，线里几乎没有电流，坏接头也可能显得很正常。

## 10.5 事故复盘三例

以下是三个推演案例。先停在症状处，写下你最想量的一个量，再看后文。

:::pit 只看标称电压
某执行器允许的输入最高为 8.4 V。有人想用标称 11.1 V 的三串电池。按每节充满 4.2 V 算，整包最高 12.6 V，已超过上限。上电前就能判定不能直连。即使换成两串，也要核对满电、欠压、瞬态和保护余量。
:::

:::pit 模块亮了，信号脚也安全吗？
5 V 超声波模块可能从 ECHO 输出接近 5 V 的脉冲。普通万用表读到的平均值很低，也不代表峰值能进 ESP32。查发送端的最高输出和接收端允许范围，再选分压或转换器，见[第 5 章](ch5.html)。
:::

:::pit 单颗舵机正常，两颗一起就乱
分别给两颗总线舵机发 PING，都在 ID 1 应答。合在一起后，两颗可能同时执行同一命令，应答也可能相互干扰。断电拆开，逐颗按手册分配唯一 ID，重新读回并贴标签。先用无动作查询，再做空载小角度测试。
:::

:::sw 软件工程师视角
把「上一次正常」存成可回退的版本。记录板型、固件版本、接线照片、供电方式和空闲电流。每次只加一个完整功能。某一步失败时，先断电退回上一个版本，确认同样的测试还能通过。
:::

## 本章小结

- 看懂电压、电流、极性三项约束，电阻只能约束流经自身的电流。
- 断电查线、空载验电源、接最小系统、上电看结果。每次改线先断电。
- 先查输入和稳压，再查启动脚、串口和程序。要区分电源掉压与线缆损耗，带载比较两端电压。

**练习 10-1**　给一块新接好的板子上电，你的可调电源（CV 5.00 V，CC 0.50 A）一开输出，电压立刻掉到 0.3 V、电流顶在 0.50 A、电源发热。请判断最可能发生了什么，并说出接下来按顺序做哪三件事。（参考答案见附录 C。）
