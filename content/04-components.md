<!--meta
part: II
part_cn: 二
part_title: 电子：从开关到计算
part_intro: 认识了电阻、电容和电源，接下来看数字世界怎么从这些元件里长出来：逻辑门、寄存器、总线协议，以及让芯片能感知、能驱动的接口。这一部分对准一个目标——看见一块开发板时，脑子里能浮出它的供电树、通信拓扑和执行链路。
num: 4
title: 元件图鉴
subtitle: 每个元件都是一种「行为」
lead: 电路设计不是背几百种零件，而是用十几种基本「行为」搭积木：限流、储能、单向、开关、隔离、定时。看懂一个元件，要能说出它在替系统挡什么、管什么、坏的时候会怎么坏。
goals: 认出原理图里最常见的十二种符号 | 说清 R / C / L / 二极管 / MOSFET 各自管什么、什么时候会坏 | 知道选元件要看哪四个参数：耐压、电流、功率、精度 | 会用万用表辨认 LED 极性，并知道读数的局限
seo_title: 常用电子元件图鉴与电路符号
description: 对照原理图符号，认识电阻、电容、电感、二极管和 MOSFET 的作用。用继电器驱动电路解释为什么需要开关管，线圈断电时电流又流向哪里。
-->

## 4.1 先认符号

原理图里没有「长得像不像」，只有符号。先记住这十二个符号。读第一行时，留意二极管尖端的短横线，这一端是阴极 K。再多两支向外的箭头，就是发光二极管。

<figure class="fig">
<svg viewBox="0 0 660 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="常见电子元件的电路符号">
  <g fill="#f6f3ec">
    <rect x="14" y="8" width="152" height="100" rx="5"/><rect x="174" y="8" width="152" height="100" rx="5"/>
    <rect x="334" y="8" width="152" height="100" rx="5"/><rect x="494" y="8" width="152" height="100" rx="5"/>
    <rect x="14" y="116" width="152" height="100" rx="5"/><rect x="174" y="116" width="152" height="100" rx="5"/>
    <rect x="334" y="116" width="152" height="100" rx="5"/><rect x="494" y="116" width="152" height="100" rx="5"/>
    <rect x="14" y="224" width="152" height="100" rx="5"/><rect x="174" y="224" width="152" height="100" rx="5"/>
    <rect x="334" y="224" width="152" height="100" rx="5"/><rect x="494" y="224" width="152" height="100" rx="5"/>
  </g>
  <g stroke="#151515" stroke-width="1.6" fill="none" stroke-linecap="round">
    <line x1="46" y1="52" x2="66" y2="52"/><rect x="66" y="43" width="46" height="18" fill="#fff"/><line x1="112" y1="52" x2="132" y2="52"/>
    <line x1="206" y1="52" x2="244" y2="52"/><line x1="244" y1="34" x2="244" y2="70"/><line x1="254" y1="34" x2="254" y2="70"/><line x1="254" y1="52" x2="286" y2="52"/>
    <line x1="366" y1="52" x2="396" y2="52"/><polygon points="396,36 396,68 426,52" fill="#0c5563" stroke="#0c5563"/><line x1="428" y1="34" x2="428" y2="70"/><line x1="428" y1="52" x2="456" y2="52"/>
    <line x1="526" y1="52" x2="556" y2="52"/><polygon points="556,36 556,68 586,52" fill="#0c5563" stroke="#0c5563"/><line x1="588" y1="34" x2="588" y2="70"/><line x1="588" y1="52" x2="616" y2="52"/><path d="M558 30l16 -14h-6m6 0v6 M575 30l16 -14h-6m6 0v6"/>
    <line x1="46" y1="160" x2="68" y2="160"/><path d="M68 160 A9 9 0 0 1 86 160 A9 9 0 0 1 104 160 A9 9 0 0 1 122 160 A9 9 0 0 1 140 160"/><line x1="140" y1="160" x2="162" y2="160"/>
    <line x1="206" y1="160" x2="228" y2="160"/><rect x="228" y="151" width="44" height="18" fill="#fff"/><line x1="228" y1="160" x2="272" y2="160"/><line x1="272" y1="160" x2="294" y2="160"/>
    <path d="M362 154H388 M388 134V174 M428 134V174 M428 154H454"/>
    <rect x="396" y="138" width="24" height="32" fill="#fff"/>
    <path d="M518 160H546L593 139 M593 160H621 M569 126V144 M556 126H582"/>
    <circle cx="546" cy="160" r="3" fill="#fff"/><circle cx="593" cy="160" r="3" fill="#fff"/>
  </g>
  <text x="86" y="100" text-anchor="middle" class="sml">电阻 R</text>
  <text x="246" y="100" text-anchor="middle" class="sml">电容 C</text>
  <text x="406" y="100" text-anchor="middle" class="sml">二极管</text>
  <text x="566" y="100" text-anchor="middle" class="sml">LED</text>
  <text x="86" y="208" text-anchor="middle" class="sml">电感 L</text>
  <text x="246" y="208" text-anchor="middle" class="sml">保险丝 F</text>
  <text x="406" y="208" text-anchor="middle" class="sml">晶振 Y</text>
  <text x="566" y="208" text-anchor="middle" class="sml">按键 SW</text>
  <text x="86" y="316" text-anchor="middle" class="sml">MOSFET（N 沟道）</text>
  <text x="246" y="316" text-anchor="middle" class="sml">电解电容（有极性）</text>
  <text x="406" y="316" text-anchor="middle" class="sml">电池（长正短负）</text>
  <text x="566" y="316" text-anchor="middle" class="sml">接地 GND</text>
  <g stroke="#151515" stroke-width="1.6" fill="none" stroke-linecap="round">
    <path d="M42 268H76 M76 249V287 M85 249V259 M85 263V273 M85 277V287 M85 254H111V237 M85 282H111V298 M85 268H111V282"/>
    <path d="M94 268l7 -4v8Z" fill="#151515"/>
    <path d="M204 268H245 M245 247V289 M260 247Q247 268 260 289 M254 268H295 M223 248H235 M229 242V254"/>
    <path d="M367 268H398 M398 242V294 M418 254V282 M418 268H450 M377 248H389 M383 242V254 M427 248H439"/>
    <path d="M570 240V268 M544 268H596 M553 278H587 M562 288H578"/>
  </g>
  <text x="120" y="248" class="tiny acc">D</text><text x="120" y="297" class="tiny acc">S</text><text x="49" y="259" class="tiny acc">G</text>
