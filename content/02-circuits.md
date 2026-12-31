<!--meta
updated: 2026-12-31
change: 把电压和时间分开调，比较电流、功率和电阻上转成热的能量。
part: I
num: 2
title: 电路的语言
subtitle: 从串联、并联到分压和电容充放电
lead: 两只电阻接在 5 V 电源上，万用表显示 3.33 V。表笔没挪，电源没换，只多接了一只电阻，读数就变成了 2 V。这只电阻接在了哪儿？试着在图上找出多出来的那条路。
goals: 顺着导线找出哪些点相通，判断电流在哪里分岔 | 算出分压电路接上负载前后的电压 | 从曲线上读出电容充到指定电压要等多久 | 分清电路里的地和保护地，了解漏电保护的局限和跨步电压的危险
seo_title: 看懂串并联、分压和 RC 电路图
description: 从电路图里找出节点和回路，算一算分压器接上负载后输出会变多少。拖动电阻和电容的滑块，观察一个时间常数后电容充到了几伏。
-->

## 2.1 读图先认三件事

一张原理图能告诉你元件之间怎么连，却未必能告诉你零件摆在哪儿。图上隔得很远的两只电阻，装在板子上可能紧挨着。要看懂图，先挑一只电阻，顺着两只脚往外找。

- **先找节点。** 暂时忽略导线电阻，沿着导线一路走，不用穿过任何元件就能到达的地方，都属于同一个节点。它们的电位相同。
- **再认元件。** 比如标着 R1 的电阻，两只脚通常分属两个节点。分别记下节点名，就知道该把表笔放在哪儿量它的压降了。
- **最后绕一圈。** 从电源负端出发，穿过电源到正端，再沿着元件和导线走回起点，就找到了一条回路。沿途电位升高记正，降低记负。回到原处，所有变化加起来应当是零，写成 `ΣU = 0`。

用笔描线时，碰到实心圆点，沿着每条岔路都描一遍。两条线画了个十字，交叉处却没有圆点，在现在常见的原理图里通常表示两条线各走各的。描到电阻 R1 就停下，换一种颜色，从电阻另一头继续描。

有时一条线画到 `3V3` 就停了，另一处也有一条线标着 `3V3`。这种给连线取的名字叫**网络标签**。只要两个标签在同一个有效范围内，它们就代表同一个节点。遇到跨页的图，先看看这个名字只在本页有效，还是整套图纸通用。

### 线一多就看花了眼？把每只电阻接在哪儿写下来

在纸上画出 `5 V → R1 → A → R2 → GND`。沿着 R1 走到 A，接下来只有 R2 一条路可走。现在从 A 另画一条线，穿过第三只电阻 R3，再接回 GND。把每只电阻的两个端点填进表里。

| 元件 | 第一端 | 第二端 |
|---|---|---|
| R1 | 5 V | A |
| R2 | A | GND |
| R3 | A | GND |

先比最后两行。R2 和 R3 的一头都接 A，另一头都接 GND。这就是**并联**。再看第一、二行。原来从 R1 出来的电流全要经过 R2，加了 R3，电流到 A 就分成了两路。虽然 R1 和 R2 还有一头连在一起，它们已经不再串联了。

以后比对电路图和实物，也可以列这样一张表。把实物上相通的孔记成同一个节点，再逐行去对。两根线颜色一样，也可能接在完全不同的地方。

电流箭头可以先自己画。如果假设电流从左向右，算出 −2 mA，含义就是 2 mA 向左。画反了参考方向也能算对，前后保持同一套符号就行。

## 2.2 串联与并联：两种基本组合

<figure class="fig fig-pair-fig" id="scene-series">
<div class="pair">
<div class="pair-pane abstract">
<span class="pair-tag">抽象电路图</span>
<svg viewBox="0 0 660 236" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="串联分压与并联分流的电路示意">
  <text x="172" y="30" text-anchor="middle" class="big lb">串联：分压</text>
  <text x="492" y="30" text-anchor="middle" class="big lb">并联：分流</text>
  <line x1="36" y1="64" x2="310" y2="64" stroke="#151515" stroke-width="1.6"/>
  <path d="M36 64V101 M36 115V150 M18 101H54 M26 115H46" stroke="#151515" stroke-width="2"/><text x="62" y="112" class="sml lb">U</text>
  <line x1="310" y1="64" x2="310" y2="150" stroke="#151515" stroke-width="1.6"/>
  <line x1="36" y1="150" x2="310" y2="150" stroke="#151515" stroke-width="1.6"/>
  <rect x="82" y="50" width="58" height="28" fill="#fff" stroke="#151515" stroke-width="1.4"/>
  <text x="111" y="69" text-anchor="middle" class="sml">R1</text>
  <rect x="206" y="50" width="58" height="28" fill="#fff" stroke="#151515" stroke-width="1.4"/>
  <text x="235" y="69" text-anchor="middle" class="sml">R2</text>
  <text x="111" y="42" text-anchor="middle" class="sml mut">U1 ↓</text>
  <text x="235" y="42" text-anchor="middle" class="sml mut">U2 ↓</text>
  <text x="173" y="48" text-anchor="middle" class="sml acc">I →</text>
  <circle cx="36" cy="64" r="4" fill="#0c5563"/>
  <text x="24" y="56" class="sml acc">+</text>
  <circle cx="36" cy="150" r="4" fill="#151515"/>
  <text x="20" y="170" class="sml mut">−</text>
  <text x="172" y="186" text-anchor="middle" class="sml">I 处处相等　U = U1 + U2</text>
  <text x="172" y="206" text-anchor="middle" class="sml mut">U1 = U · R1 / (R1 + R2)　R = R1 + R2</text>

  <line x1="352" y1="70" x2="548" y2="70" stroke="#151515" stroke-width="1.6"/>
  <path d="M352 70V101 M352 115V150 M334 101H370 M342 115H362" stroke="#151515" stroke-width="2"/><text x="378" y="112" class="sml lb">U</text>
  <g fill="#151515"><circle cx="440" cy="70" r="3.4"/><circle cx="440" cy="150" r="3.4"/></g>
  <line x1="352" y1="150" x2="548" y2="150" stroke="#151515" stroke-width="1.6"/>
  <line x1="440" y1="70" x2="440" y2="92" stroke="#151515" stroke-width="1.6"/>
  <line x1="440" y1="120" x2="440" y2="150" stroke="#151515" stroke-width="1.6"/>
  <line x1="548" y1="70" x2="548" y2="92" stroke="#151515" stroke-width="1.6"/>
  <line x1="548" y1="120" x2="548" y2="150" stroke="#151515" stroke-width="1.6"/>
  <rect x="411" y="92" width="58" height="28" fill="#fff" stroke="#151515" stroke-width="1.4"/>
  <text x="440" y="111" text-anchor="middle" class="sml">R1</text>
  <rect x="519" y="92" width="58" height="28" fill="#fff" stroke="#151515" stroke-width="1.4"/>
  <text x="548" y="111" text-anchor="middle" class="sml">R2</text>
  <text x="478" y="82" text-anchor="middle" class="sml acc">I1 ↓</text>
  <text x="586" y="82" text-anchor="middle" class="sml acc">I2 ↓</text>
  <circle cx="352" cy="70" r="4" fill="#0c5563"/>
  <text x="490" y="186" text-anchor="middle" class="sml">U 处处相等　I = I1 + I2</text>
  <text x="490" y="206" text-anchor="middle" class="sml mut">I1 = I · R2 / (R1 + R2)　1/R = 1/R1 + 1/R2</text>
