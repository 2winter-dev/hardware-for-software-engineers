<!--meta
updated: 2026-12-27
change: 跟着万用表实拍，区分空载电压和带载电压。
part: I
num: 3
title: 电源与储能
subtitle: 电池、稳压、充电与电源树
lead: 舵机一动，主控就重启。串口最后一条日志显示一切正常。要找到没能写进日志的那一瞬间，我们得把电池、导线和稳压器都算进去。
goals: 把电池内阻和导线损耗分开估算 | 看懂线性稳压器的压差与发热，算出开关稳压器的输入功率 | 给主控与舵机分别估算续航和峰值 | 区分充电、保护和均衡各自负责的工作
seo_title: 电池内阻、稳压电路与供电预算
description: 舵机一动，主控就重启？在模拟电路里调大负载电流，观察电压如何下跌。再比较 LDO 和开关电源的损耗，沿着电源树估算各支路的电流。
-->

## 3.1 电池不是理想电压源

用电压档量一节干电池，它只需给仪表提供很小的电流。换成电机，特别是刚启动的那一刻，电池可能要提供大得多的电流。此时再量同一对端子，读数可能低了不少。把负载断开，读数又回升。要解释这个现象，得给电池内部的损耗留个位置。

先画一个能维持电压 E 的理想电源，再在它的一端串入小电阻 r，最后把这两件东西一起圈在电池外壳里。E 叫电动势，可以用静置后的开路电压近似。r 叫等效内阻。放电电流为 I 时，内部先降了 `I × r` 伏，在电池两端测到的电压只剩

> `U = E − I × r`

假如空载量到 4.2 V，带 2 A 负载时只有 3.6 V，等效内阻约为 `0.6 V / 2 A = 0.3 Ω`。如果这次电压量在负载端，算出来的数还包括导线和连接器。内阻随温度、荷电状态和老化而变。下面只做纸上推演，不接大电流负载。

<figure class="fig fig-pair-fig" id="scene-battery">
<div class="pair">
<div class="pair-pane abstract">
<span class="pair-tag">抽象电路图</span>
<svg viewBox="0 0 660 214" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="电池内阻导致端电压随电流下降">
  <line x1="80" y1="190" x2="590" y2="190" stroke="#151515" stroke-width="1.4"/>
  <line x1="80" y1="190" x2="80" y2="40" stroke="#151515" stroke-width="1.4"/>
  <text x="566" y="208" text-anchor="end" class="sml mut">电流 I（A）</text>
  <text x="66" y="32" text-anchor="end" class="sml mut">U（V）</text>
  <path d="M80 60H600 M80 156H600 M416 156V190" stroke="#8a8578" stroke-dasharray="4 3" fill="none"/>
  <text x="90" y="46" class="sml acc lb">U = E − I · r</text>
  <text x="68" y="65" text-anchor="end" class="sml">4.2</text>
  <text x="68" y="160" text-anchor="end" class="sml">3.6</text>
  <text x="416" y="208" text-anchor="middle" class="sml">2</text>
  <text x="80" y="208" text-anchor="middle" class="sml">0</text>
  <path d="M80 60L500 180" stroke="#0c5563" stroke-width="2.5"/>
  <circle cx="416" cy="156" r="4.5" fill="#a62d1d"/>
  <text x="312" y="87" class="sml lb acc">电流每增加 1 A，电压下降 0.3 V</text>
  <text x="426" y="144" class="sml lb wrn">2 A 时只剩 3.6 V</text>
  <text x="105" y="181" class="tiny mut">纵轴仅显示局部范围</text>