</svg>
<figcaption>常见符号速查。注意区分：无极性元件（电阻、电容、电感、保险丝）两头可对调；有极性元件（电解电容、二极管、LED、MOSFET、电池）必须按方向接。</figcaption>
</figure>

## 4.2 无源元件：R、C、L

**电阻**：把电能变成热，按比例限制电流、分配电压。除了 `R = ρL/S`，还要看三个规格：

- **额定功率**。常见直插电阻有 1/4 W 型号。算出 `P = U²/R` 后查具体料号的额定功率和高温降额曲线，不能单凭封装认定。
- **精度与温漂**：5% 够做上拉，1% 做采样和分压；精密场合看 ±25 ppm/℃ 之类的温漂。
- **特殊品种**：热敏（NTC/PTC）、光敏（LDR）、压敏（MOV，防浪涌）、0 Ω 跳线电阻。

**电容**：储电荷，电压不能突变。工程上分三族：

| 种类 | 容值范围 | 极性 | 特点与坑 |
|---|---|---|---|
| 陶瓷 MLCC | pF 到 100 µF | 无 | 高频去耦首选；**直流偏压会掉容值**，标 10 µF 可能只剩一半 |
| 电解电容 | 1 µF 到几千 µF | 有 | 大容量储能/滤波；反接会鼓包爆浆；寿命有限，怕高温 |
| 钽电容 | 1 µF 到几百 µF | 有 | 体积小，但过压会短路起火，必须降额 |

选耐压要覆盖电路最高工作电压与尖峰，按厂商要求降额。还要检查纹波电流与等效串联电阻（ESR）。

**电感**：电流不能突变，通直流阻交流。开关电源里它负责储能与平滑电流；电源线上串「磁珠」是它的高频损耗版，用来挡高频噪声。看两个参数：感值与**饱和电流**，超过后电感量骤降，峰值电流可能过大。

## 4.3 单向与击穿：二极管家族

普通硅二极管有一个 PN 结，正向导通有压降，反向通常只有微小漏电。正向压降随电流与温度变化。肖特基二极管用的是金属与半导体形成的势垒。

