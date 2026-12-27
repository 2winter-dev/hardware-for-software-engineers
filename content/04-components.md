<!--meta
updated: 2026-12-27
change: 从一只 220 Ω 电阻读懂误差，用电位器找分压点，按引脚和测量记录辨认开关管、按钮与 LED。
part: II
part_cn: 二
part_title: 电子：从开关到计算
part_intro: 把灯接上开关，手一按就亮。接下来试试让程序接管这个开关。你要认出元件，确定引脚能接受多高的电压，再看芯片怎样存一个数、发一条消息、测一次距离。
num: 4
title: 元件图鉴
subtitle: 从色环电阻、四脚按键到开关管
lead: 拆开元件包，两个小圆柱都带色环，两只黑色零件都伸出三条腿，按键上居然有四个脚。先别通电。拿纸记下每个零件的标记，再用万用表看看哪几个脚在里面已经连通。
goals: 看懂图中十二种常用符号，把编号、参数和手上的零件对起来 | 读电阻色环，认电容单位，找出电位器的滑动端 | 分清开关管的控制脚和电流路径，画出断电后线圈里的电流往哪儿走 | 用万用表辨认按键触点和 LED 极性，解释读数的局限
seo_title: 常用电子元件图鉴与电路符号
description: 对照原理图符号，认识电阻、电容、电感、二极管和 MOSFET 的作用。用继电器驱动电路解释为什么需要开关管，线圈断电时电流又流向哪里。
-->

## 4.1 先认符号

把包装袋留在手边。袋上有料号，元件上可能只有几位缩写，电路图上又是另一套叫法。例如图上标着 `R3 220 Ω`，R3 是这块板上这一只电阻的编号，220 Ω 才是阻值。两只阻值相同的电阻可以分别叫 R3、R4。

先在第一行找出电阻和 LED。沿左边的导线穿过电阻，从哪头进都行。换到二极管，看清竖着的短线，那一端是阴极 K，另一端是阳极 A。LED 多了两支向外的小箭头，表示向外发光。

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
<figcaption>先看导线接到了哪一端，再对照图下的名字。普通电阻和无极性电容可以调头。二极管、常见铝电解电容和电池要确认方向。GND 是网络标记，通常找不到对应的独立元件。</figcaption>
</figure>

### 把符号和手里的零件配起来

<figure class="fig">
<svg viewBox="0 0 620 285" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="四环电阻红红棕金、三位数104瓷片电容、带负极条纹的铝电解电容、阴极有环的二极管、长脚为阳极的直插 LED 和三脚电位器">
<g fill="none" stroke="#737c86" stroke-width="3" stroke-linecap="round">
<path d="M15 57H185 M285 65L279 97 M320 65L326 97 M494 79V102 M530 79V96 M15 200H185 M287 210V248 M318 210V237 M479 214V241 M510 214V241 M541 214V241"/>
</g>
<g stroke="#644734" stroke-width="1.7"><rect x="43" y="39" width="114" height="36" rx="15" fill="#f5d79b"/><path d="M60 40V74 M76 39V75" stroke="#c42b26" stroke-width="8"/><path d="M92 39V75" stroke="#7e422b" stroke-width="8"/><path d="M138 39V75" stroke="#b98b23" stroke-width="8"/>
<circle cx="303" cy="49" r="34" fill="#efa364"/>
<rect x="478" y="17" width="64" height="67" rx="6" fill="#214356"/><rect x="519" y="17" width="16" height="67" fill="#dde9f0" stroke="none"/>
<rect x="43" y="182" width="114" height="36" rx="4" fill="#343a48"/><path d="M137 182V218" stroke="#d7e7ee" stroke-width="9"/>
<path d="M275 215V187A28 28 0 0 1 331 187V215Z" fill="#ef6e69"/><rect x="269" y="212" width="68" height="7" fill="#f7aaa0"/>
<rect x="465" y="162" width="90" height="60" rx="6" fill="#4288b4"/><circle cx="510" cy="192" r="22" fill="#eee9df"/><path d="M497 205L523 179" stroke-width="5"/>
</g>
<g text-anchor="middle"><text x="303" y="55" class="big lb">104</text><text x="499" y="46" class="wht">47 µF</text><text x="499" y="62" class="wht">16 V</text><text x="527" y="38">−</text><text x="527" y="57">−</text><text x="527" y="76">−</text>
<text x="32" y="188">A</text><text x="170" y="188">K</text><text x="269" y="244">A</text><text x="337" y="237">K</text>
<text x="100" y="122" class="lb">四环电阻 · 220 Ω</text><text x="303" y="122" class="lb">瓷片电容 · 100 nF</text><text x="510" y="122" class="lb">铝电解 · 右侧负极</text>
<text x="100" y="268" class="lb">二极管 · 色环标 K</text><text x="303" y="268" class="lb">直插 LED · 长脚常为 A</text><text x="510" y="268" class="lb">电位器 · 中间为滑动端的例子</text></g>
</svg>
<figcaption>六件常见的直插件，大小未按同一比例绘制。这里的颜色、引脚长短只能用来初步辨认。剪过脚、换了封装或型号时，翻到手册的外形与引脚图重新确认。</figcaption>
</figure>