</svg>
</div>
<div class="pair-pane concrete">
<span class="pair-tag">形象对照图</span>
<svg viewBox="0 0 660 246" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="形象对照：高架水塔恒定水位，细出水管吃掉水头，水龙头开得越大水压越低"><polygon points="52,40 128,14 206,40" fill="#e6dfcf" stroke="#6f6a5f" stroke-width="1.6"/><rect x="63" y="54" width="134" height="39" rx="2" fill="#cfe6ea"/><line x1="63" y1="54" x2="197" y2="54" stroke="#9fc9d1" stroke-width="2"/><rect x="60" y="40" width="140" height="56" rx="3" fill="none" stroke="#6f6a5f" stroke-width="1.8"/><text x="128" y="80" class="tiny mut" text-anchor="middle">塔里水位恒定</text><line x1="84" y1="96" x2="74" y2="192" stroke="#6f6a5f" stroke-width="2.4"/><line x1="176" y1="96" x2="186" y2="192" stroke="#6f6a5f" stroke-width="2.4"/><line x1="80" y1="150" x2="182" y2="168" stroke="#6f6a5f" stroke-width="1.4"/><line x1="182" y1="150" x2="80" y2="168" stroke="#6f6a5f" stroke-width="1.4"/><line x1="34" y1="192" x2="340" y2="192" stroke="#151515" stroke-width="1.8"/><path d="M130 96 L130 138" fill="none" stroke="#86b6c0" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M130 164 L130 180 L262 180" fill="none" stroke="#86b6c0" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M130 96 L130 134" fill="none" stroke="#cfe6ea" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M130 168 L130 180 L260 180" fill="none" stroke="#cfe6ea" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M130 134 L130 168" stroke="#86b6c0" stroke-width="4"/><path d="M125 136 Q 136 151 125 166" fill="none" stroke="#0c5563" stroke-width="1.4"/><path d="M135 136 Q 124 151 135 166" fill="none" stroke="#0c5563" stroke-width="1.4"/><rect x="14" y="138" width="98" height="24" rx="3" fill="#fbfaf6" opacity="0.92"/><text x="20" y="154" class="sml lb wrn">细管 = 内阻 r</text><line x1="112" y1="150" x2="122" y2="150" stroke="#a62d1d" stroke-width="1" stroke-dasharray="2 2"/><rect x="256" y="170" width="30" height="22" rx="3" fill="#c9c2b2" stroke="#6f6a5f" stroke-width="1.6"/><line x1="271" y1="170" x2="271" y2="158" stroke="#151515" stroke-width="2.4"/><line x1="259" y1="157" x2="283" y2="157" stroke="#151515" stroke-width="3.4" stroke-linecap="round"/><path d="M270 192 Q 264 204 270 214" fill="none" stroke="#9fc9d1" stroke-width="3" stroke-linecap="round"/><path d="M278 192 Q 284 204 278 214" fill="none" stroke="#9fc9d1" stroke-width="3" stroke-linecap="round"/><circle cx="274" cy="222" r="14" fill="none" stroke="#9fc9d1" stroke-width="1.4" stroke-dasharray="3 3"/><text x="231" y="118" class="sml lb">水龙头 = 负载</text><text x="231" y="133" class="tiny mut">开得越大 → 电流越大</text><text x="430" y="22" class="sml lb" text-anchor="middle">水龙头关着（电流 = 0）</text><circle cx="430" cy="86" r="36" fill="#fbfaf6" stroke="#0c5563" stroke-width="2"/><line x1="401.8" y1="96.3" x2="398.1" y2="97.6" stroke="#6f6a5f" stroke-width="1.2"/><line x1="400.3" y1="82.1" x2="396.3" y2="81.6" stroke="#6f6a5f" stroke-width="1.2"/><line x1="405.4" y1="68.8" x2="402.1" y2="66.5" stroke="#6f6a5f" stroke-width="1.2"/><line x1="416.1" y1="59.4" x2="414.3" y2="55.8" stroke="#6f6a5f" stroke-width="1.2"/><line x1="430.0" y1="56.0" x2="430.0" y2="52.0" stroke="#6f6a5f" stroke-width="1.2"/><line x1="443.9" y1="59.4" x2="445.7" y2="55.8" stroke="#6f6a5f" stroke-width="1.2"/><line x1="454.6" y1="68.8" x2="457.9" y2="66.5" stroke="#6f6a5f" stroke-width="1.2"/><line x1="459.7" y1="82.1" x2="463.7" y2="81.6" stroke="#6f6a5f" stroke-width="1.2"/><line x1="458.2" y1="96.3" x2="461.9" y2="97.6" stroke="#6f6a5f" stroke-width="1.2"/><line x1="430" y1="86" x2="455.1" y2="79.2" stroke="#0c5563" stroke-width="2.4" stroke-linecap="round"/><circle cx="430" cy="86" r="3" fill="#0c5563"/><text x="430" y="112" text-anchor="middle" class="sml lb" fill="#0c5563">4.2 V</text><text x="430" y="138" class="tiny mut" text-anchor="middle">细管里没水流，不吃水头</text><text x="430" y="152" class="tiny mut" text-anchor="middle">→ 龙头口水压 = 塔里水位</text><text x="572" y="22" class="sml lb" text-anchor="middle">水龙头全开（电流很大）</text><circle cx="572" cy="86" r="36" fill="#fbfaf6" stroke="#0c5563" stroke-width="2"/><line x1="543.8" y1="96.3" x2="540.1" y2="97.6" stroke="#6f6a5f" stroke-width="1.2"/><line x1="542.3" y1="82.1" x2="538.3" y2="81.6" stroke="#6f6a5f" stroke-width="1.2"/><line x1="547.4" y1="68.8" x2="544.1" y2="66.5" stroke="#6f6a5f" stroke-width="1.2"/><line x1="558.1" y1="59.4" x2="556.3" y2="55.8" stroke="#6f6a5f" stroke-width="1.2"/><line x1="572.0" y1="56.0" x2="572.0" y2="52.0" stroke="#6f6a5f" stroke-width="1.2"/><line x1="585.9" y1="59.4" x2="587.7" y2="55.8" stroke="#6f6a5f" stroke-width="1.2"/><line x1="596.6" y1="68.8" x2="599.9" y2="66.5" stroke="#6f6a5f" stroke-width="1.2"/><line x1="601.7" y1="82.1" x2="605.7" y2="81.6" stroke="#6f6a5f" stroke-width="1.2"/><line x1="600.2" y1="96.3" x2="603.9" y2="97.6" stroke="#6f6a5f" stroke-width="1.2"/><line x1="572" y1="86" x2="583.6" y2="62.7" stroke="#a62d1d" stroke-width="2.4" stroke-linecap="round"/><circle cx="572" cy="86" r="3" fill="#a62d1d"/><text x="572" y="112" text-anchor="middle" class="sml lb" fill="#a62d1d">3.6 V</text><text x="572" y="138" class="tiny mut" text-anchor="middle">细管吃掉 0.6 的水头（I·r）</text><text x="572" y="152" class="tiny mut" text-anchor="middle">→ 水压跌到 3.6，舵机没力气</text><text x="337" y="178" class="mono" text-anchor="middle" font-size="14" font-weight="700" fill="#0c5563">U端 = E − I · r</text><text x="504" y="184" class="sml mut" text-anchor="middle">电流越大，细管吃掉的水头 I·r 越多</text><text x="504" y="200" class="sml mut" text-anchor="middle">→ 龙头口水压（端电压）越低</text><text x="40" y="238" class="sml mut">水塔对应电池，液面高度对应电动势 E。</text></svg>
</div>
<!--scene:battery-->
</div>
<figcaption>抽象图假设内阻为 0.3 Ω，所以电流每增加 1 A，端电压就降低 0.3 V。只看实拍里的空载读数，没法算出那节干电池的内阻。</figcaption>
</figure>