- **硅整流二极管**（如 1N4007）：正向约 0.7 V，耐压高，用于防反接、整流。
- **肖特基二极管**（如 1N5819、SS34）：小电流时正向压降可能低到 0.2–0.3 V，低压损耗小，适合电源入口防反接和续流。
- **发光二极管 LED**：正向 1.6–3 V（颜色不同），必须串限流电阻或恒流驱动；它既是灯，也是最便宜的「状态输出」。
- **齐纳二极管（稳压管）与 TVS**：故意设计成反向击穿，用来钳位电压、吸收浪涌；TVS 接在信号线/电源线和 GND 之间。

二极管常用于电源入口防反接，也常给单向驱动的直流继电器线圈提供**续流**回路。线圈一端接电源正极，另一端由开关管接地。二极管的阴极接电源正端，阳极接开关管侧。通电时二极管反偏，断开时线圈电流绕它续流。若接反，一开通就会形成低阻通路。能换向的 H 桥不能照搬这种接法（见第 8 章）。

## 4.4 晶体管：用电压控开关

MOSFET 的栅极 G 与沟道间有绝缘层。对下图的增强型 N 沟道器件，真正决定导通程度的是栅极**相对源极**的电压 `VGS = VG − VS`。稳定后栅极电流很小，开关时仍要给栅极电容充放电。栅极不能悬空。

<figure class="fig fig-pair-fig">
<div class="pair">
<div class="pair-pane abstract">
<span class="pair-tag">抽象电路图</span>
<svg viewBox="0 0 660 246" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="N 沟道 MOSFET 导通时的结构示意">
  <rect x="110" y="118" width="440" height="84" fill="#f6f3ec" stroke="#151515" stroke-width="1.2"/>
  <text x="330" y="182" text-anchor="middle" class="sml mut">P 型衬底</text>
  <rect x="150" y="100" width="84" height="44" fill="#e9f0ee" stroke="#0c5563" stroke-width="1.4"/>
  <text x="192" y="127" text-anchor="middle" class="sml acc lb">n+ 源</text>
  <rect x="426" y="100" width="84" height="44" fill="#e9f0ee" stroke="#0c5563" stroke-width="1.4"/>
  <text x="468" y="127" text-anchor="middle" class="sml acc lb">n+ 漏</text>
  <rect x="234" y="104" width="192" height="16" fill="#0c5563"/>
  <text x="330" y="116" text-anchor="middle" class="tiny wht">电子沟道（反型层）</text>
  <rect x="234" y="80" width="192" height="24" fill="#fff" stroke="#151515"/>
  <text x="330" y="96" text-anchor="middle" class="tiny mut">氧化层（绝缘）</text>
  <rect x="234" y="68" width="192" height="12" fill="#d8d2c4" stroke="#151515"/>
  <text x="330" y="56" text-anchor="middle" class="sml lb">栅极 G：3.3 V</text>
  <path d="M192 100V74 M468 100V80" stroke="#151515" stroke-width="1.5"/>
  <text x="192" y="66" text-anchor="middle" class="sml acc">0 V</text>
  <text x="468" y="72" text-anchor="middle" class="sml mut">D（漏极）</text>
  <text x="181" y="162" text-anchor="middle" class="sml mut">S（源极）</text>
  <text x="330" y="224" text-anchor="middle" class="sml">栅压为高 → 沟道形成，S–D 导通；栅压为 0 → 沟道消失，S–D 断开</text>