</svg>
</div>
<div class="pair-pane concrete">
<span class="pair-tag">形象对照图</span>
<svg viewBox="0 0 660 256" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="形象对照：串联像两级水轮依次吃落差，并联像粗细两条支管分水"><text x="168" y="16" class="sml lb" text-anchor="middle">串联：同一股水依次过两个轮子</text><text x="496" y="16" class="sml lb" text-anchor="middle">并联：同一落差，水分两路</text><line x1="330" y1="26" x2="330" y2="236" stroke="#b9b2a2" stroke-width="1" stroke-dasharray="4 4"/><rect x="43" y="38" width="94" height="21" rx="2" fill="#cfe6ea"/><line x1="43" y1="38" x2="137" y2="38" stroke="#9fc9d1" stroke-width="2"/><rect x="40" y="30" width="100" height="32" rx="3" fill="none" stroke="#6f6a5f" stroke-width="1.8"/><path d="M90 62 L90 220" fill="none" stroke="#86b6c0" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M90 62 L90 220" fill="none" stroke="#cfe6ea" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M90 62 L90 220" fill="none" stroke="#0c5563" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="anim-flow"/><g class="anim-spin"><circle cx="90" cy="122" r="15" fill="#fbfaf6" stroke="#0c5563" stroke-width="2"/><line x1="90" y1="122" x2="102.0" y2="122.0" stroke="#0c5563" stroke-width="1.4"/><line x1="90" y1="122" x2="96.0" y2="132.4" stroke="#0c5563" stroke-width="1.4"/><line x1="90" y1="122" x2="84.0" y2="132.4" stroke="#0c5563" stroke-width="1.4"/><line x1="90" y1="122" x2="78.0" y2="122.0" stroke="#0c5563" stroke-width="1.4"/><line x1="90" y1="122" x2="84.0" y2="111.6" stroke="#0c5563" stroke-width="1.4"/><line x1="90" y1="122" x2="96.0" y2="111.6" stroke="#0c5563" stroke-width="1.4"/><circle cx="90" cy="122" r="3.3" fill="#0c5563"/></g><g class="anim-spin"><circle cx="90" cy="190" r="15" fill="#fbfaf6" stroke="#0c5563" stroke-width="2"/><line x1="90" y1="190" x2="102.0" y2="190.0" stroke="#0c5563" stroke-width="1.4"/><line x1="90" y1="190" x2="96.0" y2="200.4" stroke="#0c5563" stroke-width="1.4"/><line x1="90" y1="190" x2="84.0" y2="200.4" stroke="#0c5563" stroke-width="1.4"/><line x1="90" y1="190" x2="78.0" y2="190.0" stroke="#0c5563" stroke-width="1.4"/><line x1="90" y1="190" x2="84.0" y2="179.6" stroke="#0c5563" stroke-width="1.4"/><line x1="90" y1="190" x2="96.0" y2="179.6" stroke="#0c5563" stroke-width="1.4"/><circle cx="90" cy="190" r="3.3" fill="#0c5563"/></g><polygon points="0,0 -9.0,-6 -9.0,6" fill="#0c5563" transform="translate(90,154) rotate(90)"/><text x="114" y="120" class="sml lb">轮 A</text><text x="114" y="134" class="tiny mut">吃掉 1/3 落差</text><text x="114" y="188" class="sml lb">轮 B</text><text x="114" y="202" class="tiny mut">吃掉 2/3 落差</text><rect x="52" y="220" width="76" height="14" rx="2" fill="#cfe6ea" stroke="#9fc9d1" stroke-width="1"/><text x="44" y="36" class="tiny"></text><text x="168" y="250" class="sml acc" text-anchor="middle">水处处一样多 → 电流处处相等</text><rect x="433" y="38" width="94" height="21" rx="2" fill="#cfe6ea"/><line x1="433" y1="38" x2="527" y2="38" stroke="#9fc9d1" stroke-width="2"/><rect x="430" y="30" width="100" height="32" rx="3" fill="none" stroke="#6f6a5f" stroke-width="1.8"/><path d="M480 62 L480 86" fill="none" stroke="#86b6c0" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M480 86 L560 86 L560 220" fill="none" stroke="#86b6c0" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path d="M480 86 L420 86 L420 220" fill="none" stroke="#86b6c0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M560 86 L560 118" fill="none" stroke="#cfe6ea" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M480 86 L560 86 L560 118" fill="none" stroke="#0c5563" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="anim-flow"/><path d="M480 86 L420 86 L420 139" fill="none" stroke="#0c5563" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="anim-flow"/><path d="M560 174 L560 220" fill="none" stroke="#0c5563" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="anim-flow"/><path d="M560 174 L560 220" fill="none" stroke="#cfe6ea" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><g class="anim-spin"><circle cx="560" cy="146" r="19" fill="#fbfaf6" stroke="#0c5563" stroke-width="2"/><line x1="560" y1="146" x2="576.0" y2="146.0" stroke="#0c5563" stroke-width="1.4"/><line x1="560" y1="146" x2="571.3" y2="157.3" stroke="#0c5563" stroke-width="1.4"/><line x1="560" y1="146" x2="560.0" y2="162.0" stroke="#0c5563" stroke-width="1.4"/><line x1="560" y1="146" x2="548.7" y2="157.3" stroke="#0c5563" stroke-width="1.4"/><line x1="560" y1="146" x2="544.0" y2="146.0" stroke="#0c5563" stroke-width="1.4"/><line x1="560" y1="146" x2="548.7" y2="134.7" stroke="#0c5563" stroke-width="1.4"/><line x1="560" y1="146" x2="560.0" y2="130.0" stroke="#0c5563" stroke-width="1.4"/><line x1="560" y1="146" x2="571.3" y2="134.7" stroke="#0c5563" stroke-width="1.4"/><circle cx="560" cy="146" r="4.2" fill="#0c5563"/></g><g class="anim-spin"><circle cx="420" cy="150" r="11" fill="#fbfaf6" stroke="#0c5563" stroke-width="2"/><line x1="420" y1="150" x2="428.0" y2="150.0" stroke="#0c5563" stroke-width="1.4"/><line x1="420" y1="150" x2="424.0" y2="156.9" stroke="#0c5563" stroke-width="1.4"/><line x1="420" y1="150" x2="416.0" y2="156.9" stroke="#0c5563" stroke-width="1.4"/><line x1="420" y1="150" x2="412.0" y2="150.0" stroke="#0c5563" stroke-width="1.4"/><line x1="420" y1="150" x2="416.0" y2="143.1" stroke="#0c5563" stroke-width="1.4"/><line x1="420" y1="150" x2="424.0" y2="143.1" stroke="#0c5563" stroke-width="1.4"/><circle cx="420" cy="150" r="3.0" fill="#0c5563"/></g><polygon points="0,0 -10.5,-7 -10.5,7" fill="#0c5563" transform="translate(560,104) rotate(90)"/><polygon points="0,0 -7.5,-5 -7.5,5" fill="#0c5563" transform="translate(420,112) rotate(90)"/><text x="584" y="140" class="sml lb">轮 D</text><text x="584" y="155" class="tiny mut">粗管：水多</text><text x="438" y="146" class="sml lb">轮 C</text><text x="438" y="160" class="tiny mut">细管：水少</text><text x="494" y="110" class="sml lb acc" text-anchor="middle">落差相同</text><text x="494" y="124" class="tiny acc" text-anchor="middle">→ 并联电压相等</text><rect x="384" y="220" width="236" height="14" rx="2" fill="#cfe6ea" stroke="#9fc9d1" stroke-width="1"/><text x="494" y="250" class="sml acc" text-anchor="middle">电阻越小，分到的电流越多</text></svg>
</div>
<!--scene:series,strip-->
</div>
<figcaption>串联时，各元件中的电流相等。并联时，各支路两端的电压相等。画电路图也好，看实物也好，先找电流在哪里分岔。</figcaption>
</figure>

