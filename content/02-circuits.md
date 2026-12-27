<!--meta
updated: 2026-12-27
change: 用两个开关切换充电和放电，读出一秒后的电容电压。
part: I
num: 2
title: 电路的语言
subtitle: 串并联、分压、RC 与安全用电
lead: 两只电阻串联接在电源上，中点约 3.33 V。接上负载后只剩 2 V。跳线没动，电源也没动。我们把模块也画进图里，就能找出多出来的那条路。
goals: 用「节点等电位、回路压降为零」两个视角读任何电路图 | 熟练使用分压、分流公式，算 LED 限流电阻与 5 V→3.3 V 分压 | 理解电容与 RC 时间常数，把硬件滤波和软件里的一阶平滑联系起来 | 说清市电、保护接地、漏电保护与跨步电压的原理
seo_title: 看懂串并联、分压和 RC 电路图
description: 从电路图里找出节点和回路，算一算分压器接上负载后输出会变多少。拖动电阻和电容的滑块，观察一个时间常数后电容充到了几伏。
-->

## 2.1 读图先认三件事

读低压直流原理图时，先圈出三样东西。

- **节点**：忽略线阻时，理想导线连通的所有点都等电位。图上看起来分得再开，只要连着一根线就是同一个节点。
- **回路**：任意一条闭合路径，沿途电压降之和为零（`ΣU = 0`）。这是能量守恒在电路里的样子。
- **元件**：先看两端元件，例如电阻。辨认它的两端分别落在哪个节点，再标出电压和电流的参考方向。

拿一支笔描线。遇到实心圆点就顺着所有分支走。现代原理图里，两根线十字交叉但没有圆点，通常各走各的。同一张图里标着 `3V3` 的两根线，只要网络标签作用域相同，哪怕中间隔了一页器件，也是连通的。遇到电阻 R1 就先停笔，用另一种颜色描它另一端的连线。

### 读不懂一团线时，先列出每只元件的两个端点

试着把 `5 V → R1 → A → R2 → GND` 画在纸上。左边画直线，右边拐两个弯。然后在 A 和 GND 之间再接一只 R3。

| 元件 | 第一端 | 第二端 |
|---|---|---|
| R1 | 5 V | A |
| R2 | A | GND |
| R3 | A | GND |

R2 和 R3 两头都相同，所以它们并联。R1 和 R2 虽然首尾相连，可是 A 点还有一条通往 R3 的路。现在不能说流过 R1 和 R2 的电流相等。等你第一次接面包板，把实际相通的孔也列成这样的表，和原理图逐行对照，比盯着线的颜色猜可靠得多。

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
| 串联 | `I = I1 = I2` | `U = U1 + U2`，按阻值分压 | `R = R1 + R2` | LED 串限流电阻；多节电池串起来升压 |
| 并联 | `I = I1 + I2`，按阻值反比分流 | `U = U1 = U2` | `1/R = 1/R1 + 1/R2` | 多块兼容 3.3 V 的模块并在同一对电源线上 |

长短两道横杠代表电池，长的一端为正极。用同一个假想的 3 V 电源，拿 1 kΩ 和 2 kΩ 两只电阻，试着算两遍。

1. 串联时总共 3 kΩ，整条回路流过 `3 V / 3 kΩ = 1 mA`。两只电阻分别降 1 V、2 V。走完一圈，恰好把 3 V 分完。
2. 改成并联。两只电阻各自承受 3 V，分别流过 3 mA、1.5 mA。电源需提供 4.5 mA。把电源看到的两只电阻当成一只，等效阻值就是 `3 V / 4.5 mA ≈ 667 Ω`，比两只中较小的那只还小。

**验算一下。** 增加并联支路时，电源电压若保持不变，就多了一条取电的路，总电流会增加。如果算出的总电阻反而变大，很可能套用了串联公式。

把其中一条支路断开叫**开路**，这条路不再有稳定电流。用一根低阻导线跨过元件，叫把它**短接**了。如果短接的是电源两极，电流会受内阻、线阻和保护电路等限制，可能远超线路能承受的值。只在纸上推演。

## 2.3 分压实战：从 5 V 信号取出 3 V

