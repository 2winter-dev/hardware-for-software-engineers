<!--meta
part: I
part_cn: 一
part_title: 物理层：电到底是什么
part_intro: 软件工程师熟悉协议、状态机和内存，但再往下，硬件的地基是电荷、电场和回路。这三章只用初中物理量级的数学，把电压、电流、电阻、电容、电源和内阻讲到你能自己推导接线的程度。别急着背公式，先建立那张因果图。
num: 1
title: 硬件的物理层
subtitle: 电荷、电压、电流与电阻
lead: 一根没接负载的电池线，表上有电压，却几乎没有电流。接上一盏灯，它亮了。电线里到底多了什么？从这两个状态出发，学会用一对表笔问对问题。
goals: 说清电荷、电场、电压、电流、电阻、电子之间的关系，而不是背名词 | 用「水位差 + 回路」推导电压、电流、功率，解释为什么电荷不被消耗 | 分辨约定电流方向和电子真实运动方向，知道为什么开关一按灯就亮 | 沿着电源、负载和回线读完一张图，算出每段压降与发热
seo_title: 电压、电流、电阻与欧姆定律
description: 电池两端有电压，为什么电流可能接近零？沿着电源、负载和回线看懂电路，在 LED 实验里改变串联电阻，对照电流、亮度与电阻发热。
-->

## 1.1 电不是一种东西

先看一个故障。红灯没亮，程序员说「我已经给了 3.3 V」。同伴问「量的是哪两个点？」他量的是电源正负极，灯的回线却松了。**一对表笔能回答两点之间差了多少伏，要知道有没有持续电流，还得沿线路找回去的路。**

以下先研究稳定的直流小电路。把板子缩小到一根线，再放大回整条回路，六个常用名词就各有了位置。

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
  <text x="320" y="138" text-anchor="middle" class="sml lb">电子 e⁻ 只是最常用的载流子（搬运工）</text>
  <text x="320" y="157" text-anchor="middle" class="sml mut">换成电池里的锂离子、半导体里的空穴，「电」的规律原样成立</text>
  <rect x="20" y="190" width="290" height="46" rx="4" fill="#e9f0ee" stroke="#0c5563"/>
  <text x="165" y="210" text-anchor="middle" class="sml lb acc">电荷守恒</text>
  <text x="165" y="227" text-anchor="middle" class="sml">电荷只循环，不会被消耗</text>
  <rect x="330" y="190" width="290" height="46" rx="4" fill="#f9ebe7" stroke="#a62d1d"/>
  <text x="475" y="210" text-anchor="middle" class="sml lb wrn">能量守恒</text>
  <text x="475" y="227" text-anchor="middle" class="sml">电源供能 = 负载用能 + 线路损耗</text>
</svg>
<figcaption>先读上排。静电场推动电荷，两点间电场对单位正电荷所做的功对应这两点的电压。电阻决定同样电压下能流过多大电流。再看下排，两笔账要分开算。</figcaption>
</figure>

**电荷 q** 是粒子的基本属性。质子带 +e，电子带 −e，`e ≈ 1.602×10⁻¹⁹ C`。它不是「一团物质」——你拿不出一坨电荷，只能拿出「带电荷的粒子」。导线里、空气里、你自己身上，到处都有电荷，通常正负相抵，摩擦后局部也会有多余的净电荷。

**电场 E** 是电荷周围真实存在的一种场，对任何电荷施加力 `F = qE`。两张纸之间的静电吸附、毛衣上的火花、闪电，全是它在干活。电场传递的是力，不是电荷本身。

**电压 U** 是两点之间的电位差。定义是「把 1 库仑正电荷从低点搬到高点要花多少焦耳」：`U = W / q`，所以 `1 V = 1 J/C`。3.3 V 的准确含义是：每 1 库仑电荷从 3V3 流到 GND，能交出 3.3 焦耳能量。注意它是**差值**，必须说「哪两点之间」——离开参照点谈电压没有意义。

**电流 I** 是电荷的流量：`I = ΔQ / Δt`，`1 A = 1 C/s`。它衡量「每秒有多少库仑经过这个截面」，不是「电」本身，而是电荷流动的快慢。

**电子 e⁻** 是最常见的载流子：金属里靠它，电池的电解质中靠离子，半导体里靠电子和空穴。**电 ≠ 电子**：换了搬运工，仍可以用库仑每秒计量电流。

**电阻 R** 描述导电的难易程度，单位是欧姆（Ω）。对温度稳定的均匀金属线，`R = ρL/S`。材料决定电阻率 ρ，长度 L 加倍，电阻也加倍，横截面积 S 加倍，电阻减半。对欧姆电阻，两端电压与流过它的电流成正比，即 `U = IR`。

电池「没电」时，电荷依然存在。电池内部的化学反应已经难以在当前负载下维持需要的电压。电荷守恒，能量也守恒，变化的是能量的形式。