看完图，挑出三件你最有把握认出的零件。每件都在纸上记两行，第一行写「外观能看出什么」，第二行写「还得查什么」。比如一颗圆柱上写着 `47 µF 16 V`，你可以先记下容量和额定电压，再去查哪一脚接负极。

有些轴向电感也有色环，外形很像电阻。三条腿的黑塑料封装里，可能是晶体管，也可能是稳压器或温度传感器。料号看不清时，先单独收好，换一只标记清楚的继续练习。

## 4.2 无源元件：R、C、L

### R，怎样从色环找到 220 Ω

找一只带四道色环、其中一道是金色的电阻。把金环放在右边，从左边读。假设你看到红、红、棕、金，可以分三步写在纸上。

1. **先拼数字。** 查下面的表，两道红环各代表 2。并排写成 22。
2. **再看倍率。** 第三环是棕色，查到 1，表示乘 `10¹`。所以它是 `22 × 10 = 220 Ω`。若第三环也是红色，就得乘 `10²`，结果变成 2200 Ω。
3. **最后算偏差。** 金环在末尾表示 ±5%。`220 × 0.05 = 11 Ω`，所以实际阻值可以在 209 到 231 Ω 之间。量到 217 Ω 很正常。要是读到 2.17 kΩ，先换算成 2170 Ω，再回去看看第三环。

| 颜色 | 黑 | 棕 | 红 | 橙 | 黄 | 绿 | 蓝 | 紫 | 灰 | 白 |
|---|---|---|---|---|---|---|---|---|---|---|
| 对应数字 n | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |

普通四环用两位有效数字再乘 `10ⁿ`，五环通常用三位有效数字再乘倍率。倍率环为金、银时分别乘 0.1、0.01。表贴件若采用三位数字标法，`221` 表示 `22 × 10¹ Ω`，`102` 是 1 kΩ。有些小封装完全没有数字，要查料盘和物料表。

:::tip 同一只 220 Ω 电阻，换个接法还够用吗
继续算第 1 章的例子。串在红灯旁，电阻上只有约 1.3 V，发热约 7.7 mW。假设换到一条 12 V 电源两端，整整 12 V 都落在它上面，`12² / 220 ≈ 0.655 W`，已经超过 1/4 W 的额定功率。这一步只计算，不通电试热。选料还要看允许工作电压、环境温度和降额曲线。
:::

### 把旋钮转到一半，电压也会减半吗

三脚电位器里藏着一条电阻轨道，转动旋钮，滑片就在轨道上移动。**断电，把它单独拿出来**，给三只脚临时起名 A、B、C。用电阻档两两测量，边转边记。下面是一个例子。

| 表笔接哪两脚 | 第一个位置 | 转动后 |
|---|---|---|
| A 和 C | 10 kΩ | 10 kΩ |
| A 和 B | 3 kΩ | 7 kΩ |
| B 和 C | 7 kΩ | 3 kΩ |