</svg>
</div>
<div class="pair-pane concrete">
<span class="pair-tag">形象对照图</span>
<svg viewBox="0 0 660 252" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="形象对照：MOSFET 像一只由旋钮开度控制的水龙头阀门"><text x="36" y="26" class="sml mut">水塔 = 漏极上方的电源（5 V）</text><rect x="39" y="48" width="104" height="43" rx="2" fill="#cfe6ea"/><line x1="39" y1="48" x2="143" y2="48" stroke="#9fc9d1" stroke-width="2"/><rect x="36" y="36" width="110" height="58" rx="3" fill="none" stroke="#6f6a5f" stroke-width="1.8"/><path d="M91 94 L91 148 L252 148" fill="none" stroke="#86b6c0" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M91 94 L91 148 L250 148" fill="none" stroke="#cfe6ea" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M91 94 L91 148 L250 148" fill="none" stroke="#0c5563" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="anim-flow"/><polygon points="0,0 -10.5,-7 -10.5,7" fill="#0c5563" transform="translate(178,148) rotate(0)"/><text x="104" y="138" class="sml lb">漏极 D（进水口）</text><polygon points="252,126 252,170 296,148" fill="#9fc9d1" stroke="#0c5563" stroke-width="1.8" stroke-linejoin="round"/><polygon points="340,126 340,170 296,148" fill="#9fc9d1" stroke="#0c5563" stroke-width="1.8" stroke-linejoin="round"/><line x1="296" y1="128" x2="296" y2="92" stroke="#151515" stroke-width="3.2"/><line x1="272" y1="90" x2="320" y2="90" stroke="#151515" stroke-width="6" stroke-linecap="round"/><circle cx="296" cy="90" r="6" fill="#fbfaf6" stroke="#151515" stroke-width="1.8"/><path d="M326 78 A 34 34 0 0 1 324 104" fill="none" stroke="#0c5563" stroke-width="1.8" marker-end="url(#p5a)"/><text x="334" y="30" class="sml mut">闸杆不碰水 → 栅极稳态电流很小</text><text x="334" y="60" class="sml lb">手轮 = 栅极 G</text><text x="334" y="76" class="sml mut">拧的力度 = V_GS</text><text x="334" y="92" class="tiny"></text><path d="M340 148 L474 148 L474 204" fill="none" stroke="#86b6c0" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M342 148 L474 148 L474 200" fill="none" stroke="#cfe6ea" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M342 148 L474 148 L474 200" fill="none" stroke="#0c5563" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="anim-flow"/><polygon points="0,0 -10.5,-7 -10.5,7" fill="#0c5563" transform="translate(400,148) rotate(0)"/><polygon points="0,0 -10.5,-7 -10.5,7" fill="#0c5563" transform="translate(474,180) rotate(90)"/><text x="356" y="136" class="sml lb">源极 S（出水口）</text><rect x="424" y="204" width="200" height="26" rx="2" fill="#cfe6ea"/><line x1="424" y1="204" x2="624" y2="204" stroke="#9fc9d1" stroke-width="2"/><text x="436" y="222" class="sml mut">低处水池 = GND（0 V）</text><text x="486" y="62" class="sml lb">① 拧不到阈值 Vth</text><text x="486" y="76" class="tiny mut">阀门近乎关闭，电流很小</text><text x="486" y="100" class="sml lb">② 拧过 Vth</text><text x="486" y="114" class="tiny mut">阀口开始打开，仍有阻力</text><text x="486" y="138" class="sml lb">③ 拧到底</text><text x="486" y="152" class="tiny mut">仍有阻力 → R_DS(on)</text><text x="36" y="244" class="sml mut">MOSFET 是一只「用电压拧的阀门」：旋钮只决定开度、静态电流很小；真正流淌的，是漏极到源极的水。</text><defs><marker id="p5a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#0c5563"/></marker></defs></svg>
</div>
</div>
<figcaption>开阀不等于开足。跨过阈值 VGS(th) 只表示开始有小电流流过，实际带负载要查导通电阻 RDS(on)。</figcaption>
</figure>

先看漏源耐压、最大栅源电压和允许电流，再查实际栅压下的导通电阻与散热条件。若手册只给了栅压 10 V 的导通电阻，不能据此判断 3.3 V 能否驱动。