:::sw 在纸上跑两个断言
把电路画成一张图。节点存电位，边上标电流及方向。假如流入分叉点的电流为 12 mA，分出两路，其中一路是 5 mA，另一条就得是 7 mA。第一条断言是 `12 − 5 − 7 = 0`，这叫基尔霍夫电流定律。

再绕一圈。电源把电位抬高 3.3 V，红灯上降 2.0 V，电阻上降 1.3 V。回到起点，第二条断言是 `+3.3 − 2.0 − 1.3 = 0`，这叫基尔霍夫电压定律。若算不平，先检查正负号和漏掉的支路。
:::

## 1.2 水位差与回路：从电池到灯，再回到电池

把所有公式忘掉，只留两条也能推出大半电路：

1. **电压是高度差。** 电源把正电荷抬到高电位（比如 3.3 V），把低电位那端定为 0 V（GND）。
2. **电流必须流成一圈。** 电荷从高处出发，经过负载回到低处，再由电源抬回去。在这个单回路里，剪断任一处，稳定电流就消失了。

<figure class="fig fig-pair-fig">
<div class="pair">
<div class="pair-pane abstract">
<span class="pair-tag">抽象电路图</span>
<svg viewBox="0 0 660 312" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="电流回路与能量流向">
  <defs><marker id="ah2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#151515"/></marker></defs>
  <text x="112" y="58" text-anchor="middle" class="sml mut">USB 5 V 输入 → 板载稳压</text>
  <line x1="112" y1="66" x2="112" y2="94" stroke="#151515" stroke-width="1.4" marker-end="url(#ah2)"/>
  <rect x="48" y="96" width="128" height="96" rx="4" fill="#e9f0ee" stroke="#0c5563" stroke-width="1.3"/>
  <text x="112" y="128" text-anchor="middle" class="big lb">电源 3.3 V</text>
  <text x="112" y="150" text-anchor="middle" class="sml acc lb">电荷电梯</text>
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
  <text x="332" y="143" text-anchor="middle" class="sml lb">电荷绕圈，一圈不少</text>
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
</div>
<figcaption>上图是抽象电路图：电源把电荷抬到 3.3 V，电荷经负载流回 0 V，途中交出能量。下图换成看得见的水路：水泵把水抬到高处水箱，水沿水管落下冲转水轮机，再流回低处水池——水仍在循环，能量已转移给水轮。</figcaption>
</figure>

没有接地的「地」是什么？是**人为选定的 0 V 参照点**。整块板子内部常用一大片连通的铜箔做参考。电池供电的小板可以对大地悬浮，连上电脑或示波器后，GND 也可能经设备与大地相连。电力系统的保护接地才是真的连到大地，那是另一套安全设计（见第 2 章）。

## 1.3 方向、速度与两个反直觉事实

电路图里的电流箭头从 + 经负载流向 −。这是富兰克林定下的**约定方向**，那时他还不知道电子的存在。后来发现金属里的自由电子带负电，真实运动方向恰好相反：从 − 到 +。两种说法都对，只是描述对象不同；做电路分析统一用约定方向，别每次换算。

第二个反直觉事实是速度。铜线里电子的**平均漂移速度取决于电流和截面，可能只有每秒零点几毫米**，但导线里电场的变化以接近光速传播。你按下开关，灯几乎立刻亮，不是因为某个电子一路跑到了灯里，而是**整根导线里本来就铺满了自由电子**，电场一建立，大家一起开始动——像一根早就灌满水的水管，水泵一开，出口立刻出水。

:::warn 断开开关后还能量到电压吗
能。灯灭只说明它没有得到足够的能量。断开处两端反而可能承担全部电源电压，电容也可能仍带电。全书动手范围限于低压直流小电路。不要用手测试带电情况，不碰插座内部、市电设备内部或高压电源。
:::

## 1.4 欧姆定律、功率与能量去哪了

稳定直流下先算电流，再算功率，最后乘持续时间。下面含 R 的等式只用于欧姆电阻，能量 W 的单位是焦耳（J），功率 P 的单位是瓦（W）。

> `I = U / R`　　`P = U × I = I² × R = U² / R`　　`W = P × t = U × I × t`

`R = U/I` 只是电阻的**测量式**，不是它的成因。电阻由 `R = ρL/S` 决定，而且随温度变化：灯丝冷态和热态电阻差好几倍，所以白炽灯的伏安曲线不是直线；二极管更彻底——它单向导通，根本不是线性电阻。

:::tip 算例 · 让红灯亮一分钟
沿图 1-2 从正端走一圈。假设红色发光二极管（LED）正向压降约 2.0 V，电阻是 220 Ω。剩给电阻的电压为 `3.3 − 2.0 = 1.3 V`。两者串联，流过它们的是同一股电流。