Table: 串并联速查与典型用法

| 连接 | 电流 | 电压 | 等效电阻 | 你会在哪里见到 |
|---|---|---|---|---|
| 串联 | `I = I1 = I2` | `U = U1 + U2`，电阻按阻值分压 | `R = R1 + R2` | LED 串限流电阻，多节电池串起来升压 |
| 并联 | `I = I1 + I2`，电阻按阻值反比分流 | `U = U1 = U2` | `1/R = 1/R1 + 1/R2` | 多块兼容 3.3 V 的模块并在同一对电源线上 |

图里一长一短的两条横线代表电池，长线那一端是正极。下面只在纸上算。用同一个 3 V 电源，接上 1 kΩ 和 2 kΩ 两只电阻，换一次接法，看看流过电源的电流相差多少。

1. 串联时总共 3 kΩ，整条回路流过 `3 V / 3 kΩ = 1 mA`。两只电阻分别降 1 V、2 V。走完一圈，恰好把 3 V 分完。
2. 改成并联。两只电阻各自承受 3 V，分别流过 3 mA、1.5 mA。电源需提供 4.5 mA。把电源看到的两只电阻当成一只，等效阻值就是 `3 V / 4.5 mA ≈ 667 Ω`，比两只中较小的那只还小。

**先看答案合不合理。** 新添一条并联支路，电源电压不变，取电的路多了一条，总电流应该增大。要是算出总电阻也跟着变大，回头看看是不是用了串联公式。

