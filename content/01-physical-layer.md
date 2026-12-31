<!--meta
updated: 2026-12-31
change: 把两个电极分开，观察同一位置的电势和电场力怎样变化。
part: I
part_cn: 一
part_title: 认识电
part_intro: 手电筒亮了，电池在供电。关掉开关，电池两端还有电压吗？带着这个问题，我们先看铜线里的电子怎么动，再沿着导线画出一条回路。等你读懂了电路图，就能查一查，为什么有的电池量起来电压挺高，一接上电机却带不动它。
num: 1
title: 电到底是什么
subtitle: 从一盏灯看到铜线里的电子
lead: 按下手电筒的开关，灯几乎立刻就亮了。这时，灯旁边的电子是刚从电池赶来的，还是早就在那儿了？
goals: 说清电子和电荷有什么区别 | 看懂电流箭头，解释为什么电子挪得慢，灯却亮得快 | 根据两支表笔的位置，判断电压表会显示多少伏 | 算出一盏红灯亮一分钟要用多少电能
seo_title: 电是什么？从电子的漂移到欧姆定律
description: 把三维电路放大到铜线里的传导电子，比较电子漂移和电流方向，再用欧姆定律估算 LED 电流，拿万用表验证电池两端的电压。
-->

## 1.1 电、电子和电荷，分别指什么