1. 电流 `1.3 V / 220 Ω ≈ 0.00591 A = 5.91 mA`。小写 m 代表千分之一。
2. 电阻发热约 `1.3 × 5.91 = 7.68 mW`，LED 吸收约 `2.0 × 5.91 = 11.82 mW`。加起来正好等于电源输出的 `3.3 × 5.91 ≈ 19.5 mW`。
3. 亮一分钟，用能 `0.0195 W × 60 s = 1.17 J`。把同一个电阻移到 LED 另一侧，结果不变。若短接掉它，电流就失去了限制，可能损坏 LED 或输出脚。

这里把 LED 压降当作已知近似值。实物的压降会随电流和温度改变，第 9 章再用万用表验证。
:::

能量最后去了哪里？

- **电阻、导线、芯片**：运动中的载流子与晶格相互作用，把能量传给材料，表现为发热。
- **LED**：电子与空穴复合放出光子（光，最终也被吸收成热）。
- **电机、舵机**：安培力做机械功（最终被摩擦耗成热）。
- **电池充电**：变成化学势能存起来。

所以「电被消耗了」这句话，把对象换一下才准确：**在这个直流回路中，电荷持续流动，能量从电源传给负载，转化成光、热等形式。**

:::note 电压做功与路径无关
静电场是保守场，所以 1 C 电荷从 3.3 V 到 0 V 交出的总能量是 3.3 J，与中间绕了多少路、经过几个元件无关。沿途按各元件的电压降分配：电阻掉 1.8 V 就交出 1.8 J，剩下 1.5 J 掉在别处，到 GND 时累计正好 3.3 J。距离只通过导线电阻 `R = ρL/S` 间接进入——电流相同时，线越长越细，线上的 `I²R` 热损越大。高压输电就是这个道理：同送 1 kW，电压升 100 倍，电流降到 1/100，线损降到 1/10000。
:::

## 1.5 一页收束

Table: 电学概念与常见误区

| 概念 | 一句话 | 典型值 | 常见误区 |
|---|---|---|---|
| 电荷 q | 粒子属性，严格守恒 | `e = 1.6×10⁻¹⁹ C` | 以为电会被「用光」 |
| 电场 E | 真实存在的场，对电荷施力 | 由电位差产生 | 以为是数学虚构 |
| 电压 U | 两点电位差，`1 V = 1 J/C` | 3.3 V、5 V、220 V | 离开参照点谈电压 |
| 电流 I | 电荷流量，`1 A = 1 C/s` | mA 到 A | 把电流当成「电荷量」 |
| 电阻 R | 由材料、尺寸、温度决定 | 330 Ω、10 kΩ | 以为 R 由 U、I 决定 |
| 功率 P | 每秒能量，`P = UI` | mW、W | 混淆功率与能量 |
| 回路 | 电流必须闭合 | — | 为什么只接一根线灯不亮 |
| GND | 约定的 0 V 参照点 | 板内铜箔 | 以为要接大地 |

:::lab 动手实验：用一节电池估算电流
需要：一节 1.5 V 干电池、两个不同阻值的电阻（1 kΩ 和 2 kΩ）、一台万用表。

1. 黑笔插 COM，红笔插 VΩ，拨直流电压档（手动表可选 20 V），黑笔接负极、红笔接正极，量电池空载电压，记下 `U`。
2. 把 1 kΩ 电阻接到电池两端，电流理论值 `I = U / 1 kΩ`，约 1.5 mA。
3. 用电压档量电阻两端，应当接近 U。想测电流必须把表**串**进回路（第 9 章讲怎么串），千万别把电流档跨接在电池两端。
4. 换成 2 kΩ：用实测电压除以新阻值，预计约 0.75 mA。若显示负电压，先看表笔方向。

换线前先断开电池，切勿让两极直接碰在一起。这里用电压推算电流，尚未独立测量电流。**这个实验只用干电池，严禁接入市电。**
:::

想进一步看电压与电流为什么未必成正比，可以对照 [OpenStax《大学物理》第 2 卷 9.4 节](https://openstax.org/books/university-physics-volume-2/pages/9-4-ohms-law) 中的伏安曲线。

## 本章小结

- 电荷守恒：电荷只是循环，不被消耗；能量守恒：电源供给的能量转化为光、热、机械能等。
- 电压是两点电位差（`1 V = 1 J/C`），电流是流量（`1 A = 1 C/s`），电阻由材料尺寸决定（`R = ρL/S`）。
- 电流必须走成闭合回路；GND 是约定的 0 V，不是地球。
- 约定电流方向与电子漂移方向相反；电磁信号沿导线传播，速度远高于电子的漂移速度。
- 功率 `P = UI`，欧姆定律 `I = U/R`。

**练习 1-1**　一根 1 m 长、截面积 0.5 mm² 的铜导线，电阻约 0.035 Ω。通过 3 A 电流时，线上压降和发热功率各是多少？假设回程线电阻忽略不计，若用它把 3.3 V 送给一个 100 mA 的传感器，传感器端电压变成多少？（参考答案见附录 C。）