### 是电池不行，还是线太细

再给你一对同时记录的数。仍按上例，电流 2 A 时，电池两端是 3.60 V，负载两端只有 3.40 V。差的 0.20 V 出现在电池外面。来回两根线连同接头的总电阻约为 `0.20 / 2 = 0.10 Ω`，仅这一段就损耗了 `0.20 × 2 = 0.40 W`。只换电池解决不了接头的问题。

若电源电压只在电机启动瞬间跌落，普通万用表刷新得慢，显示的 3.60 V 可能比瞬间最低值高得多。手边没有能捕捉瞬态的仪器，就把「启动时最低电压」记成未知。先断电移除电机支路，再观察只带主控时还会不会复位。这能缩小排查范围，不能单凭一次正常启动认定故障点。

### 读懂电池标签上的三个数

- **串数**。以每节标称 3.7 V、充满 4.2 V 的锂离子电池为例，2S 表示两节串联，标称 7.4 V，充满 8.4 V。3S 则是 11.1 V / 12.6 V。先用满电电压检查耐压，再用最低工作电压检查能否稳压。
- **容量与能量**。`1000 mAh = 1 Ah` 表示电荷量。两节 1 Ah 电芯串联仍是 1 Ah，名义能量约 `7.4 V × 1 Ah = 7.4 Wh`。不同电压的电池要比 Wh。
- **C 倍率**。1 Ah 电池标注 2C，对应 2 A。要查这是持续值还是短时峰值，还要看温度条件和保护板、线材、接头的限制。