在[前言的木盒](preface.html#lid-demo)里，按下按钮，灯就灭了。同样是按一下，手电筒的灯怎么反倒亮了？

先看开关里的两片金属。木盒的按钮一按下去，它们就分开了。我们这支手电筒的开关刚好相反，按一下，两片金属就合在一起。电池和灯之间有了一条能绕回来的路，电流就能持续通过。

路断了，灯灭了，铜线里的电子却还在。要弄明白电子和电流的关系，我们先从一个不用接线的小实验说起。

找一把塑料梳子和几小片薄纸，在远离电路板的地方试试。先把梳子靠近纸片，通常没什么动静。用它梳几下干燥的头发，再凑近一点，没准还没碰到纸，纸角就翘起来了。空气潮湿时，现象可能不明显。

梳子没装电池，也没接电线，为什么会吸起纸片？这和手电筒里的电流有什么关系？

### 电子是粒子，电荷是它的一项性质

先看手电筒里的一小段铜线。铜是由许多铜原子组成的。每个铜原子中间都有一个很小的原子核，里面有带正电的质子和不带电的中子。原子核外有带负电的电子。

**电子是一种粒子，电荷是它具有的一种性质。** 所以「有几个电子」和「它们一共带多少电荷」是两个问题。知道每个电子带多少电荷，再乘以电子的个数，就能从第一个答案算出第二个。

我们用正号和负号区分两类电荷。同号相斥，异号相吸。一个质子和一个电子所带电荷的大小相等，符号相反。把它们的电荷相加，结果是零。**电中性只表示正负电荷的总和为零。** 一块不带净电荷的铜，里面照样有极多的电子。

假设一把原本不带电的梳子从头发上得到了 3 个电子。梳子多了 3 份负电荷，头发少了同样多的负电荷。把两边合起来算，电荷总量没有变。

物理学里把一个电子所带电荷的大小记作 `e`。电子带 `−e`，质子带 `+e`。刚才梳子多了 3 个电子，净电荷就是 `−3e`。电荷量常用 `Q` 表示，单位是库仑（C）。`e` 约为 `1.602 × 10⁻¹⁹ C`，小到什么程度，等会儿算一算流过铜线的电子数就知道了。

实际梳头时，梳子和头发之间可能有少量电荷转移。纸片本来可以不带净电荷。带电的梳子一靠近，纸片内部的正负电荷就会稍稍错开，这叫**极化**。靠近梳子的一侧受到的吸引力，比另一侧受到的排斥力大，纸片就被吸了过去。还想多看几个例子，可以翻翻 [OpenStax 的导体、绝缘体与感应起电图解](https://openstax.org/books/university-physics-volume-2/pages/5-2-conductors-insulators-and-charging-by-induction)。

### 铜芯和塑料外皮里都有电子，为什么偏要用铜来接线

区别在于电子能不能在材料里自由移动。塑料里的电子大多被束缚在原子或分子附近。铜里有一部分电子可以在整块金属中移动，叫作**传导电子**。铜原子余下的部分带正电，称为正离子。它们排列得很有规律，各自在原位附近振动。

开关断开时，传导电子也在动。想象在铜线上横着画一道线，一段时间内，分别数一数有多少电子从这里向左穿过，又有多少向右穿过。两边一样多，互相抵消，这段时间的平均电流就是零。

现在看一眼导线两头。需要接线的地方露出金属，方便两段导体接触。中间包着塑料，把挨在一起的铜线隔开。做后面的实验用现成的跳线就好，别在通电时剥线。

Table: 换一种材料，能移动的带电粒子也会变

| 在哪里 | 谁能搬运电荷 | 在桌上怎样理解 |
|---|---|---|
| 铜线、金属夹 | 传导电子 | 两个孔下方若共用一片金属夹，就能通过它连通 |
| 塑料外皮 | 普通低压下，可自由移动的载流子很少 | 两段外皮贴在一起，内部铜芯仍可互相绝缘 |
| 电池内部的电解质 | 正离子或负离子，依体系而定 | 电极处的化学反应把外部电子电流与内部离子电流联系起来 |
| 半导体 | 电子和空穴 | 一个电子空位由邻近电子填补后，空位移到了别处。可把空穴当作正载流子处理 |

### 电场怎样影响电子

带电的梳子还没碰到纸，纸片就动了。要描述梳子周围各处的电力有多大、朝哪边，物理学里用到一个词，叫**电场**。

想象在某处放一颗带少量正电的小粒子。它受到电场力的方向，就是那一点的电场方向。换成带负电的电子，受力方向便反过来。写成公式是 `F = qE`，其中 `E` 表示电场强度，`q` 是粒子带的电荷量，`F` 是它受到的电场力。

回到手电筒。为了看得更清楚，下面的模型把电源、开关、限流电阻和发光二极管（LED）摊开，接成一圈。先看开关断开时的铜线，再合上开关，找找电子的运动有什么变化。

<div id="charge-journey"></div>

1. **灯灭着，先找电子。** 点「剥开铜线」，再点「进入晶格」。橙色球代表排列整齐的正离子，蓝点代表传导电子。看一眼开关状态，铜线里明明有这么多电子，电流却是零。
2. **留在这一层合上开关。** 看图下方的箭头，再点「看约定电流」。箭头换了方向，灯的亮度和电流读数有没有变？这里换的是描述方向的约定，电池和开关都没动。
3. **再放大一次。** 点「一个电子」，然后断开开关。变成零的是电流。电子身上的负号还在，电荷量也和刚才一样。点回「完整回路」，找到刚才断开的地方。

这里的电源设为 3.3 V，方便跟后面的 LED 实验比较。别把图里的圆柱当成一节 1.5 V 的干电池。**蓝球只是代表电子的记号。** 大小、间距和运动速度都经过了调整。用平面图或关掉动效时，可以看开关状态和箭头的变化。

看蓝点时，别只盯着跑得最快的那一颗。假设某一小段时间里，往左穿过切面的有 103 个，往右的有 100 个。两边一抵，效果就和 3 个电子往左穿过去一样。即使有些电子换了方向，只要长时间看总是左边多一些，电子群就有了向左的**漂移**。这是为了方便计数随手举的例子。第 1.3 节会算出真实铜线里的数量级。也可以对照 [OpenStax 的导线截面图](https://openstax.org/books/university-physics-volume-2/pages/9-1-electrical-current)再看一次。

**电势高的地方，电场就一定强吗？** 想象你正从一面墙走向另一面墙。这两面墙是很大的平行金属板，右边规定为 0 V，左边接到 3 V。现在只看两板中间，先不管边缘。把一份很小的正电荷放进来，它会受到向右的力。换成一个电子，力就反过来了。

<div id="field" data-studio="field"></div>

把测点从四分之一处挪到四分之三处。电势从 2.25 V 变成 0.75 V，灰色箭头的方向没变，场强读数也没变。电势说的是这个点相对于我们选的零点，每单位正电荷有多少电势能。电场告诉你，试探电荷放在这里会受到多大的电场力，朝哪个方向。

再把间距从 5 mm 拉到 10 mm，电源仍维持 3 V。原来每毫米降低 0.6 V，现在每毫米只降低 0.3 V。这就是匀强电场里 `E = |ΔV| / d` 的直观含义。靠近小电极的地方，电场往往不均匀，不能照搬这个算式。

### 把表上的数字和刚才的现象对上

<figure class="fig">
<svg viewBox="0 0 660 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="从电荷到电流的因果链">
  <defs><marker id="ah1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#151515"/></marker></defs>
  <text x="164" y="24" text-anchor="middle" class="sml mut">产生</text>
  <text x="320" y="24" text-anchor="middle" class="sml mut">每库仑的功</text>
  <text x="476" y="24" text-anchor="middle" class="sml mut">驱动</text>
  <rect x="20" y="34" width="132" height="56" rx="4" fill="#fff" stroke="#151515" stroke-width="1.3"/>
  <text x="86" y="58" text-anchor="middle" class="big lb">电荷 q</text>
  <text x="86" y="77" text-anchor="middle" class="sml mut">粒子的基本属性</text>
  <rect x="176" y="34" width="132" height="56" rx="4" fill="#fff" stroke="#151515" stroke-width="1.3"/>
  <text x="242" y="58" text-anchor="middle" class="big lb">电场 E</text>
  <text x="242" y="77" text-anchor="middle" class="sml mut">电荷周围真实存在</text>
  <rect x="332" y="34" width="132" height="56" rx="4" fill="#e9f0ee" stroke="#0c5563" stroke-width="1.3"/>
  <text x="398" y="58" text-anchor="middle" class="big lb">电压 U</text>
  <text x="398" y="77" text-anchor="middle" class="sml mut">两点电位差（V）</text>
  <rect x="488" y="34" width="132" height="56" rx="4" fill="#fff" stroke="#151515" stroke-width="1.3"/>
  <text x="554" y="58" text-anchor="middle" class="big lb">电流 I</text>
  <text x="554" y="77" text-anchor="middle" class="sml mut">电荷的流量（A）</text>
  <line x1="152" y1="62" x2="172" y2="62" stroke="#151515" stroke-width="1.4" marker-end="url(#ah1)"/>
  <line x1="308" y1="62" x2="328" y2="62" stroke="#151515" stroke-width="1.4" marker-end="url(#ah1)"/>
  <line x1="464" y1="62" x2="484" y2="62" stroke="#151515" stroke-width="1.4" marker-end="url(#ah1)"/>
  <rect x="20" y="116" width="600" height="54" rx="5" fill="#fff" stroke="#8a8578" stroke-dasharray="5 4"/>
  <text x="320" y="138" text-anchor="middle" class="sml lb">电子 e⁻ 金属中的移动载流子</text>
  <text x="320" y="157" text-anchor="middle" class="sml mut">换成电池里的锂离子、半导体里的空穴，都能按每秒通过的电荷量计算电流</text>
  <rect x="20" y="190" width="290" height="46" rx="4" fill="#e9f0ee" stroke="#0c5563"/>
  <text x="165" y="210" text-anchor="middle" class="sml lb acc">电荷守恒</text>
  <text x="165" y="227" text-anchor="middle" class="sml">稳定时流入量等于流出量</text>
  <rect x="330" y="190" width="290" height="46" rx="4" fill="#f9ebe7" stroke="#a62d1d"/>
  <text x="475" y="210" text-anchor="middle" class="sml lb wrn">能量守恒</text>
  <text x="475" y="227" text-anchor="middle" class="sml">电源供能 = 负载用能 + 线路损耗</text>
</svg>
<figcaption>先读上排。静电场推动电荷，两点间电场对单位正电荷所做的功对应这两点的电压。电阻决定同样电压下能流过多大电流。再看下排，两笔账要分开算。</figcaption>
</figure>

万用表能测好几种电学量，拨到直流电压档，它就成了一只电压表。下面先看图，不用拿出工具。**每读一个电压，都要弄清红、黑两支表笔分别接在哪儿。**

量高度要选个地方当作零点。量电压时，我们也可以在电路里选一个点，规定它的电位是 0 V。各处相对于它的电压叫作电位。红表笔接 A，黑表笔接 B，万用表显示的是 **A 点的电位减去 B 点的电位**，写作 `UAB = VA − VB`。

比如 A 相对零点是 3.30 V，B 是 1.80 V。两支表笔放在 A、B 上，屏幕就显示 `3.30 − 1.80 = 1.50 V`。对调表笔，显示 −1.50 V。电路没变，变的是相减的顺序。

电位差也告诉你电场能做多少功。`1 V = 1 J/C`，J 是焦耳，能量的单位。在稳定的直流电路中，每有 1 C 的正电荷等效地从 3.3 V 端经负载走到 0 V 端，电场就向负载提供 3.3 J 能量。真实金属线中电子带负电，走向与正电荷相反，能量账仍然相同。

**电流有多大，要看单位时间内有多少电荷净流过。** 还记得画在铜线上的那道线吗？如果 2 秒钟里净通过了 6 毫库仑的电荷，平均每秒就是 3 毫库仑，电流为 3 毫安（mA）。

把这次除法写成通用的式子，平均电流 `I = ΔQ / Δt`。`ΔQ` 是净通过的电荷量，`Δt` 是这段时间有多长。每秒通过 1 库仑，就是 1 安培（A）。单位前加 m 表示千分之一，加 µ 表示百万分之一。

**电阻描述这段材料对电流的阻碍。** 同样长度、同样粗细的导线，换一种材料，电阻往往也会变。均匀导线的电阻 `R = ρL/S`，ρ 是材料在该温度下的电阻率，L 是长度，S 是导电部分的横截面积。拿同一卷线裁两段，一段 1 m、一段 2 m，长的那段电阻约翻倍。若截面积翻倍，电阻就减半。单位是欧姆，写成 Ω。

手电筒的灯一直亮着，电池里到底少了什么？电池储存着**化学能**，靠内部的化学反应持续供电。灯、电机这些用电的东西统称为**负载**。

一节旧电池带不动灯，单独量它的两端，有时还接近外壳上写的 1.5 V。可一接上灯，电压就降了下来。我们平时说电池「没电了」，常常指的是这种情况。电池和铜线里依然有电子。[第 3 章](ch3.html#ch3-1)会带你看懂这两次读数为什么不同。

:::sw 画电路时，顺手做两次加法
在各个接线点旁写下电位，沿导线标出电流大小和方向。假如流入分叉点的电流为 12 mA，分出两路，其中一路是 5 mA，另一条就得是 7 mA。写成算式就是 `12 − 5 − 7 = 0`，这叫基尔霍夫电流定律。

再绕一圈。电源把电位抬高 3.3 V，红灯上降 2.0 V，电阻上降 1.3 V。回到起点，算一遍 `+3.3 − 2.0 − 1.3 = 0`，这叫基尔霍夫电压定律。若算不平，先检查正负号和漏掉的支路。
:::

## 1.2 水位差与回路：从电池到灯，再回到电池

把电压比作水位差，有一处特别有用。两个水池一个高、一个低，中间的管子被阀门截断了，水位差还在，水却不流。电池两端量得到电压，灯的回线松了，一样不会有持续电流。

在下方的抽象图里，先找 `3V3` 和 `GND`。这里 `3V3` 表示电源的 3.3 V 正端，`GND` 接电源负端，我们把它当成 0 V。用手指从 `3V3` 出发，沿着电阻和 LED 走到 `GND`，再经过电源内部回到起点。这条能绕一圈的通路就叫**回路**。

图中水泵用来表示电源为维持这种差异而做的功。水管里流过同一批水的画面有局限，尤其别把它理解成某个电子会穿过电池的电解质，再绕回原地。

<figure class="fig fig-pair-fig" id="scene-loop">
<div class="pair">
<div class="pair-pane abstract">
<span class="pair-tag">抽象电路图</span>
<svg viewBox="0 0 660 312" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="电流回路与能量流向">
  <defs><marker id="ah2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#151515"/></marker></defs>
  <text x="112" y="58" text-anchor="middle" class="sml mut">USB 5 V 输入 → 板载稳压</text>
  <line x1="112" y1="66" x2="112" y2="94" stroke="#151515" stroke-width="1.4" marker-end="url(#ah2)"/>
  <rect x="48" y="96" width="128" height="96" rx="4" fill="#e9f0ee" stroke="#0c5563" stroke-width="1.3"/>
  <text x="112" y="128" text-anchor="middle" class="big lb">电源 3.3 V</text>
  <text x="112" y="150" text-anchor="middle" class="sml acc lb">维持电位差</text>
  <text x="112" y="170" text-anchor="middle" class="sml mut">逆着电场抬升电荷</text>
  <rect x="488" y="96" width="128" height="96" rx="4" fill="#fff" stroke="#151515" stroke-width="1.3"/>
  <text x="552" y="128" text-anchor="middle" class="big lb">负载</text>
  <text x="552" y="150" text-anchor="middle" class="sml mut">LED + 220 Ω 电阻</text>
  <text x="552" y="170" text-anchor="middle" class="sml mut">交出电位能</text>
  <line x1="176" y1="118" x2="484" y2="118" stroke="#151515" stroke-width="1.6" marker-end="url(#ah2)"/>
  <text x="332" y="108" text-anchor="middle" class="sml acc">电流（约定方向，+ → −）</text>
  <line x1="488" y1="170" x2="180" y2="170" stroke="#151515" stroke-width="1.6" marker-end="url(#ah2)"/>
  <text x="332" y="190" text-anchor="middle" class="sml acc">流回 GND（0 V）：不闭合就没有电流</text>
  <rect x="248" y="126" width="168" height="38" fill="#fbfaf6"/>
  <text x="332" y="143" text-anchor="middle" class="sml lb">各段净电流相同</text>
  <text x="332" y="159" text-anchor="middle" class="sml mut">能量转成光和热</text>
  <line x1="552" y1="192" x2="552" y2="212" stroke="#a62d1d" stroke-width="1.4" marker-end="url(#ah2)"/>
  <rect x="482" y="214" width="140" height="30" rx="4" fill="#f9ebe7" stroke="#a62d1d"/>
  <text x="552" y="233" text-anchor="middle" class="sml wrn lb">LED 发光 · 电阻发热</text>
  <text x="330" y="286" text-anchor="middle" class="sml mut">水位差对应电压 U　·　流量对应电流 I　·　电功率 P = U × I</text>
</svg>
</div>
<div class="pair-pane concrete">
<span class="pair-tag">形象对照图</span>
<svg viewBox="0 0 660 306" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="形象对照：水泵、水箱、水轮机组成的水力回路"><rect x="46" y="214" width="542" height="60" fill="#cfe6ea"/><line x1="46" y1="214" x2="588" y2="214" stroke="#9fc9d1" stroke-width="2"/><path d="M70 232 q 7 -4 14 0 t 14 0" fill="none" stroke="#9fc9d1" stroke-width="1.6"/><path d="M96 232 q 7 -4 14 0 t 14 0" fill="none" stroke="#9fc9d1" stroke-width="1.6"/><path d="M250 232 q 7 -4 14 0 t 14 0" fill="none" stroke="#9fc9d1" stroke-width="1.6"/><path d="M280 232 q 7 -4 14 0 t 14 0" fill="none" stroke="#9fc9d1" stroke-width="1.6"/><rect x="36" y="274" width="590" height="9" fill="#e6dfcf" stroke="#c9c0ae" stroke-width="1"/><text x="60" y="264" class="sml mut">低处水池（0 V）</text><rect x="407" y="88" width="178" height="59" rx="2" fill="#cfe6ea"/><line x1="407" y1="88" x2="585" y2="88" stroke="#9fc9d1" stroke-width="2"/><rect x="404" y="56" width="184" height="94" rx="3" fill="none" stroke="#6f6a5f" stroke-width="1.8"/><text x="496" y="78" class="sml lb acc" text-anchor="middle">高位水箱：水被抬到这里</text><path d="M114 214 L114 74 L404 74" fill="none" stroke="#86b6c0" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M114 214 L114 74 L404 74" fill="none" stroke="#cfe6ea" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M114 214 L114 74 L404 74" fill="none" stroke="#0c5563" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="anim-flow"/><polygon points="0,0 -10.5,-7 -10.5,7" fill="#0c5563" transform="translate(300,74) rotate(0)"/><polygon points="0,0 -10.5,-7 -10.5,7" fill="#0c5563" transform="translate(114,104) rotate(-90)"/><polygon points="0,0 -10.5,-7 -10.5,7" fill="#0c5563" transform="translate(114,76) rotate(-90)"/><circle cx="114" cy="170" r="30" fill="#e9f0ee" stroke="#0c5563" stroke-width="2.2"/><path d="M114 170 L136 170" stroke="#0c5563" stroke-width="2.6" transform="rotate(0 114 170)"/><path d="M114 170 L136 170" stroke="#0c5563" stroke-width="2.6" transform="rotate(120 114 170)"/><path d="M114 170 L136 170" stroke="#0c5563" stroke-width="2.6" transform="rotate(240 114 170)"/><text x="156" y="160" class="sml lb">水泵（电源）</text><text x="156" y="176" class="sml mut">把水从低处抬到高处</text><text x="156" y="192" class="tiny mut">花掉能量 · 电池 / USB 口</text><path d="M540 150 L540 214" fill="none" stroke="#86b6c0" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M540 150 L540 164" fill="none" stroke="#cfe6ea" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M540 200 L540 214" fill="none" stroke="#cfe6ea" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M540 150 L540 164" fill="none" stroke="#0c5563" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="anim-flow"/><g class="anim-spin"><circle cx="540" cy="182" r="18" fill="#fbfaf6" stroke="#0c5563" stroke-width="2"/><line x1="540" y1="182" x2="555.0" y2="182.0" stroke="#0c5563" stroke-width="1.4"/><line x1="540" y1="182" x2="547.5" y2="195.0" stroke="#0c5563" stroke-width="1.4"/><line x1="540" y1="182" x2="532.5" y2="195.0" stroke="#0c5563" stroke-width="1.4"/><line x1="540" y1="182" x2="525.0" y2="182.0" stroke="#0c5563" stroke-width="1.4"/><line x1="540" y1="182" x2="532.5" y2="169.0" stroke="#0c5563" stroke-width="1.4"/><line x1="540" y1="182" x2="547.5" y2="169.0" stroke="#0c5563" stroke-width="1.4"/><circle cx="540" cy="182" r="4.0" fill="#0c5563"/></g><text x="516" y="176" class="sml lb" text-anchor="end">水轮机（负载）</text><text x="516" y="191" class="sml mut" text-anchor="end">电阻 / LED</text><text x="516" y="205" class="tiny mut" text-anchor="end">水推它转 · 落差花在这</text><line x1="588" y1="88" x2="646" y2="88" stroke="#6f6a5f" stroke-width="1" stroke-dasharray="3 3"/><line x1="588" y1="214" x2="646" y2="214" stroke="#6f6a5f" stroke-width="1" stroke-dasharray="3 3"/><line x1="636" y1="94" x2="636" y2="208" stroke="#0c5563" stroke-width="1.6" marker-start="url(#p1d)" marker-end="url(#p1d)"/><text x="626" y="108" class="sml lb acc" text-anchor="end">水位差</text><text x="626" y="124" class="sml lb acc" text-anchor="end">电压 U</text><text x="626" y="142" class="big lb acc" text-anchor="end">3.3 V</text><defs>
<marker id="p1a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#0c5563"/></marker>
<marker id="p1d" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#0c5563"/></marker>
</defs><text x="40" y="299" class="sml mut">水泵把水抬上去花能量；水从高处经水轮机回到低处，能量交给轮子。水一滴没少——电荷也一样。</text></svg>
</div>
<!--scene:loop-->
</div>
<figcaption>水泵维持水位差，电源维持电位差。试着在三种图里各走一圈，找出能量从哪儿来，又在哪里变成了机械能、光或热。</figcaption>
</figure>

**图上写着「地」，要接到大地吗？**

在手电筒这个例子里，不用。图纸上的 `GND` 读作「地」，是电路里选定的 0 V 参考点。一块电路板上，许多标着 GND 的地方可能由一大片铜箔连在一起。

电池供电的小板可以跟大地没有电气连接。接上电脑或示波器后，GND 也可能通过这些设备与大地相连。第 2 章还会讲到保护接地，那是电力系统里专门用来保障安全的措施。

### 断路后，3.3 V 在哪里

这次只在纸上画，回路里留一只 1 kΩ 的电阻，先拿掉 LED。把开关放到电阻和 GND 之间，给中间这个接点取名 A。假设电源稳定，忽略导线和闭合开关的电阻，电压表对电路的影响也很小。

<figure class="fig">
<svg viewBox="0 0 520 194" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="开关断开时 A 与电源正端等电位，闭合时 A 与负端等电位">
<g fill="#faf8f3" stroke="#d1cbc0"><rect x="6" y="7" width="249" height="180" rx="8"/><rect x="265" y="7" width="249" height="180" rx="8"/></g>
<g fill="none" stroke-width="3" stroke-linecap="round">
<path stroke="#a62d1d" d="M37 93H82M136 93H192L219 62M297 93H342"/>
<path stroke="#0c5563" d="M225 93H235M396 93H495"/>
<g fill="#fff" stroke="#272923" stroke-width="1.8"><rect x="82" y="81" width="54" height="24"/><rect x="342" y="81" width="54" height="24"/></g>
<path class="anim-flow" d="M297 93H341M397 93H493" stroke="#eb9e16" stroke-width="4"/>
</g>
<g fill="#a62d1d"><circle cx="37" cy="93" r="5"/><circle cx="167" cy="93" r="5"/><circle cx="192" cy="93" r="4"/><circle cx="297" cy="93" r="5"/></g>
<g fill="#0c5563"><circle cx="225" cy="93" r="4"/><circle cx="427" cy="93" r="5"/><circle cx="452" cy="93" r="4"/><circle cx="485" cy="93" r="4"/></g>
<g text-anchor="middle">
<text x="130" y="32" class="big lb">开关断开</text><text x="109" y="98" class="lb">1 kΩ</text>
<text x="37" y="70" class="wrn lb">3V3</text><text x="167" y="70" class="big lb wrn">A</text><text x="225" y="121" class="acc lb">GND</text>
<text x="130" y="146" class="big lb wrn">A 跟着 3V3</text>
<text x="130" y="170" class="big">电阻两端没有电位差</text>
<text x="390" y="32" class="big lb">开关闭合</text><text x="369" y="98" class="lb">1 kΩ</text>
<text x="297" y="70" class="wrn lb">3V3</text><text x="427" y="70" class="big lb acc">A</text><text x="485" y="121" class="acc lb">GND</text>
<text x="390" y="146" class="big lb acc">A 接到 GND</text>
<text x="390" y="170" class="big">电阻两端相差 3.3 V</text>
</g>
</svg>
<figcaption>红色标出 3.3 V，绿色标出 0 V。3V3 和 GND 分别接在同一电源的正、负两端，图里省略了电源。两张图里 A 的位置一样，颜色却变了。</figcaption>
</figure>

第一遍，把黑表笔固定在 GND，红表笔放在 A 点。第二遍，黑表笔移到 A 点，红表笔移到电阻靠电源的一端。试着只看第一列，分别猜出这两次的读数。

| 开关 | A 点对 GND | 电阻两端 | 判断依据 |
|---|---|---|---|
| 断开 | 约 3.3 V | 约 0 V | 电阻里几乎无电流，电源电压几乎全落在开关两端 |
| 闭合 | 约 0 V | 约 3.3 V | A 点接通了 GND，电流通过电阻 |

为什么隔着一只电阻，A 还能有 3.3 V？把电阻想成一个会掉电压的元件，容易漏掉一个条件。**得有电流通过，它两端才会有压降。** 断开时几乎没电流，电阻两头就几乎一样高。合上时，开关把 A 接到 GND，电流才有了完整的路。

假如 A 点读到 0 V，怎么分清「开关闭合」和「根本没有供电」？黑笔留在 GND，再把红笔移到电阻靠电源的一端。先确认这头仍有 3.3 V，前面的判断才有依据。把这张图留着，[第 5 章的上拉按钮](ch5.html#ch5-2)就用到了这个接法。

## 1.3 为什么电流箭头和电子走向相反，灯又亮得那么快

### 先给一根水平的铜线规定方向

假设这段铜线左端的电位高，右端的电位低。接通电路，等电流稳定下来，铜线里的电场就从左指向右。人们约定，**正电荷向哪边移动，电流的箭头就指向哪边**。

可在铜线里，能自由移动的是带负电的电子。它们平均向左漂移，电流箭头却要画向右边。下次再看到这两支方向相反的箭头，先看图例，弄清哪一支画的是电子。

在纸上画电池和电阻，只要标一套箭头就够了。沿电源正端、外部电阻、负端画出约定电流。下次看二极管、晶体管和电源手册，照这套方向读。需要解释材料内部发生什么时，才换到电子的视角。

### 一毫安究竟有多少电子

取 1 mA 的稳定电流，观察 1 s。通过截面的净电荷量大小是 `0.001 A × 1 s = 0.001 C`。用它除以单个电子所带电荷的大小，得到 `0.001 / (1.602 × 10⁻¹⁹) ≈ 6.24 × 10¹⁵`。也就是两个方向穿过截面的电子数相差约 6240 万亿个。这里数的是**净通过量**，来回穿越以后相互抵消的部分不计入这个数。

再看电池上常见的 `1000 mAh`。它等于 `1 Ah = 1 A × 3600 s = 3600 C`。这是规定放电条件下转移的电荷量。要知道同样标 1 Ah 的两块电池哪块能提供更多能量，还要看电压，第 3 章会把它换成瓦时。

### 为什么不用等电子走完全程

合上开关，首先改变的是开关附近的电磁场。这种变化沿导线和周围空间向外传播，导体表面极少量的电荷重新分布，各处的电场和电流随之调整。某段导线一旦受到影响，那一段原有的传导电子就开始有净漂移。不同位置有先后，只是在桌上这么短的线路里，传播时间远小于人眼能分辨的时间。

取一个便于心算的例子。假设某对导线中的信号传播速度为 `2 × 10⁸ m/s`，传播 1 m 只用 `5 ns`，也就是十亿分之五秒。具体速度与导线排列和周围绝缘材料有关。LED 多快达到能看见的亮度，还要看电源、开关和回路本身怎样响应。

再估一估电子的漂移速度。假设每立方米铜中有约 `8.5 × 10²⁸` 个传导电子，截面积为 `1 mm² = 10⁻⁶ m²`，电流取 1 A。每秒净通过约 `6.24 × 10¹⁸` 个电子。若把相同数目的电子凑成一小段铜线，这段线有多长？

> `6.24 × 10¹⁸ / (8.5 × 10²⁸ × 10⁻⁶) m ≈ 0.000073 m = 0.073 mm`

这个长度就是电子群一秒内平均沿导线漂移的距离。照这个平均速度走 1 m 要接近 4 小时。灯当然不用等上四小时。想看从截面推导 `I = neSv` 的过程，可读 [OpenStax 的金属导电模型](https://openstax.org/books/university-physics-volume-2/pages/9-2-model-of-conduction-in-metals)。

:::warn 断开开关后还能量到电压吗
能。灯灭只说明它没有得到足够的能量。断开处两端反而可能承担全部电源电压，电容也可能仍带电。全书动手范围限于低压直流小电路。不要用手测试带电情况，不碰插座内部、市电设备内部或高压电源。
:::

## 1.4 用欧姆定律算电流，再算一盏灯有多费电

想比较两盏灯哪盏更费电，除了看功率，还得问各自亮了多久。功率说的是每秒转移多少能量，`1 W = 1 J/s`。在下面的式子里，单独的字母 W 代表能量，写在数字后面的 W 则读作「瓦」，是功率的单位。

在稳定的直流电路里，先算电流，再算功率，最后乘时间。含 R 的等式只用于欧姆电阻。

> `I = U / R`　　`P = U × I = I² × R = U² / R`　　`W = P × t = U × I × t`

算之前先问一句，U 是哪两个点之间的电压，I 又流过哪个元件？把一只 220 Ω 电阻和 LED 首尾相接，中间没有岔路，这种接法叫**串联**。用 `I = U / R` 算这只电阻里的电流，要代入**电阻两端的电压**，也叫它的压降。直接拿电源的 3.3 V 去除，就漏掉了 LED 分到的那一部分。

对于温度相对稳定的欧姆电阻，电压翻倍，电流也近似翻倍。LED 的电流和电压没有这么简单的比例关系。即使能用某次测得的 `U/I` 算出一个数，也不能拿这个数去预测另一种供电下的 LED 电流。

:::tip 算例 · 让红灯亮一分钟
沿前面的 LED 回路从正端走一圈。假设红色发光二极管（LED）正向压降约 2.0 V，电阻是 220 Ω。剩给电阻的电压为 `3.3 − 2.0 = 1.3 V`。两者串联，流过它们的是同一股电流。

1. 电流 `1.3 V / 220 Ω ≈ 0.00591 A = 5.91 mA`。小写 m 代表千分之一。
2. 电阻发热约 `1.3 × 5.91 = 7.68 mW`，LED 吸收约 `2.0 × 5.91 = 11.82 mW`。加起来正好等于电源输出的 `3.3 × 5.91 ≈ 19.5 mW`。
3. 亮一分钟，消耗的电能约为 `0.0195 W × 60 s = 1.17 J`。把同一个电阻移到 LED 另一侧，结果不变。若短接掉它，电流就失去了限制，可能损坏 LED 或输出脚。

这里把 LED 压降当作已知近似值。实物的压降会随电流和温度改变，第 9 章再用万用表验证。
:::

### 先算一个能当场查错的数

把电阻改成 1 kΩ。保持刚才的假设，电阻仍分到 1.3 V，电流应降至 `1.3 V / 1000 Ω = 1.3 mA`。如果算出 1300 mA，先看清 1 kΩ 中的 k。电阻发热功率用两种方式验算，`1.3 V × 1.3 mA = 1.69 mW`，也可以用 `(1.3 V)² / 1000 Ω = 0.00169 W`。两者一致。下面的实验可以保留第一组读数，再换阻值比较。

电流从 LED 一端进入，从另一端流出，两端电流相同。能量却有一部分变成光，另一部分使器件发热。沿途的电阻和导线也会发热。若把负载换成电机，输出就还包括带动转轴的机械功。为什么同一股电流能在不同地方交出不同的能量？看每一段各自的电压降就知道了。

:::note 同一根线，为什么换个负载就热了
一根线电阻为 0.1 Ω。通过 0.1 A 时，线上损耗 `0.1² × 0.1 = 0.001 W`。电流变成 1 A，损耗升到 `1² × 0.1 = 0.1 W`。电流增加到十倍，同一段线发热功率就增加到一百倍。这个例子只比较损耗，不能用来认定某根线允许通过多少电流。
:::

:::lab 同一组参数，为什么另一个实验算出了 6.24 mA
先在[本章的红灯实验](#lab)里保留 3.3 V、220 Ω 和闭合的开关，记下电流。再打开[电路实验室的第一盏灯](lab.html?demo=lamp)，把电源电压改成 3.3 V，点 R1，把阻值改成 220 Ω，按「运行」。往下看「支路读数」。先抄 R1 两端的电压，再抄 D1 两端的电压，最后看电流。

1. 本章把红灯压降固定为 2.00 V。留给电阻 1.30 V，算出约 5.91 mA。
2. 实验室让红灯压降随电流变化。D1 约为 1.925 V，R1 约为 1.373 V，另外一点落在电源内部、开关和跳线上。试着用 `1.373 V / 220 Ω` 验算，约为 6.24 mA。

两边都用了欧姆定律，代入的电阻压降却差了约 0.073 V。用这个差值除以 220 Ω，刚好就能解释多出来的约 0.33 mA。换成手里的真灯，先量**这只电阻两端**，就不用猜灯会分走多少伏了。
:::

## 1.5 用一节干电池验证你的判断

Table: 电学概念与常见误区

| 概念 | 一句话 | 单位或例子 | 常见误区 |
|---|---|---|---|
| 电荷 q | 粒子属性，严格守恒 | `e = 1.6×10⁻¹⁹ C` | 以为电会被「用光」 |
| 电场 E | 描述电荷在某处会受到怎样的电场力 | 单位 V/m | 把电子受力方向当成电场方向 |
| 电压 U | 两点电位差，`1 V = 1 J/C` | 3.3 V、5 V、220 V | 离开参照点谈电压 |
| 电流 I | 每秒净通过的电荷量，`1 A = 1 C/s` | mA 到 A | 把电流当成「电荷量」 |
| 电阻 R | 由材料、尺寸、温度决定 | 330 Ω、10 kΩ | 以为 R 由 U、I 决定 |
| 功率 P | 每秒能量，`P = UI` | mW、W | 混淆功率与能量 |
| 回路 | 持续的直流电流要有去路和回路 | 导线、电源和负载围成一圈 | 忘了接回电源负端的那根线 |
| GND | 约定的 0 V 参照点 | 板内铜箔 | 以为要接大地 |

:::lab 动手实验 · 只用电压档估算电流
准备一节装在电池盒里的 1.5 V 干电池、1 kΩ 和 2 kΩ 电阻各一只、一台万用表。全程只用这节干电池。**每次改线前先取出电池，别让正负极直接相碰。不要把电流档跨接在电池两端。**

1. 黑笔插 COM，红笔插 VΩ，拨直流电压档（手动表可选 20 V），黑笔接负极、红笔接正极，量电池空载电压，记下 `U`。
2. 取出电池。让 1 kΩ 电阻的一脚接电池盒正端，另一脚接负端。先在纸上算好 `U / 1 kΩ`，看看是不是约 1.5 mA。
3. 装回电池，保持直流电压档。红笔碰电阻接正端的那只脚，黑笔碰另一只脚。记下这次读数，用它除以 1 kΩ 就得到带载时的电流估计值。
4. 取出电池，换成 2 kΩ，再重复上一步。先猜电流会变大还是变小，再看数字。完成后取出电池。

下面是示例记录。把**量出来的电压**和**算出来的电流**分开写，这次没有直接测电流。第一次用表可以对照 [Fluke 的直流电压测量图解](https://www.fluke.com/en-us/learn/blog/digital-multimeters/how-to-measure-dc-voltage-with-a-digital-multimeter)。
:::

| 电池盒接了什么 | 两支表笔放在哪里 | 电压示例 | 用标称阻值估算的电流 |
|---|---|---|---|
| 只有电压表 | 电池正、负极 | 1.52 V | 暂时忽略表本身的电流 |
| 1 kΩ 电阻 | 这只电阻的两脚 | 1.50 V | `1.50 / 1 = 1.50 mA` |
| 2 kΩ 电阻 | 换上去的电阻两脚 | 1.51 V | `1.51 / 2 ≈ 0.76 mA` |

最后一列为什么可以直接除以 2？`2 kΩ = 2000 Ω`，用伏除以欧，得到 `0.000755 A`。再乘 1000 换成毫安，恰好把刚才的 1000 抵消了。以后看到 `V / kΩ`，就知道结果该写 `mA`。

如果电池两端还有 1.5 V，电阻两端却接近 0 V，先取出电池，检查电池盒弹片、接头和电阻引脚。若两个数都接近 0 V，先确认档位、插孔与表笔接触，再单独量一次空载电池。

想进一步看电压与电流为什么未必成正比，可以对照 [OpenStax《大学物理》第 2 卷 9.4 节](https://openstax.org/books/university-physics-volume-2/pages/9-4-ohms-law) 中的伏安曲线。

## 本章小结

- 电子带负电。电中性表示正负相抵。稳定回路中，电阻两端的电流相同，电能在电阻上转成热。
- 电压是两点间的电位差（`1 V = 1 J/C`）。电流表示电荷流动的快慢（`1 A = 1 C/s`）。均匀导线的电阻与材料、长度和横截面积有关（`R = ρL/S`）。
- 持续的直流电流要有闭合回路。GND 是约定的 0 V，可以与大地绝缘。
- 铜线里，约定电流方向与电子漂移方向相反。电磁信号传播的速度远高于电子的漂移速度。
- 功率 `P = UI`。计算某一段导线的压降和发热时，用流过这段线的电流，先算 `IR`，再乘一次 I。

**练习 1-1**　一根 1 m 长、截面积 0.5 mm² 的铜导线，电阻约 0.035 Ω。通过 3 A 电流时，线上压降和发热功率各是多少？假设回程线电阻忽略不计，若用它把 3.3 V 送给一个 100 mA 的传感器，传感器端电压变成多少？（参考答案见附录 C。）