假设上臂 R1 从输入连到中点，下臂 R2 从中点连到 GND。输出取中点相对 GND 的电压，也就是 R2 上的压降。中点暂时不带负载，先把两个串联电阻看成一只，再拆回来。

> `I = U_in / (R1 + R2)`　→　`U_out = I × R2 = U_in × R2 / (R1 + R2)`

若 R1 用 10 kΩ、R2 用 15 kΩ，输入高电平为 5 V，电流为 `5 V / 25 kΩ = 0.2 mA`，中点就是 `0.2 mA × 15 kΩ = 3.0 V`。记住分子是**下臂**。把两颗电阻交换，中点变成 2.0 V，对第 5 章的 ESP32 已不能保证读成高电平。

:::sw 电阻有误差，3.0 V 最多偏多少
这个例子假设发送端带载时高电平在 4.75–5.25 V，两个电阻各有 ±1% 误差，接收端为已上电的高阻输入，两端共地。要让输出最低，取输入最低、上臂最大、下臂最小。反过来就是最高。

- 下界 `4.75 × 14.85 / (10.10 + 14.85) ≈ 2.83 V`。
- 上界 `5.25 × 15.15 / (9.90 + 15.15) ≈ 3.18 V`。

这才有依据拿它和接收端的高电平门限、允许输入范围比。实物还要查低电平、漏电流、内部上下拉、瞬态和掉电时是否反向供电。标着「5 V」的模块未必保证输出 4.75 V。
:::

### 为什么电压表量得对，换成模块就不对

假设模块输入相当于 15 kΩ 接到地。它和下臂的 15 kΩ 并联，新的下臂只有 7.5 kΩ。于是 `U_out = 5 × 7.5 / (10 + 7.5) ≈ 2.14 V`。这比空载时少了将近 0.86 V。很多数字万用表的电压档输入电阻很大，接上表时这种影响很小，换成模块就未必了。

换一对大电阻，连电压表的影响也能看出来。打开[分压实验](lab.html?demo=divider)，点「运行」。两只 1 MΩ 电阻平分 5 V，接上表却只有 2.38 V。拆掉 V1，重新运行，看看 R2 两端是不是回到了 2.50 V。把刚才算式里的 15 kΩ 模块换成 10 MΩ 的电压表，你能算出 2.38 V 吗？

不用每次都重算并联也能估个数。暂时从输出端向回看，在纸上把理想 5 V 电压源换成 0 V 电压源，相当于把图里的两个电源节点合并。**这是等效计算，不能拿导线去短接真实电源。** 这时两个电阻的另一端都落在同一节点，中点向外看的等效电阻是 `R1 ∥ R2 = 6 kΩ`（符号 ∥ 表示并联）。后级每抽走 10 µA，输出便降低约 `6 kΩ × 10 µA = 60 mV`。若导线与输入合计还有 10 pF 电容，时间常数约 60 ns，脉冲边沿就会变圆。分压适合慢速、单向、高阻信号，不能拿它给模块供电。双向 I2C 和高速 SPI 的方案见第 5 章。

## 2.4 电容、RC 与时间常数

把一只起初两端电压为零的电容接在 A 与 GND 之间，A 通过 10 kΩ 电阻接 3.3 V。电容里有两个被绝缘层隔开的极板。刚接通时，电荷开始在两块极板上分别积累，数量相等、符号相反。单个极板上电荷量的大小 `Q = C × U`。这里 C 表示电容量，单位是法拉（F）。

为什么曲线先陡后缓？看看电阻两端还剩多少电压。刚接通时整整 3.3 V 都加在电阻上，电流为 0.33 mA。电容充到 2.0 V 后，电阻只剩 1.3 V，电流降到 0.13 mA，单位时间内能再送到极板上的电荷也就少了。理想电容在有限电流下，电压只能连续地变化。

用 `Uc` 表示电容两端电压，t 表示从接通开始经过的时间，这条曲线可以写成

> `Uc(t) = 3.3 × (1 − e^(−t/RC))`

`τ = R × C` 叫时间常数：经过 1τ 充到 63%，3τ 到 95%，5τ 到 99%，之后基本不再变化。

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

