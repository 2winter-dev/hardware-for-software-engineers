<!--meta
updated: 2026-12-31
change: 从电机启动讲到反电动势，用转动的线圈看感应电动势为什么会换方向。
part: I
num: 3
title: 电源与储能
subtitle: 从电机启动时的一次重启，看懂供电和续航
lead: 你写了个程序，让小电机带着指针转动。不接电机时，程序一直跑得好好的。接上电机再通电，指针刚动了一下，开发板就重启了。电池明明还有电，怎么连这一下都撑不住？
goals: 看懂同一块电池为什么量出了三个电压 | 算出稳压器要散掉多少热 | 估算一块电池能用多久，检查电机启动那一刻电流够不够 | 分清充电器、保护板和电池均衡各自的作用
seo_title: 电池内阻、稳压电路与供电预算
description: 舵机一动，主控就重启？在模拟电路里调大负载电流，观察电压如何下跌。再比较 LDO 和开关电源的损耗，沿着电源树估算各支路的电流。
-->

## 3.1 接上电机，电池两端的电压怎么低了？

用万用表量一节没接负载的电池，仪表只取很小的电流。要是这节电池正在带动电机，尤其是电机刚启动的那一刻，电流就大多了。这时把表笔放在原来那两个地方，读数可能低了不少。断开负载，读数又回升了。

上一章算分压时，我们假设电源始终能给出 5 V。现在要解释电压为什么会变，就得把电池本身也画进电路图里。

在纸上画一个电压始终为 E 的理想电源，旁边串联一只阻值为 r 的小电阻。把它俩一起圈起来，圈外只留出正、负两个接线端。这个圈就代表一块实际的电池。

**E 叫电动势**，单位是伏特。电池静置一段时间后，不接负载量到的电压叫**开路电压**，在这里可以用它来估算 E。

**r 叫等效内阻**。图上这只电阻用来表示电池内部的损耗。放电电流为 I 时，内阻上就有了 `I × r` 的压降。拿 E 减去这一部分，就得到万用表在电池两端测出的电压 U。

> `U = E − I × r`

看下面的图，先读横轴。电流为 0 A 时，沿纵轴读出 4.2 V。再把手指移到 2 A，向上找到斜线，往左读出 3.6 V。多取了 2 A，电压少了 0.6 V，所以 `r ≈ 0.6 V / 2 A = 0.3 Ω`。用这个模型猜一猜，电流为 1 A 时能读到几伏？图上应该是 3.9 V。