图里分流公式的分子为什么是另一只电阻 R2？因为两条路的电压相同，1 kΩ 那条路的电流恰好是 2 kΩ 那条路的两倍。总共 4.5 mA，按 2∶1 分成三份，R1 拿两份，正好是 `4.5 × 2 / (1 + 2) = 3 mA`。用各自的电压除以阻值也会得到同一个答案。

把其中一条支路断开叫**开路**，这条路不再有稳定电流。用一根低阻导线跨过元件，叫把它**短接**了。如果短接的是电源两极，电流会受内阻、线阻和保护电路等限制，可能远超线路能承受的值。只在纸上推演。

## 2.3 怎样用两只电阻把 5 V 信号降到 3 V

在纸上从上往下写 `5 V → R1 → A → R2 → GND`。A 上面的 R1 叫上臂，下面的 R2 叫下臂。黑表笔放在 GND，红表笔放在 A，读到的就是输出电压。看看这两支表笔是不是正好跨在 R2 两端？这就是下面的式子里最后要乘 R2 的原因。

先假设表不取电，中点 A 也没接别的东西。算出流过两只串联电阻的电流，再乘下臂的阻值。

> `I = U_in / (R1 + R2)`　→　`U_out = I × R2 = U_in × R2 / (R1 + R2)`

R1 取 10 kΩ，R2 取 15 kΩ。输入是 5 V，先算出电流 `5 V / 25 kΩ = 0.2 mA`。接着只看下臂 R2，它两端的电压是 `0.2 mA × 15 kΩ = 3.0 V`。