:::warn 只用有明确规格、配套保护和充电器的成品电池组
不要自行拼接散装锂电芯或把电池包直接并联。相同型号和标称电压也不能排除危险的均衡电流。鼓包、破损、异常发热的电池立即停止使用和充电，按当地规定交专业机构处理。参阅 [美国消费品安全委员会的散装电芯安全警示](https://www.cpsc.gov/Newsroom/News-Releases/2021/CPSC-Issues-Consumer-Safety-Warning-Serious-Injury-or-Death-Can-Occur-if-Lithium-Ion-Battery-Cells-Are-Separated-from-Battery-Packs-and-Used-to-Power-Devices)。
:::

## 3.2 稳压的两条路线：LDO 与开关电源

电池满电和快用完时的电压可能相差好几伏。假如主控板的输入要求稳定在 5 V，先把电池允许的工作区间和主控能接受的区间分别写出来。如果它们只在某一段重合，就需要考虑稳压。

**低压差线性稳压器（LDO）** 会根据输出电压调整内部晶体管的导通程度。流入和流出的电流大致相同，输入端多出来的功率主要变成了热。

> `P_发热 = (U_in − U_out) × I_out`　　`效率 ≈ U_out / U_in`

上式忽略稳压器的静态电流。5 V 降到 3.3 V，带 0.5 A 会产生 `1.7 × 0.5 = 0.85 W` 的热。如果在某块板上的结到环境热阻为 80 ℃/W，芯片内部温升就约 68 ℃。环境 35 ℃ 时，结温约 103 ℃。这就是为什么要看数据手册的热阻测试条件和板上散热铜面积。另查压差（dropout），若当前电流需要 0.3 V 压差，输入至少要有 3.6 V 才能稳住 3.3 V。

**降压开关稳压器（Buck）** 在一个周期里反复做两件事。主开关导通时，输入电源给负载供电，电感电流上升。主开关关断时，电感电流通过续流通路继续给负载供电，逐渐减小。电容减小输出电压的波动。控制电路根据输出调整开关动作。

若电感电流连续且忽略损耗，电压大致满足 `U_out = D × U_in`。D 是一个周期里主开关导通的时间比例。12 V 降到 5 V 时，理想值约为 `5/12 = 41.7%`。这个数描述开关时间，不能当成效率。

如果电池电压始终低于目标输出，就要考虑升压型 Boost。电池电压可能从目标以上降到目标以下，则要看能升也能降的 Buck-Boost，或重新划定电池工作范围。

<figure class="fig">
<svg viewBox="0 0 660 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="LDO 与 Buck 的简化框图对比">
  <defs><marker id="ah3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#151515"/></marker></defs>
  <text x="172" y="24" text-anchor="middle" class="lb">LDO 线性稳压</text>
  <rect x="22" y="46" width="70" height="38" rx="3" fill="#fff" stroke="#151515"/>
  <text x="57" y="63" text-anchor="middle" class="sml">Vin 5 V</text>
  <text x="57" y="78" text-anchor="middle" class="tiny mut">usb</text>
  <rect x="124" y="46" width="92" height="38" rx="3" fill="#e9f0ee" stroke="#0c5563"/>
  <text x="170" y="63" text-anchor="middle" class="sml">调整管</text>
  <text x="170" y="78" text-anchor="middle" class="tiny mut">= 可变电阻</text>
  <rect x="248" y="46" width="76" height="38" rx="3" fill="#fff" stroke="#151515"/>
  <text x="286" y="63" text-anchor="middle" class="sml">3.3 V</text>
  <text x="286" y="78" text-anchor="middle" class="tiny mut">Vout</text>
  <line x1="92" y1="65" x2="120" y2="65" stroke="#151515" stroke-width="1.3" marker-end="url(#ah3)"/>
  <line x1="216" y1="65" x2="244" y2="65" stroke="#151515" stroke-width="1.3" marker-end="url(#ah3)"/>
  <line x1="170" y1="84" x2="170" y2="108" stroke="#a62d1d" stroke-width="1.5" marker-end="url(#ah3)"/>
  <text x="180" y="118" class="sml wrn">发热 P = (5 − 3.3) × I</text>
  <text x="180" y="138" class="sml mut">效率 = 3.3 / 5 ≈ 66%，压差越大越亏</text>

  <text x="492" y="24" text-anchor="middle" class="lb">Buck 开关稳压</text>
  <rect x="352" y="46" width="62" height="38" rx="3" fill="#fff" stroke="#151515"/>
  <text x="383" y="63" text-anchor="middle" class="sml">12 V</text>
  <text x="383" y="78" text-anchor="middle" class="tiny mut">Vin</text>
  <rect x="438" y="46" width="56" height="38" rx="3" fill="#e9f0ee" stroke="#0c5563"/>
  <text x="466" y="63" text-anchor="middle" class="sml">开关</text>
  <text x="466" y="78" text-anchor="middle" class="tiny mut">PWM</text>
  <rect x="520" y="46" width="58" height="38" rx="3" fill="#fff" stroke="#151515"/>
  <text x="549" y="63" text-anchor="middle" class="sml">L + C</text>
  <text x="549" y="78" text-anchor="middle" class="tiny mut">储能滤波</text>
  <rect x="596" y="46" width="50" height="38" rx="3" fill="#fff" stroke="#151515"/>
  <text x="621" y="63" text-anchor="middle" class="sml">5 V</text>
  <text x="621" y="78" text-anchor="middle" class="tiny mut">Vout</text>
  <line x1="414" y1="65" x2="434" y2="65" stroke="#151515" stroke-width="1.3" marker-end="url(#ah3)"/>
  <line x1="494" y1="65" x2="516" y2="65" stroke="#151515" stroke-width="1.3" marker-end="url(#ah3)"/>
  <line x1="578" y1="65" x2="592" y2="65" stroke="#151515" stroke-width="1.3" marker-end="url(#ah3)"/>
  <path d="M621 84 L621 126 L466 126 L466 90" fill="none" stroke="#0c5563" stroke-width="1.2" stroke-dasharray="4 3" marker-end="url(#ah3)"/>
  <text x="530" y="142" text-anchor="middle" class="sml acc">反馈调占空比：Uout ≈ D × Vin</text>
  <text x="530" y="162" text-anchor="middle" class="sml mut">查负载效率曲线、纹波和电磁干扰</text>
</svg>
<figcaption>两幅图的输入和输出条件不同。比较发热时，要把两个方案换算到相同输入、输出和负载。</figcaption>
</figure>

负载较小、压差小、关心噪声时可以先评估 LDO。12 V 降到 5 V 带 2 A 时，LDO 要散掉 14 W，用效率 90% 的 Buck 则只需散掉 `10 / 0.90 − 10 ≈ 1.11 W`。效率会随输入和负载变化，要看曲线。

## 3.3 去耦电容为什么要靠近芯片

把电源和芯片之间一来一回两根线都画出来。导线有电阻，也有电感。芯片内部许多开关同时翻转，供电电流需要很快增大，线路的电感却阻碍这种变化。就在这个短暂的缺口里，供电脚电压可能跌出工作范围。

把小电容就近接在供电脚和地脚之间，需求突然增大时，它可以沿很短的路径先提供一部分电流。等外部供电跟上，它再补回电荷。这种用法叫去耦。常见的 100 nF 陶瓷电容只是例子，具体容值、数量、类型和位置要看芯片参考设计。若电容的正端紧挨供电脚，负端却绕了一大圈才接回地，整个回路依旧很长。

:::sw 缺的这股电流要补多久
假设负载突然多要 100 mA，稳压器要过 100 µs 才能补上，期间允许电压跌落 0.1 V。按 `Q = C × ΔU = I × Δt`，至少需要 `0.1 × 0.0001 / 0.1 = 100 µF` 的有效电容。若缺口持续 10 ms，容量就得乘 100。遇到持续欠压，先修电源和线路。这个估计尚未包含电容的串联电阻、直流偏压降容和稳压器的稳定性要求。
:::

## 3.4 电源树：一颗电池如何供整机

拿一个双足机器人做纸上设计。假设主控需要 5 V，高压舵机允许在整个电池工作范围内直供。按下图从负载往左倒推。第 14 章的 5 V 小舵机不能直接接这里的 2S 电池。

<figure class="fig">
<svg viewBox="0 0 660 286" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="双路供电预算的假设案例">
  <defs><marker id="ah4" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#151515"/></marker></defs>
  <rect x="20" y="98" width="116" height="66" rx="4" fill="#e9f0ee" stroke="#0c5563" stroke-width="1.4"/>
  <text x="78" y="122" text-anchor="middle" class="sml lb">2S 锂电</text>
  <text x="78" y="139" text-anchor="middle" class="sml">7.4 V 标称</text>
  <text x="78" y="155" text-anchor="middle" class="sml mut">满电 8.4 V</text>
  <text x="107" y="182" text-anchor="middle" class="tiny wrn">绝不能上 3S（12.6 V）</text>
  <line x1="136" y1="131" x2="190" y2="131" stroke="#151515" stroke-width="1.6"/>
  <circle cx="190" cy="131" r="4" fill="#151515"/>
  <path d="M190 131 L190 56 L236 56" fill="none" stroke="#151515" stroke-width="1.6" marker-end="url(#ah4)"/>
  <path d="M190 131 L190 216 L236 216" fill="none" stroke="#151515" stroke-width="1.6" marker-end="url(#ah4)"/>
  <rect x="240" y="34" width="106" height="46" rx="4" fill="#fff" stroke="#151515" stroke-width="1.3"/>
  <text x="293" y="54" text-anchor="middle" class="sml">Buck 降压</text>
  <text x="293" y="70" text-anchor="middle" class="tiny mut">5 V / ≥ 2 A</text>
  <line x1="346" y1="57" x2="382" y2="57" stroke="#151515" stroke-width="1.6" marker-end="url(#ah4)"/>
  <rect x="386" y="34" width="176" height="46" rx="4" fill="#fff" stroke="#151515" stroke-width="1.3"/>
  <text x="474" y="54" text-anchor="middle" class="sml lb">主控板与传感器</text>
  <text x="474" y="70" text-anchor="middle" class="tiny mut">假设负载 5 V / 1 A</text>
  <rect x="240" y="190" width="86" height="46" rx="4" fill="#fff" stroke="#151515" stroke-width="1.3"/>
  <text x="283" y="210" text-anchor="middle" class="sml">保险丝</text>
  <text x="283" y="226" text-anchor="middle" class="tiny mut">保护支路</text>
  <line x1="326" y1="213" x2="356" y2="213" stroke="#151515" stroke-width="1.6" marker-end="url(#ah4)"/>
  <rect x="360" y="188" width="216" height="50" rx="4" fill="#fff" stroke="#151515" stroke-width="1.3"/>
  <text x="468" y="209" text-anchor="middle" class="sml lb">高压舵机组（假设）</text>
  <text x="468" y="226" text-anchor="middle" class="tiny mut">须核对满电电压和瞬态</text>
  <path d="M562 56 H615 V262 H28 V164 M576 213 H615" fill="none" stroke="#0c5563" stroke-width="1.3" stroke-dasharray="5 4"/>
  <text x="334" y="278" text-anchor="middle" class="sml acc">所有 GND 汇到电池负极：主板、舵机、IMU、配电板共地</text>
</svg>
<figcaption>图中实线是电源路径，虚线是回流路径。只示意分支关系，省略了总保护和开关。共用电池意味着一个支路的峰值仍然可能拉低另一支路的输入。</figcaption>
</figure>

:::lab 纸上实验 · 一块 7.4 Wh 电池能跑多久
假设主控平均消耗 5 V × 1 A，Buck 效率 90%，舵机平均从 7.4 V 母线取 0.6 A。

1. 主控折算到电池端的功率是 `5 / 0.9 ≈ 5.56 W`，电池端电流约 0.75 A。不能直接把 5 V 侧的电流与电池侧的电流相加。
2. 舵机约需 `7.4 × 0.6 = 4.44 W`，合计约 10 W。理想续航约 `7.4 Wh / 10 W = 0.74 h`，即 44 分钟。
3. 若为截止电压和老化预留 20% 能量，粗估剩 35 分钟。续航看平均功率，复位风险看峰值。二者要分开验算。
:::

### 再查一次最吃力的时刻

假设上例的电池端电压已降至 6.2 V，稳压器仍能正常工作、效率仍按 90% 算。主控从电池取的电流变成 `5 / (0.90 × 6.2) ≈ 0.90 A`，比刚才的 0.75 A 大。再叠加舵机启动的瞬时需求，检查配电板入口到各支路的允许电流。即使按平均功率算出的续航足够，启动时仍有可能复位。

把这几个问题写在图上，逐条核对。

1. **每一路都看三个数**：输入电压范围、输出能力（电流）、效率与发热。Buck 的输入要高于输出加上压差，持续电流和短时峰值都要核对温升及限流特性。
2. **保护**。线材、接头与配电板都要核算电流和温升。保险丝要同时核对直流额定电压、分断能力和时间电流曲线，不能只看外壳上印了几安。
3. **分路防拖累**：大电流舵机直接把母线电压拉低，如果主板与它共用一条没有稳压的支路，就会跟着复位。
4. **共地、单点汇合**：这个非隔离低压系统中，负载分别回到配电板的公共负端，别让电机的大电流流经主控的地线（那会把地电位抬起来，信号全乱）。
5. **上电时序**：有些系统要求主控先上电、确认安全后再给执行器上电，画树时顺手标出来。

## 3.5 充电与保护：CC-CV 两段

以 [TI BQ24040 单节充电芯片](https://www.ti.com/product/BQ24040) 为例。电压较低时可能先预充，随后恒流（CC）充电，接近 4.2 V 时转入恒压（CV），电流逐渐减小，满足终止条件才停止。这是特定化学体系和型号的例子。其他电芯的充电电压、温度范围和截止条件可能不同。

<figure class="fig">
<svg viewBox="0 0 660 206" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="锂电池 CC-CV 充电曲线">
  <line x1="70" y1="176" x2="600" y2="176" stroke="#151515" stroke-width="1.4"/>
  <line x1="70" y1="176" x2="70" y2="36" stroke="#151515" stroke-width="1.4"/>
  <text x="590" y="196" text-anchor="end" class="sml mut">时间</text>
  <line x1="320" y1="50" x2="320" y2="176" stroke="#8a8578" stroke-width="1" stroke-dasharray="4 3"/>
  <text x="250" y="42" text-anchor="middle" class="sml acc lb">恒流 CC</text>
  <text x="440" y="42" text-anchor="middle" class="sml wrn lb">恒压 CV</text>
  <polyline points="70,142 320,70 600,70" fill="none" stroke="#0c5563" stroke-width="2.4"/>
  <text x="360" y="64" class="sml acc">电压 → 4.2 V 后不再上升</text>
  <polyline points="70,88 300,88 360,105 430,128 510,148 590,160" fill="none" stroke="#a62d1d" stroke-width="2.4" stroke-dasharray="6 3"/>
  <text x="96" y="80" class="sml wrn">电流：先恒定，后衰减到截止</text>
  <text x="70" y="196" class="sml mut">此例单节终止电压为 4.2 V</text>
</svg>
<figcaption>左段观察电流，右段观察电压。图里省略了可能的预充过程和充电结束后的状态。电流下降到多少才停止，要看具体充电控制器和电芯要求。</figcaption>
</figure>

为什么要看每节电压？只做纸上计算，若两串总共 8.2 V，可能是 4.1 V 加 4.1 V，也可能是 4.3 V 加 3.9 V。后者总数还不到 8.4 V，第一节却已经超过本例电芯的充电上限。单看总电压很容易漏掉这种异常。

保护板负责在过压、欠压或过流等故障时切断通路，实际功能以规格为准。多串电池还要逐节监测并处理均衡，不能只看整包电压。**保护板不能替代充电器**。不要把 2S 电池接到单节充电模块，也不要用普通可调电源直接充锂电。不要靠短接或强行堵转验证保护。

## 本章小结

- 电池空载、带载、负载端，三个位置或状态分别记数。用同一时刻的电压差和电流估算线路电阻。
- LDO 先算压差乘电流，Buck 先用输出功率除以效率。算到电池端以后再把各路需求相加。
- 电容能补短时电流缺口。长时间供电不足，要查电源、稳压器和线路。
- 算续航用平均功率，查复位用峰值，核对耐压时还要考虑满电和轻载。电池保护板不能代替配套充电器。

**练习 3-1**　一块 2S 电池内阻 50 mΩ，满电 8.4 V。仅作计算，若 15 颗舵机同时堵转共取 18 A，电池端电压会掉到多少？如果只允许 5 V 供电的主控直接挂在电池上（未稳压），会发生什么？（参考答案见附录 C。）