取 `10 kΩ` 和 `1 µF`，`τ = 10 ms`。式子里的 e 是自然对数的底，约为 2.718。经过 10 ms，电压约为 2.09 V。若接收端要求至少 2.475 V 才保证认作高电平，这时还不能放心读取。达到 3.3 V 的 75% 意味着只剩 25% 没充上，解 `e^(−t/τ) = 0.25`，得到 `t ≈ 1.386τ = 13.86 ms`。还没算元件误差和输入负载，设计时要另留余量。

现在把输入切回 0 V，让电容通过同一只电阻放电。若开始时有 3.3 V，过一个 τ 后只剩 `3.3 × 0.368 ≈ 1.21 V`。如果只是拔掉上游的线，放电通路也被断开，不能照用这个时间。推导可看 [OpenStax 的 RC 充放电图解](https://openstax.org/books/university-physics-volume-2/pages/10-5-rc-circuits)。

这组接法在电容两端取输出，变化慢的输入容易跟上，快速变化会被削弱，这叫低通滤波。理想情况下截止频率 `fc = 1 / (2πRC)`，本例约 15.9 Hz。在这个频率，正弦信号的输出幅度约为输入的 70.7%，再往上继续衰减。按键触点的短暂回跳可以借此减弱，但还需核对接收端对缓慢边沿的要求，配合有迟滞的输入或软件消抖。

:::tip 从一行代码读出时间常数
`10 kΩ × 1 µF = 10 ms`。若输入在每个采样间隔内恒定，每 2 ms 更新一次 `y += (x - y) * alpha`，取 `alpha = 1 − exp(−2/10) ≈ 0.1813`。从零开始，输入跳到 3.3，第一次输出约 0.60，第五次约 2.09。这个点正好落在上图第一个 τ 处。
:::

换你来试。[在 3D 面包板上给电容充电](lab.html?demo=rc)。这次把时间常数换成了容易数的 1 秒。先点「+1 s」，再断开 S1、合上 S2，再点一次「+1 s」。为什么第一秒末是 3.16 V，第二秒末却只剩约 1.16 V？试着[沿放电回路找答案](lab.html#lab-5)。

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

:::lab 动手实验 · 用一只电阻拖低分压点
只接电阻和万用表，不接任何 GPIO。准备带限流保护的 5 V 直流电源，1 kΩ 电阻两只、2 kΩ 与 100 kΩ 各一只。每次改线先断电。黑笔插 COM，红笔插 VΩ，始终用直流电压档。

1. 断电搭好 `5 V → 1 kΩ → 中点 → 2 kΩ → GND`，上电量中点对 GND，预计 3.33 V。若只有 1.67 V，检查上下臂是否装反。
2. 把另一只 1 kΩ 并在中点与 GND 之间。下臂变成 `2 kΩ ∥ 1 kΩ ≈ 0.667 kΩ`，中点降到 `5 × 0.667 / 1.667 ≈ 2.00 V`。
3. 只把刚加的负载换成 100 kΩ，读数回到约 3.31 V。用实际测得的输入电压重算，看看误差是否变小。
:::

## 本章小结

- 读图先写出各元件的两端。只要多接一条分支，原有的串联关系就可能变了。
- 串联分压 `U1 = U·R1/(R1+R2)`，并联分流 `I1 = I·R2/(R1+R2)`。
- 分压点接上负载后，先把负载和下臂合并，再算输出。跨电压域的双向总线要按接口选转换器。
- 串联电阻、并联电容的低通电路，时间常数为 `τ = RC`。充电经过一个 τ，距离目标还差约 37%。
- 市电 220 V 是有效值（峰值 311 V），保护接地和漏电保护防的是人身事故；落地电线可能使附近地面带电，保持远离、立即报警。

**练习 2-1**　纸上估算，假设 GPIO 能在所需电流下保持 3.3 V。驱动一颗正向压降 2.0 V、目标电流 10 mA 的 LED，限流电阻取多大？若改用 5 V 电源呢？验算时，把电阻上的压降与 LED 的正向压降加起来，看看能否还原各自的供电电压。（参考答案见附录 C。）