内阻会随温度、剩余电量和老化程度而变。下面只在纸上分析给定的读数，不接大电流负载。公式可对照 [OpenStax 的直流电路小结](https://openstax.org/books/university-physics-volume-2/pages/10-summary)。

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

### 少了 0.8 V，能全算在电池头上吗？

实验记录上写着「空载 4.20 V，带上 2 A 后 3.40 V」。照上面的方法，`(4.20 − 3.40) / 2 = 0.40 Ω`。这就是电池的内阻吗？

还缺一条信息。第二次测量时，两支表笔是在电池两端，还是在电源线另一头的负载上？把表笔的位置补上，就能看出区别。

| 记录 | 两支表笔分别放在哪里 | 读数示例 |
|---|---|---|
| A，没接负载 | 电池正端、负端 | 4.20 V |
| B，负载取 2 A | 仍在电池正端、负端 | 3.60 V |
| C，和 B 同一时刻 | 负载自己的供电端、回流端 | 3.40 V |

- **比较 A 和 B，表笔没动。** 接上负载，电池两端的电压从 4.20 V 降到 3.60 V。少了 0.60 V，算出的内阻是 `0.60 V / 2 A = 0.30 Ω`。
- **比较 B 和 C，负载没变。** 同一时刻，电池两端还有 3.60 V，到了负载两端只剩 3.40 V。其余 0.20 V 降在往返两根线和接头上。它们的总电阻约为 `0.20 V / 2 A = 0.10 Ω`，合计发热功率为 `0.20 V × 2 A = 0.40 W`。

一开始算出的 0.40 Ω 把两部分都算进去了。只换电池，外面这段损耗还在。只换正极那根线，回程线上的损耗也还在。

**只挪了黑表笔，读数怎么就差了 0.08 V？** 把电池负端当作 0 V。假设另外量过，正极这一路连同接头一共降了 0.12 V。看下图，先把黑表笔放在左下角的电池负端。

<figure class="fig">
<svg viewBox="0 0 556 226" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="以电池负端为零。电池正端 3.60 V，负载正端 3.48 V，负载回流端 0.08 V，两端之间相差 3.40 V">
<g stroke-width="1.5">
<rect x="12" y="45" width="112" height="136" rx="10" fill="#f9ebe7" stroke="#a62d1d"/>
<rect x="432" y="45" width="112" height="136" rx="10" fill="#e9f0ee" stroke="#0c5563"/>
</g>
<g fill="none" stroke-width="3">
<path d="M124 68H432" stroke="#a62d1d"/><path d="M432 158H124" stroke="#0c5563"/>
<path d="M124 68H432M432 158H124" stroke="#e9b33c" class="anim-flow" stroke-width="4"/>
</g>
<path d="M307 60L324 68L307 76Z" fill="#a62d1d"/><path d="M249 150L232 158L249 166Z" fill="#0c5563"/>
<g stroke="#fff" stroke-width="2"><circle cx="124" cy="68" r="7" fill="#a62d1d"/><circle cx="432" cy="68" r="7" fill="#a62d1d"/><circle cx="124" cy="158" r="7" fill="#0c5563"/><circle cx="432" cy="158" r="7" fill="#0c5563"/></g>
<g text-anchor="middle">
<text x="123" y="29" class="big wrn lb">3.60 V</text><text x="432" y="29" class="big wrn lb">3.48 V</text>
<text x="278" y="50" class="big">去程降 0.12 V</text><text x="278" y="185" class="big">回程降 0.08 V</text>
<text x="123" y="208" class="big acc lb">0 V</text><text x="432" y="208" class="big acc lb">0.08 V</text>
<text x="68" y="107" class="big lb">电池</text><text x="68" y="130" class="big">3.60 V</text>
<text x="488" y="107" class="big lb">负载</text><text x="488" y="130" class="big">3.40 V</text>
<text x="278" y="118" class="big lb">沿箭头走一圈 · 2 A</text>
</g>
</svg>
<figcaption>外面的四个数字都以电池负端为零点。框里的数字是同一个器件上、下两个端子之间的电位差。沿着回程线，电流从右向左，右端电位稍高。</figcaption>
</figure>

1. 红笔指向右上角。去程掉了 0.12 V，读数为 `3.60 − 0.12 = 3.48 V`。先把这笔记为「负载正端对电池负端」。
2. 红笔不动，把黑笔从左下挪到右下，才是 C 那行的量法，读到 3.40 V。可见右下角比左下角高 `3.48 − 3.40 = 0.08 V`。这 0.08 V 正是回程的压降。
3. 验算一圈，`3.60 − 0.12 − 3.40 − 0.08 = 0`。假如你调试的是开发板，它能用到的就是这 3.40 V。给同伴发一句「供电 3.48 V」，少说了黑笔的位置，他就可能漏掉回程的损耗。

回程线两头都叫「地」，实际电位却可能有差。关于为什么要在负载工作时检查回程，可读 [Fluke 的压降排查说明](https://www.fluke.com/en-us/learn/blog/automotive/electrical-automotive-troubleshooting)。其中是车辆案例，这里只借它读图的办法。

若电源电压只在电机启动瞬间跌落，普通万用表刷新得慢，显示的 3.60 V 可能比瞬间最低值高得多。手边没有能捕捉瞬态的仪器，就把「启动时最低电压」记成未知。先断电移除电机支路，再观察只带主控时还会不会复位。这能缩小排查范围，不能单凭一次正常启动认定故障点。

### 电池上的 2S、1000 mAh 和 2C 各是什么意思？

- **串数**。以每节标称 3.7 V、充满 4.2 V 的锂离子电池为例，2S 表示两节串联，标称 7.4 V，充满 8.4 V。3S 则是 11.1 V / 12.6 V。先用满电电压检查耐压，再用最低工作电压检查能否稳压。
- **容量与能量**。`1000 mAh = 1 Ah` 表示电荷量。两节 1 Ah 电芯串联仍是 1 Ah，名义能量约 `7.4 V × 1 Ah = 7.4 Wh`。不同电压的电池要比 Wh。
- **C 倍率**。1 Ah 电池标注 2C，对应 2 A。要查这是持续值还是短时峰值，还要看温度条件和保护板、线材、接头的限制。

到这里，字母 C 已经出现了三次。看它站在哪里就能分清。`3600 C` 里的 C 是电荷量单位库仑，`C = 1 µF` 里的 C 是电容量的名字，电池标签上「持续放电 2C」的 C 才是在说倍率。

:::warn 只用有明确规格、配套保护和充电器的成品电池组
不要自行拼接散装锂电芯或把电池包直接并联。相同型号和标称电压也不能排除危险的均衡电流。鼓包、破损、异常发热的电池立即停止使用和充电，按当地规定交专业机构处理。参阅 [美国消费品安全委员会的散装电芯安全警示](https://www.cpsc.gov/Newsroom/News-Releases/2021/CPSC-Issues-Consumer-Safety-Warning-Serious-Injury-or-Death-Can-Occur-if-Lithium-Ion-Battery-Cells-Are-Separated-from-Battery-Packs-and-Used-to-Power-Devices)。
:::

:::lab 在网页里试出多大的电流会让电压跌破 6 V
[下面的实验](#lab)把电池、接头和往返导线的电阻合在了一起。所以这里的「端电压」读的是负载两端，对应上表的 C。数值换了一组，**只在屏幕上调，不给实物加大电流。**

1. 点「重置实验」。开路电压 7.4 V，总串联电阻 100 mΩ，负载电流 4 A。压降是 `4 × 0.1 = 0.4 V`，负载还有 7.0 V。点「保存当前值作对照」。
2. 只把「总串联电阻」改成 200 mΩ。端电压变成 6.6 V。为什么压降和发热都翻了一倍？这里保持了电流不变，损耗就是 `4 A × 0.8 V = 3.2 W`。
3. 保持 200 mΩ。负载最低需要 6 V，路上最多能掉 `7.4 − 6 = 1.4 V`。算出 `1.4 / 0.2 = 7 A`，把电流调到这里，再往上加一格。7.0 A 时刚好踩线，7.1 A 时就只剩 5.98 V。

再把电阻改回 100 mΩ。还是 7.1 A，负载端电压已经回到 6.69 V。这里只查了负载电压，不能根据这条线推断导线、电池或接头能承受多大电流。
:::

**小电机转起来，为什么反过来还会产生电压？** 想象在两块磁铁之间放了一圈导线。为了描述有多少磁场穿过这个圈，拿一根垂直于圈面的短棒当作方向标记，叫作法线。磁场沿着棒的方向穿过线圈，磁通量最大。把圈转到侧面对着磁场，穿过圈面的磁通量变为零。

<div id="flux" data-studio="flux"></div>

点「慢放一圈」，看橙色短棒经过水平和竖直方向时，右边哪一个数接近零。也可以把角度拖到 0°，每次前进 15°。从 0° 转到 90°，每匝磁通量从 2 mWb 降到零。可如果以同样的速度一直转，到了 90°，电压的绝对值反而最大。点「停住」，电压又回到零。线圈感受到的是**磁通量变化得有多快**。匀强磁场下，每匝磁通量 `Φ = BA cos θ`，感应电动势 `e = −N dΦ/dt`。B 是磁感应强度，A 是单匝面积，N 是匝数。负号和我们选的绕线方向有关，也体现了感应电流要阻碍引起它的磁通变化。

这个模型只画了转动线圈的侧面。实际有刷直流电机还有换向器。转子转起来后，反电动势抵消了一部分外加电压。刚起动或被卡住时，这部分很小，电流可能很大。用[电机模拟台](lab.html?demo=motor)对照转速和电流。推导见 [OpenStax 的发电机与反电动势](https://openstax.org/books/university-physics-volume-2/pages/13-6-electric-generators-and-back-emf)。

## 3.2 电池电压一直在变，怎么给板子稳定供电？

先在纸上写出两行数。第一行是电池在工作中可能给出的最低和最高电压，第二行是主控板允许的输入范围。例如电池从满电的 8.4 V 用到 6.2 V，板子却只接受 5 V 左右的电压。要把一直在变的输入变成稳定的 5 V，就得用稳压器。

先看一种常用的线性稳压器，叫**低压差线性稳压器（LDO）**。它不断检查输出电压，调整内部晶体管的导通程度，让输出尽量保持在设定值。流入和流出的电流大致相同，电压降下来了，多出来的那部分功率主要变成了热。

> `P_发热 = (U_in − U_out) × I_out`　　`效率 ≈ U_out / U_in`

例如把 5 V 降到 3.3 V，负载取 0.5 A。暂时忽略稳压器自己用的少量电流，输入功率约 `5 × 0.5 = 2.50 W`，输出功率只有 `3.3 × 0.5 = 1.65 W`，相差的 0.85 W 变成了热。

### 0.85 W 到底有多热

这要看热量多容易散出去。假设在这块板子上，芯片内部到周围空气的热阻是 80 ℃/W。也就是说，在相同散热条件下，每持续耗散 1 W，等温度稳定后，芯片内部会比周围空气高约 80 ℃。

- 先算温差，`0.85 W × 80 ℃/W = 68 ℃`。
- 再加环境温度。周围空气是 35 ℃，芯片内部就可能到 `35 + 68 = 103 ℃`。这个内部温度叫**结温**。

换一块板、改变散热铜面积，这个估计都可能变。还要查压差（dropout），也就是输入至少要比输出高多少，稳压器才有把握稳住电压。假设当前电流下需要 0.3 V 压差，要输出 3.3 V，输入就得有 `3.3 + 0.3 = 3.6 V` 或更高，同时不能超过允许的上限。可查阅 [TI 的 LDO 入门手册](https://e2e.ti.com/cfs-file/__key/communityserver-discussions-components-files/196/1538.slyy151a.pdf#page=8)。

### 换成开关稳压器，能少发多少热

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

把小电容就近接在供电脚和地脚之间，需求突然增大时，它可以沿很短的路径先提供一部分电流。等外部供电跟上，它再补回电荷。这种用法叫去耦。常见的 100 nF 陶瓷电容只是例子，具体容值、数量、类型和位置要看芯片参考设计。若电容一脚紧挨供电脚，另一脚却绕了一大圈才接回地，整个回路依旧很长。

:::sw 缺的这股电流要补多久
假设负载突然多要 100 mA，稳压器要过 100 µs 才能补上，期间允许电压跌落 0.1 V。先算这段时间少了多少电荷，`0.1 A × 0.0001 s = 0.00001 C = 10 µC`。再用第 2 章的关系 `ΔQ = C × ΔU`，用电荷量除以允许的压降，得到 `10 µC / 0.1 V = 100 µF`。

如果只放一颗 100 nF 的小电容呢？它只有 0.1 µF，同样条件下只够撑约 0.1 µs。反过来，若缺口持续 10 ms，就要把刚算出的 100 µF 再乘 100。遇到持续欠压，先查电源和线路。以上只是估算，还没算电容自身的串联电阻、加上直流电压后的容量变化和稳压器对电容的要求。
:::

## 3.4 画一张电源树，看看一块电池要给谁供电

在纸上画一画双足机器人怎么供电。主控板负责运行程序，关节上装的是舵机，也就是能按指令把关节转到指定位置的装置。两边共用一块电池。把电池出来、还没分岔的那段主干线路叫作**母线**，再把通往各个部件的分支画出来，就得到一张**电源树**。

从图右边往左读。主控板需要 5 V，先沿上面那条路找到降压器。再看下面那条路，假设这里的高压舵机能接受电池在整个工作范围内的电压。第 14 章的 5 V 小舵机不能直接接这里的 2S 电池。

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

假设上例中降压器入口只剩 6.2 V，稳压器仍能正常工作，效率仍按 90% 算。主控需要的功率没变，输入电压却变低了，所以电池要给这条支路更多电流，`5 / (0.90 × 6.2) ≈ 0.90 A`。

假如舵机组平时取 0.6 A，起步时合计要 2.4 A，而主控此时仍需上面的 0.90 A，分支前的线就要在这一刻通过 `0.90 + 2.4 = 3.30 A`。别把 0.6 A 再加一遍，启动时的 2.4 A 已经是舵机组的全部电流。

现在可以解释开头的现象了。电流突然增大，电池内部和线上损失的电压都可能增加。若降压器输入跌到工作范围以外，主控的 5 V 就可能跟着跌，触发复位。要确认这次是否真是供电问题，还得看启动那一刻的电压记录。

把这几个问题写在图上，逐条核对。

1. **稳压器能稳住吗？** 对照手册查输入范围、持续电流、短时峰值、限流行为和温升。
2. **哪里先过载？** 分支前的线和接头承担总电流。保险丝还要核对直流额定电压、分断能力和时间电流曲线，不能只看外壳上印了几安。
3. **两路还共用哪些线路？** 各自分路之后，电池和母线仍然共用。舵机启动时也要查降压器入口的电压。
4. **电流怎么回去？** 图里的低压系统共地，各支路分别回到配电板的公共负端。若让舵机的大电流挤进主控的地线，地线上的压降也会影响信号读数。
5. **谁先上电？** 有些系统要求主控先启动，确认安全后再给执行器供电。把这个先后顺序也标在图上。

## 3.5 充电时，什么时候看电流，什么时候看电压？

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

- 查供电时，先记电池的空载电压。再看负载工作时电池两端和负载两端各有多少伏。后两个读数之差就是供电线路上的压降。
- LDO 先算压差乘电流，Buck 先用输出功率除以效率。算到电池端以后再把各路需求相加。
- 电容能补短时电流缺口。长时间供电不足，要查电源、稳压器和线路。
- 算续航用平均功率，查复位用峰值，核对耐压时还要考虑满电和轻载。电池保护板不能代替配套充电器。

**练习 3-1**　一块 2S 电池内阻 50 mΩ，满电 8.4 V。仅作计算，若 15 颗舵机同时堵转共取 18 A，电池端电压会掉到多少？如果只允许 5 V 供电的主控直接挂在电池上（未稳压），会发生什么？（参考答案见附录 C。）