A 和 C 的读数不变，说明它们接轨道两端。剩下的 B 接滑片。任选一列，把后两项加起来，应当接近第一项。

接下来只在纸上接线。A 接 3.3 V，C 接 GND，B 接一只理想电压表的红笔，黑笔放在 C。B 到 C 是分压器的下臂。第一列会读到 `3.3 × 7 / 10 = 2.31 V`，第二列是 `3.3 × 3 / 10 = 0.99 V`。想读到一半的电压，就找 B 到 C 为 5 kΩ 的位置。这样即使旋钮上没有刻度，你也有办法找到那一点。

### 电阻过热时，电流会怎样

如果电阻已经超功率，电流表会立刻掉到零吗？在[升温实验](lab.html?demo=burn)里，按两次「+1 s」，记下 R1 的温度和电流。让它继续运行，观察电流归零的时刻。重置后把额定功率改成 1 W，再比较两条温度曲线。想知道程序怎么估算发热，可以看[热阻和热时间常数](lab.html#lab-6)。

### C，先读单位，再认方向

两片导体被绝缘材料隔开，电容两端电压变化时，两边积累的异号电荷量也跟着变。读容值时，先把单位写在数字旁边。`1 µF = 1000 nF = 1 000 000 pF`。

图里的 `104` 和前面讲的三位数电阻很像。按常见瓷片电容编码，前两位写 10，第三位表示后面再添四个零，单位是 pF。于是 `100 000 pF = 100 nF = 0.1 µF`。第 3 章举例的 100 nF 去耦电容，清单上也可能写成 0.1 µF。同样的 `104` 如果印在采用三位数标法的电阻上，单位就换成了 Ω，读作 100 kΩ。

| 种类 | 桌上常见的任务 | 查规格时再往下看一行 |
|---|---|---|
| 多层陶瓷电容 MLCC | 靠近芯片供电脚，减小快速波动 | 部分陶瓷介质的有效容值会随直流偏压升高而下降，查偏压曲线 |
| 有极性铝电解电容 | 储能、滤波 | 确认极性、耐压、允许纹波电流、温度和寿命 |
| 钽电容 | 在紧凑空间内提供较大容值 | 核对正极、浪涌和厂商要求的降额，错误使用可能短路发热 |

外壳上 `47 µF 16 V` 的 16 V 表示额定电压，不能把它理解成「接上后能输出 16 V」。给 5 V 电路选电容，除了最高电压与尖峰，还要看实际工作时的容量和等效串联电阻 ESR。换掉稳压器输出电容前，先核对稳压器要求的范围。参见 [村田关于直流偏压的实测说明](https://www.murata.com/en-global/support/faqs/capacitor/ceramiccapacitor/char/0005)。

### L，为什么断开线圈时反而会冒出高电压

电流流过线圈，周围建立磁场。电感量 L 用亨利（H）表示。电流变化越急，线圈两端所需的电压越高。按电流流入端为正，理想线圈两端 `U = L × ΔI / Δt`，这里取电流匀速变化的一小段。把 10 mH 线圈里的电流从 80 mA 降到零，假设只给 10 µs，所需电压的大小就是 `0.01 × 0.08 / 0.00001 = 80 V`，极性和原先供电时相反。这是估算，不要拔线去试。

实际选电感还要看直流电阻、温升电流和饱和电流。前两项关系到绕线发热，后一项告诉你在多大电流附近电感量开始明显下降。拿通断档量到线圈导通很正常，不能据此认定它坏了，也测不出电感量。

## 4.3 单向与击穿：二极管家族

先看二极管的两只脚。把阳极 A 的电位抬到比阴极 K 高，叫**正向偏置**，简称正偏。调换两端高低，叫**反向偏置**，简称反偏。平常说「二极管只让电流往一个方向走」，说的是它正向容易导通，反向在额定范围内通常只有很小的漏电流。

拿一只外壳带环的普通轴向整流二极管。查手册确认色环标的是 K 后，把它与图里的短竖线对应起来。正向导通时，约定电流从 A 流向 K。两脚之间仍然有压降，大小随电流和温度变化。反向电压过高时，反向电流也可能迅速增大，这叫**击穿**。

普通硅二极管内部有一个 PN 结，也就是两类半导体材料交界的地方。肖特基二极管则利用金属与半导体的接触来实现单向导电。选哪一种，得先看想让它做什么。

| 想做什么 | 可先看的器件 | 还缺哪些数字 |
|---|---|---|
| 让电流主要朝一个方向流 | 硅整流二极管，例如 1N4007 | 反向耐压、正向电流、浪涌和工作频率 |
| 减小低压电源串联损失 | 肖特基二极管，例如 1N5819 | 实际电流下的正向压降，以及高温反向漏电流 |
| 显示状态 | 普通红色 LED | 工作电流、对应的正向压降和亮度。串电阻限流或使用恒流驱动 |
| 限制电压 | 稳压管或瞬态抑制二极管 TVS | 前者要算限流与耗散，后者要看工作电压、钳位电压和脉冲能量 |

例如在 3.3 V 供电线上串了一个压降为 0.4 V 的二极管，负载端只剩 2.9 V。能防反接还不够，先查负载在 2.9 V 下能否正常工作。

二极管常用于电源入口防反接，也常给单向驱动的直流继电器线圈提供**续流**回路。线圈一端接电源正极，另一端由开关管接地。二极管的阴极接电源正端，阳极接开关管侧。通电时二极管反偏，断开时线圈电流绕它续流。若接反，一开通就会形成低阻通路。能换向的 H 桥不能照搬这种接法（见第 8 章）。

## 4.4 晶体管：用电压控开关

让程序控制一盏小灯，可以在灯和 GND 之间放一只电子开关。下面这只开关叫增强型 N 沟道 MOSFET。先认三个字母，别急着背内部结构。

- **D 是漏极，S 是源极。** 在这个接法里，D 接灯，S 接公共负端。开关导通时，沿着 `电源正端 → 灯 → D → S → 电源负端` 就能走完外面的路。
- **G 是栅极。** 控制信号接这里。栅极与导电通道之间隔着一层绝缘材料。控制电压改变了 D 和 S 之间的导电能力。稳定后栅极电流很小，切换时仍要给栅极电容充放电。栅极不能悬空。

看图时，想象把万用表红笔放在 G，黑笔放在 S。这样读到的才是决定导通程度的**栅源电压**，`VGS = VG − VS`。

<figure class="fig fig-pair-fig" id="scene-mosfet">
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
  <text x="330" y="224" text-anchor="middle" class="sml">正向工作时，足够的栅源电压可使沟道导通</text>
</svg>
</div>
<div class="pair-pane concrete">
<span class="pair-tag">形象对照图</span>
<svg viewBox="0 0 660 252" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="形象对照：MOSFET 像一只由旋钮开度控制的水龙头阀门"><text x="36" y="26" class="sml mut">水塔 = 漏极上方的电源（5 V）</text><rect x="39" y="48" width="104" height="43" rx="2" fill="#cfe6ea"/><line x1="39" y1="48" x2="143" y2="48" stroke="#9fc9d1" stroke-width="2"/><rect x="36" y="36" width="110" height="58" rx="3" fill="none" stroke="#6f6a5f" stroke-width="1.8"/><path d="M91 94 L91 148 L252 148" fill="none" stroke="#86b6c0" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M91 94 L91 148 L250 148" fill="none" stroke="#cfe6ea" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M91 94 L91 148 L250 148" fill="none" stroke="#0c5563" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="anim-flow"/><polygon points="0,0 -10.5,-7 -10.5,7" fill="#0c5563" transform="translate(178,148) rotate(0)"/><text x="104" y="138" class="sml lb">漏极 D（进水口）</text><polygon points="252,126 252,170 296,148" fill="#9fc9d1" stroke="#0c5563" stroke-width="1.8" stroke-linejoin="round"/><polygon points="340,126 340,170 296,148" fill="#9fc9d1" stroke="#0c5563" stroke-width="1.8" stroke-linejoin="round"/><line x1="296" y1="128" x2="296" y2="92" stroke="#151515" stroke-width="3.2"/><line x1="272" y1="90" x2="320" y2="90" stroke="#151515" stroke-width="6" stroke-linecap="round"/><circle cx="296" cy="90" r="6" fill="#fbfaf6" stroke="#151515" stroke-width="1.8"/><path d="M326 78 A 34 34 0 0 1 324 104" fill="none" stroke="#0c5563" stroke-width="1.8" marker-end="url(#p5a)"/><text x="334" y="30" class="sml mut">闸杆不碰水 → 栅极稳态电流很小</text><text x="334" y="60" class="sml lb">手轮 = 栅极 G</text><text x="334" y="76" class="sml mut">拧的力度 = V_GS</text><text x="334" y="92" class="tiny"></text><path d="M340 148 L474 148 L474 204" fill="none" stroke="#86b6c0" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M342 148 L474 148 L474 200" fill="none" stroke="#cfe6ea" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M342 148 L474 148 L474 200" fill="none" stroke="#0c5563" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="anim-flow"/><polygon points="0,0 -10.5,-7 -10.5,7" fill="#0c5563" transform="translate(400,148) rotate(0)"/><polygon points="0,0 -10.5,-7 -10.5,7" fill="#0c5563" transform="translate(474,180) rotate(90)"/><text x="356" y="136" class="sml lb">源极 S（出水口）</text><rect x="424" y="204" width="200" height="26" rx="2" fill="#cfe6ea"/><line x1="424" y1="204" x2="624" y2="204" stroke="#9fc9d1" stroke-width="2"/><text x="436" y="222" class="sml mut">低处水池 = GND（0 V）</text><text x="486" y="62" class="sml lb">① 拧不到阈值 Vth</text><text x="486" y="76" class="tiny mut">阀门近乎关闭，电流很小</text><text x="486" y="100" class="sml lb">② 拧过 Vth</text><text x="486" y="114" class="tiny mut">阀口开始打开，仍有阻力</text><text x="486" y="138" class="sml lb">③ 拧到底</text><text x="486" y="152" class="tiny mut">仍有阻力 → R_DS(on)</text><text x="36" y="244" class="sml mut">MOSFET 是一只「用电压拧的阀门」：旋钮只决定开度、静态电流很小；真正流淌的，是漏极到源极的水。</text><defs><marker id="p5a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#0c5563"/></marker></defs></svg>
</div>
<!--scene:mosfet-->
</div>
<figcaption>开阀不等于开足。跨过阈值 VGS(th) 只表示开始有小电流流过，实际带负载要查导通电阻 RDS(on)。</figcaption>
</figure>

如果 G 对地是 3.3 V，S 对地是 0 V，栅源电压就是 3.3 V。只在纸上改一个条件，让 S 升到 1.0 V。即使程序输出没变，栅源电压也只剩 `3.3 − 1.0 = 2.3 V`。所以只知道「程序已经输出高电平」，还不能判断开关有没有充分导通。

查手册时，先看漏源耐压、最大栅源电压和允许电流，再找实际栅压下的导通电阻和散热条件。若手册只给了栅压 10 V 时的导通电阻，就还不能确定 3.3 V 是否够用。

:::tip 读一行真实的规格表
打开 [AO3400A 器件页](https://www.aosmd.com/products/mosfets/low-voltage-mosfets-12v-30v/ao3400a)，从 `RDS(ON) max` 那一列找 `VGS = 2.5 V` 的行。给出的最大值是 48 mΩ。假设在该测试温度下流过 1 A，按这个电阻估算，压降约 48 mV，导通损耗约 48 mW。电流翻倍，损耗会变为四倍。

规格表里的测试温度和散热条件同样重要。这个估算还没计入温升使电阻增大、开关损耗以及电机启动峰值。
:::

另一种常见的三脚开关是双极型晶体管（BJT）。以 NPN 管为例，管脚叫基极 B、集电极 C、发射极 E。用它做低边开关时，发射极接公共负端，负载接在正电源和集电极之间。基极需要持续的驱动电流，要串电阻并核对 GPIO 的带载能力。就算两种管子长得一样，也不能照着 MOSFET 的引脚直接替换。

## 4.5 机电与杂项

### 按下才通，还是松手仍然通

买开关时先描述你要的动作。门铃通常按住才响，松手断开，用**瞬时、自复位**按钮。台灯要按一下亮、再按一下灭，可以用**自锁**按钮，也可以让软件记录状态，配一只瞬时按钮。拨动、滑动、按压说的是手怎么操作，还要另查内部触点如何切换。

| 手册标记 | 没有按压时 | 动作后 | 用在哪儿 |
|---|---|---|---|
| NO，常开 | 断开 | 接通 | 让程序检测按下 |
| NC，常闭 | 接通 | 断开 | 检测某个机构碰到限位 |
| SPST，单刀单掷 | 一组触点 | 决定一路的通断 | 低压指示灯开关 |
| SPDT，单刀双掷 | 公共端 COM 接其中一端 | 切换到另一端 | 在两条线路之间选择 |
| DPDT，双刀双掷 | 两组转换触点 | 两组一起动作 | 同时切换两路独立信号 |

「常」指没有外力作用时的位置。刀表示可以分别接几组电路，掷表示每组能选择几条去路。这几种描述可以组合使用，例如一只按钮可以同时是瞬时、常开、单刀单掷。

<figure class="fig">
<svg viewBox="0 0 620 230" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="四脚常开按键俯视示例。A 与 B 一直导通，C 与 D 一直导通，按下连接两组。旁边画出单刀双掷开关在释放状态下公共端连接常闭端">
<g fill="#edf2f3" stroke="#a6bfc3"><rect x="35" y="42" width="130" height="122" rx="8"/><rect x="235" y="42" width="130" height="122" rx="8"/></g>
<g fill="none" stroke="#0c5563" stroke-width="4" stroke-linecap="round">
<path d="M63 60V146 M137 60V146 M63 103L118 77 M263 60V146 M337 60V146 M263 103H337 M441 104L548 69 M548 69H577 M548 139H577"/>
</g>
<g fill="#fff" stroke="#0c5563" stroke-width="3">
<circle cx="63" cy="60" r="6"/><circle cx="63" cy="146" r="6"/><circle cx="137" cy="60" r="6"/><circle cx="137" cy="146" r="6"/>
<circle cx="263" cy="60" r="6"/><circle cx="263" cy="146" r="6"/><circle cx="337" cy="60" r="6"/><circle cx="337" cy="146" r="6"/>
<circle cx="441" cy="104" r="5"/><circle cx="548" cy="69" r="5"/><circle cx="548" cy="139" r="5"/>
</g>
<g text-anchor="middle"><text x="100" y="24" class="big lb">松开</text><text x="300" y="24" class="big lb">按住</text><text x="510" y="24" class="big lb">单刀双掷</text>
<text x="21" y="64">A</text><text x="21" y="150">B</text><text x="179" y="64">C</text><text x="179" y="150">D</text>
<text x="221" y="64">A</text><text x="221" y="150">B</text><text x="379" y="64">C</text><text x="379" y="150">D</text>
<text x="439" y="128">COM</text><text x="593" y="73">NC</text><text x="593" y="143">NO</text>
<text x="100" y="196" class="lb">两组分开</text><text x="300" y="196" class="lb">两组相通</text><text x="510" y="196" class="lb">图示为未动作状态</text></g>
</svg>
<figcaption>左边两幅是同一只常开按键的两种状态。字母是为了记录测量结果临时起的名字。不同型号、旋转后的方向以及手册的底视图都可能与你手上的零件不同。</figcaption>
</figure>

:::lab 不接电源，找出四脚按键该用的两个脚
把按钮单独放在桌面，画出四个脚的位置。黑笔插 COM，红笔插 VΩ，选通断档。先让两支表笔碰一下，确认会响，再分开。全程不接开发板、电池或其他电源。可对照 [Fluke 通断测量说明](https://www.fluke.com/en-us/learn/blog/digital-multimeters/how-to-test-for-continuity)。

1. 固定黑笔在 A，红笔分别碰 B、C、D，记下没按时哪一对已经响了。上图是 A 与 B。
2. 让两支表笔分别接触两组，例如 A 与 C。松开应断，按住应通。没有蜂鸣功能的表可在电阻档观察 `OL` 和接近零欧之间的切换。
3. 若两脚始终相通，先换一组脚试试。若选了 A、B 来接线，程序会一直以为按钮按着。若所有组合都不符，检查型号、视图和表笔接触。
4. 在纸上把选好的两个脚标出来，再去第 5 章看怎样让引脚在松开时也有确定的电压。
:::

| 选中的两脚 | 松开 | 按住 | 怎么判断 |
|---|---|---|---|
| 图中的 A、B | 响 | 响 | 它们本来就相通，换一脚再量 |
| 图中的 A、C | 不响 | 响 | 正好能区分两个状态，记下这对脚 |
| 所有组合 | 不响 | 不响 | 先碰一下表笔确认仪表能响，再查接触和按键型号 |

**看一只真实按键的限制。** [欧姆龙 B3F 系列规格表](https://omronfs.omron.com/en_US/ecb/products/pdf/en-b3f.pdf)里，普通 B3F 的阻性负载额定范围为 3–24 V 直流、1–50 mA，B3F-G 的下限可到 100 µA。若接 3.3 V、10 kΩ 上拉电阻，闭合电流约 0.33 mA。它低于普通款给出的范围，不能只因小于 50 mA 就认为长期可靠。还要看触点回跳时间，表里给出的上限是 5 ms。通断档听到一声响，程序可能在这段时间里读到好几次变化。

### 继电器的线圈和触点要分开看

把继电器想成一只由电磁铁按下的开关。标着 5 V 线圈，说明要按线圈规格驱动。触点能接多大的直流电压和电流，另有一栏。触点侧可以单独接一条低压小灯回路。只给线圈供电，听见「咔嗒」也不能证明灯那边接好了。

回到第 4.3 节的续流二极管。纸上标出三个点，`+5 V`、线圈下端 X、公共负端。让线圈接在 +5 V 和 X 之间，N 沟道 MOSFET 的漏极接 X、源极接公共负端。驱动信号要相对源极有确定的电压，复位时还要有确定的关断状态。

1. 开关管导通，电流走 `+5 V → 线圈 → X → 开关管 → 公共负端`。二极管阴极在 +5 V，阳极在 X，此时反偏。
2. 开关管关断，线圈电流还想沿原方向流。X 的电位上升，二极管正向导通，电流走 `X → 二极管 → 线圈上端 → 线圈 → X`，逐渐减小。
3. 若把二极管反过来，开关管导通时就会绕过线圈形成低阻通路。只在纸上指出错误，别通电验证。

### 还会在零件盒里见到什么

- **连接器**把两段线或两块板接起来。看到 PH2.0、XH2.50、GH1.25 等型号，先核对针脚间距、锁扣和每一脚的用途，再查允许的电流。别用普通杜邦线走大电流。
- **保险丝**串在供电路径上，过流达到一定时间就会熔断。自恢复保险丝 PTC 受热后电阻增大，仍有电流通过。选型时要看额定电压、故障电流、动作时间和线束的承载能力。
- **蜂鸣器和扬声器**都能出声，驱动方式却不同。常见有源蜂鸣器接上符合规格的直流电源就会响。无源蜂鸣器要有周期变化的信号，例如方波。扬声器还要配合适的音频驱动电路。
- **晶振**给芯片提供计时基准。买的是无源晶体时，要按芯片手册匹配负载电容和安排位置。用现成开发板，先看原理图上哪些时钟电路已经配好了。

## 4.6 元件速查表

Table: 元件速查：管什么、有没有方向、怎么坏

| 元件 | 管什么 | 有无方向 | 典型失效与注意 |
|---|---|---|---|
| 电阻 | 限流、分压、上下拉 | 无 | 过功率烧断；核对型号和散热 |
| 电容 | 储能、滤波、去耦 | MLCC 无；电解有 | 电解反接可能损坏或破裂。部分 MLCC 加偏压后容值减小 |
| 电感 | 储存磁场能量，阻碍电流变化 | 无 | 饱和后电感量下降，需同时检查温升 |
| 二极管 | 单向导通 | 有 | 超反向耐压击穿；续流用错会扛不住 |
| LED | 发光（也是状态输出） | 有 | 需要限流，压降随型号、电流和温度变化 |
| MOSFET | 电压控开关 | 有（源漏不可反） | 栅压不足半导通发热；静电击穿 |
| 继电器 | 隔离控制负载 | 带二极管的线圈有方向 | 不接续流二极管打坏驱动管 |
| 保险丝 | 过流熔断 | 无 | 选小了正常工作会断，选大了起不到保护 |

:::sw 硬件接口也有边界条件
拿到数据手册先找 Recommended Operating Conditions（推荐工作条件），确认能正常使用的范围。再查 Electrical Characteristics（电气特性）中各项参数的测试条件。Absolute Maximum Ratings（绝对最大额定值）描述器件能承受的极限，不能用来安排日常工作点。第 12 章会把读手册的方法拆开讲。
:::

:::pit 电容外壳上的条纹指哪一端
常见圆柱铝电解电容的负极条纹常有「−」号，贴片钽电容的条纹却常标正极。剪过的引脚也无法按长短判断。先核对具体型号的数据手册和板上正负标记。看不清就先别通电。
:::

:::lab 动手实验 · 核对红灯和限流电阻
准备一颗独立的普通红色 LED、220 Ω 电阻和数字万用表。先查仪表说明书的测试电压和极性，参照 [Fluke 二极管测试方法](https://www.fluke.com/en-us/learn/blog/digital-multimeters/how-to-test-diodes)。元件先脱离电路，全程不接外部电源。

1. 黑笔插 COM，红笔插 VΩ，选择二极管档。红笔接阳极、黑笔接阴极，常能读到约 1.6–2.2 V，LED 可能微亮。
2. 交换方向，通常显示 `OL`。两次都显示 `OL` 时，先查表笔是否接触、仪表测试电压是否足够。二极管档显示的是测试电流下的正向压降。
3. 换电阻档，量电阻的两个方向，均应接近 220 Ω。若标称误差为 ±5%，理想仪表读数应在 209–231 Ω 之间。
4. 在纸上画出 `3V3 → 220 Ω → LED 阳极 → LED 阴极 → GND`。若工作时灯上约有 2.0 V，电流约为 `(3.3 − 2.0) / 220 ≈ 5.9 mA`。第 9 章会把这条路线搭到面包板上。

如果表上刚才显示 1.78 V，为什么这里还用 2.0 V 估算？二极管档有自己的测试电流，和灯在电路里工作时的电流可能不同。等搭好电路，量出电阻两端实际的电压，再除以刚才量到的阻值，就能重新估算电流。
:::

## 本章小结

- 看出封装和符号后，还要确认料号、引脚、方向和额定条件。拆下来的四脚按钮，先在断电状态下找出两组触点。
- 选电阻要算发热，选电容要看偏压和耐压，选电感要同时检查饱和与温升。查开关管时，把实际能给出的栅源电压写在手册旁边。
- 画线圈驱动图时，用两种颜色分别描出导通、关断两条电流路径。若第二条画不出来，先别上电。

**练习 4-1**　用 3.3 V GPIO 控制一个 5 V 继电器（线圈电流约 80 mA）。为什么不能直接用 GPIO 驱动？需要补哪两类关键元件？（参考答案见附录 C。）
