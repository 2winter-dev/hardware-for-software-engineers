<!--meta
updated: 2026-12-27
change: 增加第一次上电的测点、停机条件和故障排查。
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

把第 9 章的面包板拿回来，先别把供电线接上。请你用笔指着电源正端，沿着红线、电阻、LED、黑线，一路找到负端。找不到下一段线的地方，往往就是你刚才凭印象接过去的地方。

Table: 从事故倒推第一道防线

| 要问的问题 | 典型错误 | 先做什么 |
|---|---|---|
| 每个脚能承受多高的电压？ | 5 V 信号直接进 3.3 V GPIO | 对照接收端手册，必要时转换电平 |
| 哪条路径会流过多大电流？ | 电源正负相碰、输出脚互相对抗、舵机卡死 | 算工作与峰值电流，给支路配限流和过流保护 |
| 电流进出的方向对吗？ | 插头看似吻合，正负线序却相反 | 按插头的观察方向核对针号，空载量电压的正负 |

:::tip 面板上的 2 A 去了哪里？
5 V、额定 2 A 的稳压电源接上 1 kΩ 电阻，正常时只有 5 mA。2 A 表示供电能力。若误将输出调到 12 V，即使负载只取 12 mA，接在同一电源上的 5 V 模块也已经过压。电流没超限，不能证明电压正确。
:::

### 把这三个问题用在刚搭好的灯上

拿出昨天写的阻值，假设是 220 Ω。电源设 3.30 V，红灯导通时暂按 2.0 V 算，预期电流约 5.9 mA。核对这颗灯的型号和允许电流，电源限流先设 10 mA。最后指给自己看，哪条轨通到正极，LED 的哪只脚接在电阻之后，哪只脚接回负端。

如果手里的电源只有一个电压调节旋钮，先暂停这次上电。你仍然可以按下面的步骤检查没通电的部分，然后转到[第 11 章](ch11.html)用开发板控制灯。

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

### 按下输出键的那一刻，看哪儿

先把电源的开关放在手边。让灯和面板同时落在视线里。找一张纸，画三列，写「上电前的预期、刚开输出、稳定以后」。不会判断时，先关输出再想。下表是按第 9 章的模型推演的几种情况，只用来练习读表，不要故意接错线。

| 刚看到的现象 | 这时候能判断什么 | 下一步 |
|---|---|---|
| 约 3.30 V、6 mA，灯亮 | 电源在恒压，电流大致合预期 | 用第 9 章的 b4、b8、b10 三个点复核实际压降 |
| 约 3.30 V，灯灭，电流接近零 | 回路可能断了，也可能是面板分辨率不够 | 关输出、确认无残压，按 a4 到 a10 的顺序找断点，再看 LED 极性 |
| 电流停在 10 mA，电压低于设定值 | 这条支路和预期不符 | 关输出，拔掉供电线。查限流电阻是否插在同一列、两条电源轨是否有跨接 |
| 电源显示保护或输出自动关掉 | 仪器检测到了异常，不能从这一个提示定因 | 先断开负载，按电源手册查保护类型，别反复按输出键 |

**如果断电检查都正常，下一次只改一个地方。** 例如怀疑是跳线，换一根已测通的，保持其他线、元件和设置不动。重新检查，再上电。这样灯重新亮起来时，才知道该把哪根线放进坏件盒。也可以打开[上电前的十问](appendix-d.html#appendix-d-9)，检查一项勾一项。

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

### 针脚挤在一起，怎么量才稳

板子上的排针很密，笔尖滑一下就可能同时碰到两脚。先断电，确认无残压，给目标电源脚和对应的地各套一根带绝缘外壳的母头引线，另一端固定到分开的测试点。先接好黑笔和红笔，黑笔 COM，红笔 VΩ，量直流电压。检查线头不会相碰，再按原来的接法供电。要动夹子就关电。

手头只有一块表时，先记电源端，断电再把两笔挪到负载端，重新运行相同程序、相同动作。两次工作状态不同，就把它们分开记。比如一次测空闲，另一次测舵机启动，这两个值的差不能直接当成线损。

**USB 供电的板子没有电源面板。** 可以先看电脑有没有识别新端口，再量板上 3V3 对 GND 的直流电压。若 3V3 明显偏低，先断开 USB，撤掉所有外接模块，确认板型和引脚，换一根已知正常的数据线复测。裸板仍异常就停在这里，别再往下接传感器。若读数接近 3.3 V，下一步是检查串口和复位，方法在[第 11 章](ch11.html#ch11-5)。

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
给刚刚亮起来的灯留个档。照片拍到孔号，记录板型、供电方式、空闲电流、固件版本。下一次接入模块后出了问题，先断电，按照片接回去，再做一次同样的测试。能回到原来的结果，排查范围就缩小到了新加的部分。
:::

## 本章小结

- 看懂电压、电流、极性三项约束，电阻只能约束流经自身的电流。
- 断电查线、空载验电源、接最小系统、上电看结果。每次改线先断电。
- 先查输入和稳压，再查启动脚、串口和程序。要区分电源掉压与线缆损耗，带载比较两端电压。

**练习 10-1**　给一块新接好的板子上电，你的可调电源（CV 5.00 V，CC 0.50 A）一开输出，电压立刻掉到 0.3 V、电流顶在 0.50 A、电源发热。请判断最可能发生了什么，并说出接下来按顺序做哪三件事。（参考答案见附录 C。）