:::tip 读一行真实的规格表
打开 [AO3400A 器件页](https://www.aosmd.com/products/mosfets/low-voltage-mosfets-12v-30v/ao3400a)，从 `RDS(ON) max` 那一列找 `VGS = 2.5 V` 的行。给出的最大值是 48 mΩ。假设在该测试温度下流过 1 A，按这个电阻估算，压降约 48 mV，导通损耗约 48 mW。电流翻倍，损耗会变为四倍。

规格表里的测试温度和散热条件同样重要。这个估算还没计入温升使电阻增大、开关损耗以及电机启动峰值。
:::

**BJT（三极管）** 是老一代的「电流控电流」器件，便宜、简单，做小信号放大或低边开关仍然常见。作为开关时它饱和导通有 0.2–0.3 V 压降，基极要串电阻限流。**晶闸管（SCR）** 则一旦触发就锁住，直到电流归零——用于交流可控整流，初学者暂时不用碰。

## 4.5 机电与杂项

- **继电器**：线圈 + 机械触点，实现「小电流控制大电流」和电气隔离，本书只讨论低压直流负载。直流线圈要有合适的关断保护。
- **连接器**：PH2.0、XH2.50、GH1.25、排针、USB-C。选型第一看间距和锁扣，第二看电流（杜邦线接触电阻不小，大电流别用）。
- **保险丝 / 自恢复保险丝 PTC**：串在电源入口，短路时熔断（或升温变高阻）。检查直流额定电压、分断能力、时间电流曲线和线束承载能力。PTC 变为高阻后仍会有电流。
- **蜂鸣器 / 扬声器**：有源蜂鸣器给电就响，无源蜂鸣器要喂方波；扬声器要音频驱动。
- **晶振**：给 MCU 提供精确时钟，无源晶振需要匹配负载电容并按手册摆放；ESP32 模组已经内置，自己画板时别忘了它。

## 4.6 元件速查表

Table: 元件速查：管什么、有没有方向、怎么坏

| 元件 | 管什么 | 有无方向 | 典型失效与注意 |
|---|---|---|---|
| 电阻 | 限流、分压、上下拉 | 无 | 过功率烧断；核对型号和散热 |
| 电容 | 储能、滤波、去耦 | MLCC 无；电解有 | 电解反接鼓包爆浆；MLCC 偏压掉容 |
| 电感 | 通直流、阻交流、储能 | 无 | 饱和后失效；大电流选饱和电流高的 |
| 二极管 | 单向导通 | 有 | 超反向耐压击穿；续流用错会扛不住 |
| LED | 发光（也是状态输出） | 有 | 不限流直接烧；压降随颜色变 |
| MOSFET | 电压控开关 | 有（源漏不可反） | 栅压不足半导通发热；静电击穿 |
| 继电器 | 隔离控制负载 | 带二极管的线圈有方向 | 不接续流二极管打坏驱动管 |
| 保险丝 | 过流熔断 | 无 | 选小了正常工作会断，选大了起不到保护 |

:::sw 硬件接口也有边界条件
拿到数据手册先找 Recommended Operating Conditions（推荐工作条件），确认能正常使用的范围。再查 Electrical Characteristics（电气特性）中各项参数的测试条件。Absolute Maximum Ratings（绝对最大额定值）描述器件能承受的极限，不能用来安排日常工作点。第 12 章会把读手册的方法拆开讲。
:::

:::pit 电容外壳上的条纹指哪一端
常见圆柱铝电解电容的负极条纹常有「−」号，贴片钽电容的条纹却常标正极。剪过的引脚也无法按长短判断。先核对具体型号的数据手册和板上正负标记。看不清就先别通电。
:::

:::lab 动手实验 · 从二极管档到第一盏红灯
准备一颗独立的普通红色 LED、220 Ω 电阻和数字万用表。元件先脱离电路，全程不接外部电源。

1. 黑笔插 COM，红笔插 VΩ，选择二极管档。红笔接阳极、黑笔接阴极，常能读到约 1.6–2.2 V，LED 可能微亮。
2. 交换方向，通常显示 `OL`。两次都显示 `OL` 时，先查表笔是否接触、仪表测试电压是否足够。二极管档显示的是测试电流下的正向压降。
3. 换电阻档，量电阻的两个方向，均应接近 220 Ω。若标称误差为 ±5%，理想仪表读数应在 209–231 Ω 之间。
4. 在纸上画出 `3V3 → 220 Ω → LED 阳极 → LED 阴极 → GND`。估算电流约 5.9 mA，第 9 章按这条路线搭到面包板上。
:::

## 本章小结

- 电阻限流、电容储能、电感抗突变、二极管单向、MOSFET 开关、继电器隔离、保险丝自断。
- 选元件四看：耐压、电流、功率、精度；电解电容有极性、要降额。
- 二极管的两个必用：电源入口防反接，感性负载旁的续流。
- 元件失效绝大多数是「超了」：超功率、超耐压、超反向、超温度、极性反。

**练习 4-1**　用 3.3 V GPIO 控制一个 5 V 继电器（线圈电流约 80 mA）。为什么不能直接用 GPIO 驱动？需要补哪两类关键元件？（参考答案见附录 C。）