把两只电阻互换，总阻值没变，电流还是 0.2 mA。但下臂变成了 10 kΩ，表上就只剩 2.0 V。两个数都比 5 V 小，能不能随便用一个？[第 5 章](ch5.html#ch5-1)会看到，ESP32 要把输入认作 1，对电压有要求，2.0 V 就不够保险。

:::sw 电阻有误差，3.0 V 最多偏多少
这个例子假设发送端带载时高电平在 4.75–5.25 V，两个电阻各有 ±1% 误差，接收端为已上电的高阻输入，两端共地。要让输出最低，取输入最低、上臂最大、下臂最小。反过来就是最高。

- 下界 `4.75 × 14.85 / (10.10 + 14.85) ≈ 2.83 V`。
- 上界 `5.25 × 15.15 / (9.90 + 15.15) ≈ 3.18 V`。

这才有依据拿它和接收端的高电平门限、允许输入范围比。实物还要查低电平、漏电流、内部上下拉、瞬态和掉电时是否反向供电。标着「5 V」的模块未必保证输出 4.75 V。
:::

### 为什么单用万用表量是 3 V，接上模块就变了？

先在刚才的纸上添两笔。把模块的输入脚接到 A，地脚接到 GND。假设这两个脚之间相当于接了一只 15 kΩ 电阻。对照第 2.1 节的端点表，它正好和 R2 并联。

1. 两只一样大的电阻并联，总阻值减半，下臂变成 7.5 kΩ。
2. 上臂还是 10 kΩ。重新分压，`5 × 7.5 / (10 + 7.5) ≈ 2.14 V`，比原先低了约 0.86 V。
3. 从上臂往下查，`(5 − 2.14) / 10 ≈ 0.286 mA`。下臂每条路各分到 `2.14 / 15 ≈ 0.143 mA`。两股电流加起来，正好对上。

### 连电压表也会把读数拉低吗

打开[分压实验](lab.html?demo=divider)，点「运行」。这次两只电阻都是 1 MΩ，按理说应该平分 5 V，表上却只有 2.38 V。移除 V1 再运行，看看 R2 两端是不是回到了 2.50 V。

把 V1 画成一只 10 MΩ 的电阻，接在 A 和 GND 之间。符号 `∥` 表示并联。下面所有阻值都用 MΩ 算。

- 带表时，下臂变成 `1 ∥ 10 = 1 × 10 / (1 + 10) ≈ 0.909`。
- 上臂仍是 1。输出变成 `5 × 0.909 / (1 + 0.909) ≈ 2.38 V`。

仪表读得很准，也可能改变被测电路。想看电压表和电流表的接法为什么不同，可以对照 [OpenStax 的仪表接线图](https://openstax.org/books/university-physics-volume-2/pages/10-4-electrical-measuring-instruments)。

**回到开头，怎样让 3.33 V 变成 2 V？** 接下来换一组阻值，按第 2.1 节的表接入 R3。重新打开[分压实验](lab.html?demo=divider)，保留电压表 V1。点「俯视」，先把表里的每个节点和图上的孔号对起来。面包板的上半边，同一列从 a 到 e 五个孔相通，下半边从 f 到 j 五个孔相通。认不清时先翻开[第 9 章的金属夹模型](ch9.html#lab)。

<figure class="fig">
<svg viewBox="0 0 500 358" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="面包板第 9 列和第 15 列各有一只电阻跨过中缝。跳线 d9 到 a15 连通上端，两只电阻的下端各自接回负轨">
<rect x="6" y="6" width="488" height="346" rx="10" fill="#faf8f3" stroke="#b5b0a4"/>
<path d="M57 47H474" stroke="#a62d1d" stroke-width="3"/><path d="M57 330H474" stroke="#205587" stroke-width="3"/>
<path d="M54 190H475" stroke="#d7d2ca" stroke-width="16"/>
<g fill="#e9f0ee" stroke="#0c5563">
<rect x="73" y="71" width="24" height="102" rx="8"/><rect x="223" y="71" width="24" height="102" rx="8"/><rect x="223" y="207" width="24" height="102" rx="8"/><rect x="373" y="71" width="24" height="102" rx="8"/><rect x="373" y="207" width="24" height="102" rx="8"/>
</g>
<g text-anchor="middle" class="big lb">
<text x="85" y="29">第 3 列</text><text x="235" y="29">第 9 列</text><text x="385" y="29">第 15 列</text>
<text x="30" y="51">p</text><text x="30" y="86">a</text><text x="30" y="106">b</text><text x="30" y="126">c</text><text x="30" y="146">d</text><text x="30" y="166">e</text><text x="30" y="222">f</text><text x="30" y="242">g</text><text x="30" y="262">h</text><text x="30" y="282">i</text><text x="30" y="302">j</text><text x="30" y="334">n</text>
</g>
<g fill="#fff" stroke="#736e62" stroke-width="1.5">
<circle cx="85" cy="47" r="4"/><circle cx="85" cy="82" r="4"/><circle cx="85" cy="102" r="4"/><circle cx="85" cy="122" r="4"/><circle cx="85" cy="142" r="4"/><circle cx="85" cy="162" r="4"/><circle cx="85" cy="218" r="4"/><circle cx="85" cy="238" r="4"/><circle cx="85" cy="258" r="4"/><circle cx="85" cy="278" r="4"/><circle cx="85" cy="298" r="4"/><circle cx="85" cy="330" r="4"/>
<circle cx="235" cy="47" r="4"/><circle cx="235" cy="82" r="4"/><circle cx="235" cy="102" r="4"/><circle cx="235" cy="122" r="4"/><circle cx="235" cy="142" r="4"/><circle cx="235" cy="162" r="4"/><circle cx="235" cy="218" r="4"/><circle cx="235" cy="238" r="4"/><circle cx="235" cy="258" r="4"/><circle cx="235" cy="278" r="4"/><circle cx="235" cy="298" r="4"/><circle cx="235" cy="330" r="4"/>
<circle cx="385" cy="47" r="4"/><circle cx="385" cy="82" r="4"/><circle cx="385" cy="102" r="4"/><circle cx="385" cy="122" r="4"/><circle cx="385" cy="142" r="4"/><circle cx="385" cy="162" r="4"/><circle cx="385" cy="218" r="4"/><circle cx="385" cy="238" r="4"/><circle cx="385" cy="258" r="4"/><circle cx="385" cy="278" r="4"/><circle cx="385" cy="298" r="4"/><circle cx="385" cy="330" r="4"/>
</g>
<g fill="none" stroke-width="4" stroke-linecap="round">
<path stroke="#a62d1d" d="M85 47V82"/><path stroke="#175c71" d="M235 142C298 142 335 82 385 82"/>
<path stroke="#234260" d="M235 298V330M385 298V330"/>
<path stroke="#464341" d="M85 122H235M235 162V218M385 162V218"/>
<path stroke="#aa362c" d="M171 102H235"/><path stroke="#161b21" d="M171 278H235"/>
</g>
<g stroke="#8a6434" fill="#f8e3ba" stroke-width="1.5"><rect x="134" y="112" width="52" height="20" rx="6"/><rect x="226" y="173" width="18" height="34" rx="5"/><rect x="376" y="173" width="18" height="34" rx="5"/></g>
<g class="lb"><text x="160" y="126" text-anchor="middle">R1</text>
<text x="252" y="194">R2</text><text x="404" y="194">R3</text>
<text x="468" y="37" text-anchor="end" class="wrn">5 V</text><text x="468" y="319" text-anchor="end">GND</text>
<text x="166" y="106" text-anchor="end" class="wrn">红笔</text><text x="166" y="282" text-anchor="end">黑笔</text>
<text x="258" y="86" class="acc">中点 A</text><text x="308" y="151" class="acc">d9 到 a15</text>
<text x="79" y="194" class="mut">中缝</text></g>
</svg>
<figcaption>只画用到的三列，省略了中间的空列。浅绿色长框各代表一片金属夹。第 9 列的上下两片隔着中缝，电阻 R2 正好跨在它们之间。</figcaption>
</figure>

1. **先看左边两列。** 在实验台点 R1，把「阻值 Ω」填成 `1000`，再点 R2，填 `2000`。每次填完在框外点一下。按「运行」。红笔在 b9，黑笔在 i9，V1 约为 3.33 V。点「记下读数」。
2. **给中点多开一条路。** 在网页里选「跳线」，两孔填 `d9`、`a15`，点「放置」。再选「电阻」，填 `e15`、`f15`，放好后把 R3 改成 `1000` Ω。先别接最后一根线。再运行一次，读数变了吗？
3. **补上回程。** 再选「跳线」，从 `j15` 接到 `n15`。运行后，V1 才降到约 2.00 V。用手指从中点 A 出发，沿 R2 和 R3 各走一遍，看看能不能都回到负轨。
4. **保留接线，只改一个数。** 把 R3 改成 `100000` Ω，再运行。V1 回到约 3.31 V。想验证这三次读数怎么算，可以对照[本章末尾的动手实验](#ch2-5)。

第二步没有变化，正是这次练习的关键。R3 上端已经接到了中点，下端还没有回到电源负端。这时它还分不走直流电流。要是第三步也没变化，先检查 `j15` 和 `n15` 之间的线，别急着换电阻。

### 进阶 · 多取一点电流，电压会掉多少

回到最初 10 kΩ 和 15 kΩ 的例子。暂时移走模块，在纸上把理想 5 V 电源改成 0 V，相当于把图里的两个电源节点合并。**只在图纸上这样算，不能拿导线短接真实电源。**

现在从 A 向外看，两只电阻的另一端都接到同一个点。它们并联后的阻值是 `10 × 15 / (10 + 15) = 6 kΩ`。所以从原先的 3.0 V 算起，后级每多取 10 µA，电压就多降 `6 kΩ × 10 µA = 60 mV`。刚才模块取走了约 0.143 mA，算出 `6 × 0.143 ≈ 0.86 V`，又和前面的结果对上了。

分压器适合慢速、单向、输入电阻很大的信号。给模块供电时，模块一忙起来就可能把电压拉低，要换用第 3 章的稳压电源。双向 I2C 和高速 SPI 的接法见第 5 章。

## 2.4 给电容充电，为什么越充越慢？

刚才换上电阻，我们关心的是读数最后停在哪儿。现在换成电容，看一看从接通电源到读数稳定，中间发生了什么。

另画一张图。把上面的电阻换成 10 kΩ，下面放一只电容，一头接 A，另一头接 GND。电阻和电容分别用字母 R 和 C 表示，这种组合就叫 **RC 电路**。假设电容两端最初是 0 V，现在给电阻上端接入 3.3 V。

电容里有两块被绝缘材料隔开的极板。接通电源，两块极板上逐渐积累起等量、符号相反的电荷。单块极板上电荷量的大小为 `Q = C × U`。这里的 C 叫电容量，单位是法拉（F）。电压相同，电容量越大，极板上积累的电荷就越多。

为什么曲线先陡后缓？看看电阻两端还剩多少电压。刚接通时整整 3.3 V 都加在电阻上，电流为 0.33 mA。电容充到 2.0 V 后，电阻只剩 1.3 V，电流降到 0.13 mA，单位时间内能再送到极板上的电荷也就少了。理想电容在有限电流下，电压只能连续地变化。

用 `Uc` 表示电容两端电压，t 表示从接通开始经过的时间，这条曲线可以写成

> `Uc(t) = 3.3 × (1 − e^(−t/RC))`

`τ = R × C`，叫作**时间常数**。希腊字母 τ 读作「陶」。上面的指数公式可以先放一放。只要知道现在还差多少伏，就能估计下一个 τ 结束时的电压。**每过一个 τ，就补上剩余差距的约 63%。**

- 第一个 τ 开始时，还差 3.3 V。过了一个 τ，电压从零升到约 2.09 V。
- 第二个 τ 开始时，只差 `3.3 − 2.09 = 1.21 V`。再过同样长的时间，只升高约 `1.21 × 0.63 = 0.76 V`，到达 2.85 V 左右。
- 到第 3 个 τ，电压约为最终值的 95%。到第 5 个 τ，已经超过 99%。

<figure class="fig fig-pair-fig" id="scene-rc">
<div class="pair">
<div class="pair-pane abstract">
<span class="pair-tag">抽象电路图</span>
<svg viewBox="0 0 660 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="RC 充电阶跃响应曲线">
  <line x1="70" y1="200" x2="612" y2="200" stroke="#151515" stroke-width="1.4"/>
  <line x1="70" y1="200" x2="70" y2="42" stroke="#151515" stroke-width="1.4"/>
  <text x="487" y="220" text-anchor="end" class="sml mut">时间 t</text>
  <text x="58" y="52" text-anchor="end" class="sml mut">Uc</text>
  <line x1="70" y1="60" x2="600" y2="60" stroke="#8a8578" stroke-width="1.2" stroke-dasharray="5 4"/>
  <text x="600" y="52" text-anchor="end" class="sml acc">最终值 3.3 V</text>
  <line x1="70" y1="111.5" x2="170" y2="111.5" stroke="#8a8578" stroke-width="1" stroke-dasharray="3 3"/>
  <text x="62" y="115" text-anchor="end" class="sml mut">63%</text>
  <line x1="170" y1="111.5" x2="170" y2="200" stroke="#0c5563" stroke-width="1.2" stroke-dasharray="4 3"/>
  <text x="170" y="218" text-anchor="middle" class="sml acc lb">τ = R·C</text>
  <polyline points="70,200 95,169 120,145 145,126 170,111.5 220,91 270,79 320,71.5 370,67 470,62.6 570,61 600,60.6" fill="none" stroke="#0c5563" stroke-width="2.4"/>
  <line x1="570" y1="61" x2="570" y2="200" stroke="#8a8578" stroke-width="1" stroke-dasharray="3 3"/>
  <text x="570" y="218" text-anchor="middle" class="sml mut">5τ（99%）</text>
  <circle cx="170" cy="111.5" r="4" fill="#0c5563"/>
  <text x="330" y="150" class="sml mut">Uc(t) = 3.3 × (1 − e^(−t/RC))</text>
</svg>
</div>
<div class="pair-pane concrete">
<span class="pair-tag">形象对照图</span>
<svg viewBox="0 0 660 246" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="下部细管连通恒水位水箱和水桶。两边液面越接近，经细管流入水桶的流量越小。">
  <rect x="36" y="57" width="140" height="135" fill="#cfe6ea"/>
  <rect x="320" y="107" width="110" height="85" fill="#cfe6ea"/>
  <path d="M176 175 H320" stroke="#cfe6ea" stroke-width="14"/>
  <path d="M36 36V192H176V182H320V192H430V36 M176 36V168H320V36" stroke="#151515" stroke-width="2" fill="none"/>
  <path d="M36 57H176 M320 107H430" stroke="#0c5563" stroke-width="2"/>
  <path d="M176 57H430 M176 107H320" stroke="#0c5563" stroke-dasharray="4 4"/>
  <path d="M186 175H311" stroke="#0c5563" stroke-width="3" class="anim-flow"/>
  <path d="M302 170l10 5-10 5Z" fill="#0c5563"/>
  <path d="M248 60V105M243 65L248 60L253 65 M243 100L248 105L253 100" stroke="#0c5563" stroke-width="1.5" fill="none"/>
  <g text-anchor="middle">
    <text x="106" y="22" class="sml lb">恒水位水箱</text><text x="375" y="22" class="sml lb">水桶 = 电容 C</text>
    <text x="106" y="87" class="big lb acc">3.3 V</text>
    <text x="375" y="137" class="big lb acc">2.09 V</text>
    <text x="248" y="125" class="sml lb">压差 1.21 V</text>
    <text x="248" y="213" class="sml acc">细管 = 电阻 R</text>
    <text x="248" y="232" class="tiny mut">水从下方流入，管口始终浸没</text>
  </g>
  <text x="464" y="47" class="sml lb">刚接通</text><text x="464" y="68" class="sml mut">右桶空，流量最大</text>
  <text x="464" y="109" class="sml lb acc">经过 1τ（如图）</text><text x="464" y="130" class="sml mut">水位升至 63%</text>
  <text x="464" y="171" class="sml lb">经过 5τ</text><text x="464" y="192" class="sml mut">接近齐平，流量很小</text>
</svg>
</div>
<!--scene:rc-->
</div>
<figcaption>电容从零开始充电，经过一个时间常数，电压约为最终值的 63%。水桶模型里，假设截面积固定、流量与液面高度差成正比，水位也会按同样的规律上升。</figcaption>
</figure>

### 给它 10 毫秒，够不够读成高电平

取 `10 kΩ` 和 `1 µF`，先统一单位，`τ = 10 000 × 0.000001 s = 0.01 s = 10 ms`。输入脚如果规定至少 2.475 V 才保证读成高电平，那 10 ms 后的 2.09 V 就还不够。再过 10 ms，约 2.85 V，已经越过这条线。

现在去[本章的充电实验](#lab)试着找这个时刻。先点「重置实验」，留意默认电容是 **10 µF**，比刚才的大十倍。把它改成 **1 µF**，让 R 保持 10 kΩ。拖动「观察时刻」到 13 ms，点「保存当前值作对照」，再移到 14 ms。用键盘时，选中滑块后按左右方向键就能逐格移动。两次读数约为 2.40 V 和 2.49 V。程序如果每毫秒检查一次，从第几次开始才有把握读到高电平？

从接通后第 1 ms 算第一次，到第 14 次才有把握。第 13 次并不保证读到低电平，那里还可能落在[第 5 章的门限之间](ch5.html#ch5-1)。

想知道究竟在哪一刻越过吗？2.475 V 正好是 3.3 V 的 75%，此时还差 25%。式子里的 e 是自然对数的底，约为 2.718。解 `e^(−t/τ) = 0.25`，用计算器按 `−ln(0.25) × 10 ≈ 13.86`，单位是毫秒。这是理想结果，实物还会受元件误差和输入负载影响。

现在把输入切回 0 V，让电容通过同一只电阻放电。若开始时有 3.3 V，过一个 τ 后只剩 `3.3 × 0.368 ≈ 1.21 V`。如果只是拔掉上游的线，放电通路也被断开，不能照用这个时间。推导可看 [OpenStax 的 RC 充放电图解](https://openstax.org/books/university-physics-volume-2/pages/10-5-rc-circuits)。

这组接法在电容两端取输出，变化慢的输入容易跟上，快速变化会被削弱，这叫低通滤波。理想情况下截止频率 `fc = 1 / (2πRC)`，本例约 15.9 Hz。在这个频率，正弦信号的输出幅度约为输入的 70.7%，再往上继续衰减。按键触点的短暂回跳可以借此减弱，但还需核对接收端对缓慢边沿的要求，配合有迟滞的输入或软件消抖。

:::tip 从一行代码读出时间常数
把 `x` 当作输入电压，`y` 当作上一次算出的电容电压。两者一减，`x - y` 就是还差的那一截。每隔 2 ms，让 `y` 往 `x` 靠近一点，写成代码就是 `y += (x - y) * alpha`。

这次该靠近多少？沿用上面的 `10 kΩ × 1 µF = 10 ms`，假设每个采样间隔内输入不变，取 `alpha = 1 − exp(−2/10) ≈ 0.1813`。从零开始，把 `x` 设成 3.3，第一次算出的 `y` 约为 0.60。算五次，刚好过去 10 ms，结果约为 2.09，和曲线上第一个 τ 处的读数相同。
:::

换你来试。[在 3D 面包板上给电容充电](lab.html?demo=rc)。这次把时间常数换成了容易数的 1 秒。先点「+1 s」，再断开 S1、合上 S2，再点一次「+1 s」。为什么第一秒末是 3.16 V，第二秒末却只剩约 1.16 V？试着[沿放电回路找答案](lab.html#lab-5)。

**同一股电流，热怎么越积越多？** 这次把电容放到一边，回路里只接一只电阻。让电源始终保持 3 V，电阻选 100 Ω。拖动接通时间，盯住电流表，再看看上方以焦耳计的数字。

<div id="energy" data-studio="energy"></div>

在 3 V 下，每库仑电荷通过电阻时，电场做功 3 J。每秒通过 0.03 C，每秒就有 0.09 J 转成热。电路工作 2 秒是 0.18 J，工作 4 秒是 0.36 J。**电能从电源传到电阻，电荷还在回路里。** 真实电阻也同时向周围散热，不能拿这个焦耳数直接当温升。试着去[温升实验](lab.html?demo=burn)关掉电源，看看温度怎样变。

## 2.5 交流、市电与跨步电压

:::warn 本节只读图，不做市电实验
本书的面包板、杜邦线和开发板只用在低压直流实验里。不要拆电源适配器或插座，不要用本书的测量方法去试市电。线路故障交给有资质的专业人员。
:::

中国大陆常见的单相交流供电标称 220 V、50 Hz。一个周期长 20 ms。220 V 是有效值，表示在相同电阻上产生与 220 V 直流相同的平均热功率。对正弦波，理想峰值约 `220 × √2 ≈ 311 V`，实际线路还会有浪涌。

火线 L 和零线 N 承担正常供电回路。保护地 PE 为故障电流提供通路，配合保护装置降低触电风险。零线也可能带危险电压，不能当作可触摸的「地」。

断路器提供过流保护，漏电保护器（RCD）检测进出电流的差值。如果人体同时接触火线与零线，进出电流仍可能平衡，漏保不一定动作。[英国健康与安全执行局的说明](https://www.hse.gov.uk/electricity/faq.htm) 解释了这种保护的局限。

高压线落地时，为什么不能只盯着导线本身？土壤靠水分和溶解的离子导电，本身有电阻率，故障电流从落地点向四周扩散，地面电位中间高、越远越低，脚下两处也会出现电位差。

<figure class="fig">
<svg viewBox="0 0 660 222" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="高压线落地时的地面电位分布与跨步电压">
  <line x1="30" y1="152" x2="630" y2="152" stroke="#151515" stroke-width="1.4"/>
  <line x1="120" y1="58" x2="120" y2="150" stroke="#151515" stroke-width="1.6"/>
  <circle cx="120" cy="152" r="5" fill="#a62d1d"/>
  <text x="120" y="44" text-anchor="middle" class="sml wrn lb">落地点</text>
  <polyline points="120,62 140,76 160,90 180,101 200,110 230,120 260,127 300,133 350,138 420,142 500,145 620,147" fill="none" stroke="#a62d1d" stroke-width="2.2"/>
  <text x="360" y="66" class="sml mut">地面电位：离落地点越远越低</text>
  <text x="500" y="140" class="sml mut">≈ 0 V</text>
  <ellipse cx="196" cy="152" rx="8" ry="3.5" fill="#151515"/>
  <ellipse cx="258" cy="152" rx="8" ry="3.5" fill="#151515"/>
  <circle cx="196" cy="110.5" r="3.5" fill="#0c5563"/>
  <circle cx="258" cy="126.5" r="3.5" fill="#0c5563"/>
  <line x1="286" y1="110.5" x2="286" y2="126.5" stroke="#0c5563" stroke-width="2.4"/>
  <text x="296" y="123" class="sml acc lb">ΔU</text>
  <text x="318" y="182" class="sml acc">跨步电压：两脚踩在两个电位上，电流可能流过身体</text>
  <text x="330" y="208" text-anchor="middle" class="sml mut">看见落地电线，保持远离，在安全处报警并通知供电部门</text>
</svg>
<figcaption>地面不是等电位的「0 V 地板」：故障电流从落地点向四周扩散，两脚分开就会踩在电位差上。图中曲线只示意趋势，不能据此判断安全距离。</figcaption>
</figure>

看见掉落的电线，即使没有火花也按带电处理。别靠近、别触碰相连的物体，也不要上前拉人。提醒旁人远离，在安全处立即报警并通知供电部门。若已经误入附近，双脚保持贴近并贴地小步挪离，不要奔跑或单脚跳。参见 [BC Hydro 的落线安全示范](https://schools.bchydro.com/activities/safety/downed-power-line-demo)。

:::note 两种「地」别混
电子电路里的 GND 是信号和电源的参考点。保护地 PE 承担人身安全保护。两者在某些设备内部会相连。切勿拆掉仪器的保护地。
:::

:::lab 只用低压直流，试着让中点从 3.33 V 降到 2 V
只接电阻和万用表，不接任何 GPIO。准备带限流保护的 5 V 直流电源，1 kΩ 电阻两只、2 kΩ 与 100 kΩ 各一只。每次改线先断电。黑笔插 COM，红笔插 VΩ，始终用直流电压档。

1. 断电搭好 `5 V → 1 kΩ → 中点 → 2 kΩ → GND`，上电量中点对 GND，预计 3.33 V。若只有 1.67 V，检查上下臂是否装反。
2. 断电，把另一只 1 kΩ 并在中点与 GND 之间，再上电读数。下臂变成 `2 kΩ ∥ 1 kΩ ≈ 0.667 kΩ`，中点降到 `5 × 0.667 / 1.667 ≈ 2.00 V`。
3. 断电，只把刚加的负载换成 100 kΩ，再上电。下臂变成 `2 × 100 / (2 + 100) ≈ 1.96 kΩ`，中点约为 `5 × 1.96 / 2.96 ≈ 3.31 V`。实验结束后断电。

如果第二步读到 3.33 V，先断电，沿着新增电阻的两脚找一遍。一脚要接中点，另一脚要接 GND。要是两脚都插在 GND 那组相通的孔里，电阻看起来接上了，实际没给中点添任何负载。
:::

## 本章小结

- 读图先写出各元件的两端。只要多接一条分支，原有的串联关系就可能变了。
- 串联分压 `U1 = U·R1/(R1+R2)`，并联分流 `I1 = I·R2/(R1+R2)`。
- 分压点接上负载后，先把负载和下臂并联，算出它们的总阻值，再算输出电压。别拿分压器给模块供电。
- 串联电阻、并联电容的低通电路，时间常数为 `τ = RC`。充电经过一个 τ，距离目标还差约 37%。
- 市电的 220 V 是有效值，理想正弦波峰值约为 311 V。落地电线可能使附近地面带电，保持远离，立即报警。

**练习 2-1**　只在纸上估算。假设开发板的一只输出引脚（GPIO）能在所需电流下维持 3.3 V。给它接一颗正向压降为 2.0 V 的 LED，希望电流是 10 mA，应该串联多大的限流电阻？若改用独立的 5 V 电源呢？验算时，把电阻上的压降与 LED 的正向压降加起来，看看能否还原各自的供电电压。（参考答案见附录 C。）
