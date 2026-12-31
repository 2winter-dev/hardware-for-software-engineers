<!--meta
updated: 2026-12-31
change: 增加一组断电排查练习，分清跳线、插孔和排针哪里接触不良。
part: III
part_cn: 三
part_title: 第一次动手
part_intro: 一盏灯没亮，电压到底丢在哪儿了？先在桌上搭一个不用写代码的小电路，拿万用表找到答案。接下来把同一盏灯交给 ESP32 控制。等它按你的节拍闪起来，再试着读懂一块陌生模块的说明书，查清每根线该往哪儿接。
num: 9
title: 工作台
subtitle: 认清工具，搭出能测量的第一条回路
lead: 第一次拿起万用表，光是红表笔往哪儿插，就够让人犹豫一会儿。先把电源放在一旁，拿根跳线试试这块表。等你摸清了它什么时候会响、屏幕上的数字怎么读，我们再搭一个小电路，点亮一颗红灯，算算流过它的电流有多大。
goals: 列出点亮第一颗灯所需的零件 | 知道万用表红笔该插哪个孔，能用电压档推算电流 | 用一个电阻验证 CV 与 CC 的切换 | 看懂面包板的节点，按孔位搭出可复测的 LED 回路
seo_title: 面包板接线与万用表使用入门
description: 旋转三维面包板，查看内部金属夹，判断相邻两孔是否相通。跟着接线图搭出 LED 回路，用万用表核对三个点的电压，推算流过电阻的电流。
-->

## 9.1 第一张采购单

先把实验分成两次。第一次不接电，只练习用表、认孔、插线。第二次再给灯供电，看看流过它的电流是不是接近 6 mA。动手前把小零件倒进浅盘，给板子留一块干燥、平整、绝缘的地方。

工具还没到？先打开[空白面包板](lab.html?demo=empty)，选「通断 / Ω」。字母找行，数字找列。先点 `a4` 和 `e4`，看读数旁边有没有「通」字。再点 `e4` 和 `f4`，这次应该能看到 `OL`。两孔挨得更近，怎么反而不通了？先把猜想写下来，到 [9.4 节](ch9.html#ch9-4)可以掀开板子看一眼。

Table: 按问题配工具

| 眼前的问题 | 需要什么 | 如何验收 |
|---|---|---|
| 怎么点亮第一颗灯、量出电流？ | 数字万用表、面包板、跳线、直插红 LED、220 Ω 与 1 kΩ 电阻各一只（1/4 W）、能预设毫安级限流的直流稳压电源 | 能设置 3.30 V、10 mA，表笔能稳稳夹到测试点 |
| 怎么让代码控制它？ | 已焊排针的 ESP32-DevKitC V4（ESP32-WROOM-32 系列）、Micro-USB 数据线、母对公跳线 | 电脑出现新串口，第 11 章用原来的灯 |
| 为什么设备不应答？ | 支持 3.3 V 逻辑的分析仪，必要时借示波器 | 先能解出字节，再看边沿和供电 |
| 怎么把原型装进机壳？ | 匹配的连接器、压接工具、热缩管，按需添焊台和排烟设备 | 接头有固定，轻拉不掉，裸线绝缘 |

:::warn 只在低压直流工作台练习
以下操作限于已知、隔离的低压直流输出。不要测墙插、拆适配器、接裸锂电池或把实验线接上市电。手头没有可预设小电流的电源，就先做 9.4 的断电测通断，再走第 11 章 USB 供电的外接灯路线。
:::

**拿到一包零件，怎么认？** 面包板是白色多孔塑料板，买带 a 到 j 字母、中间有长槽、两侧有红蓝电源轨的免焊款。两根脚、彩色环带的小圆柱是电阻。常见四色环的 220 Ω 是红、红、棕、金，1 kΩ 是棕、黑、红、金。五色环另有读法，放到表上量一次更踏实。红 LED 选有明确型号、带两根长引脚的直插款，不用已经焊在小板上的指示灯模块。

<figure class="fig">
<svg viewBox="0 0 580 174" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="直插电阻有彩色环，LED 有长短两脚，公头是针，母头是孔">
  <g fill="none" stroke="#5d6668" stroke-width="2"><path d="M16 63H160M211 62V116M241 62V100"/><path d="M344 47H389M344 95H389" stroke="#9d2921" stroke-width="4"/></g>
  <rect x="48" y="47" width="80" height="32" rx="12" fill="#e8cb9f" stroke="#977655"/>
  <path d="M60 48V78M73 47V79" stroke="#b53226" stroke-width="7"/><path d="M86 47V79" stroke="#6c4130" stroke-width="7"/><path d="M114 48V78" stroke="#b68627" stroke-width="6"/>
  <path d="M196 67V43a30 30 0 0 1 60 0V67Z" fill="#ef9288" stroke="#aa302d" stroke-width="2"/>
  <rect x="191" y="64" width="70" height="9" rx="3" fill="#aa302d"/>
  <g fill="#2d3d47"><rect x="388" y="34" width="55" height="26" rx="3"/><rect x="388" y="82" width="55" height="26" rx="3"/></g>
  <path d="M443 47H471" stroke="#a49061" stroke-width="5"/><path d="M438 91H443V99H438" stroke="#bbb" fill="none" stroke-width="2"/>
  <g class="lb" text-anchor="middle"><text x="89" y="113">红 红 棕　金</text><text x="89" y="145">220 Ω · ±5%</text><text x="226" y="145">红 LED · 核对极性</text><text x="518" y="51">公头 · 针</text><text x="518" y="99">母头 · 孔</text><text x="438" y="145">跳线 · 看两端</text></g>
</svg>
<figcaption>对照实物找一找。先把颜色看不清的两只电阻放在一边，下一节靠读数把它们分开。插接时看接头的金属端，线皮颜色由你自己约定。</figcaption>
</figure>

**选线看两头。** 裸露金属针叫公头，带插孔的叫母头。面包板两孔之间用公对公，开发板排针到面包板用母对公，两块都焊有公排针的小板之间用母对母。这次备八根公对公线、与电源端子匹配的绝缘引线和绝缘抓钩表笔。先在桌上分开摆好两根电源线，约定红色接正、黑色接负。给线头贴标签，别只凭颜色判断极性。

**先借哪件工具？** 数字万用表优先。对照实物找直流电压、Ω、通断蜂鸣和二极管四种功能。自动量程可以少选一道，手动量程也能做完本章。查说明书看能否量到数百欧、能否读到 0.01 V 的变化，表笔护套有无破损。若还要直接测电流，先核对电流插孔的保险丝规格和额定值。桌面电源还要有独立输出开关，能在关输出时预设电压和毫安级电流上限。先借来用一次，确定自己需要哪些操作再买。

## 9.2 万用表：先看插孔，再看旋钮

先看看表笔的绝缘层有没有破损。关掉万用表，两支笔尖都离开电路。黑线插进 **COM**（公共端），红线插进标有 **V、Ω** 的孔，用来测电压和电阻。两根插头都要插到底。插孔的位置因型号而异，认准字样就好。握表笔时，手指留在护指挡圈后面，只握绝缘部分。

<figure class="fig">
<svg viewBox="0 0 580 275" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="万用表直流电压档示意。黑笔在 COM，红笔在 VΩ，电流插孔空置，屏幕显示直流 3.30 V">
  <rect x="28" y="8" width="233" height="224" rx="16" fill="#ede8d7" stroke="#776a55" stroke-width="2"/>
  <rect x="46" y="23" width="197" height="44" rx="4" fill="#d8e5da" stroke="#42624e"/>
  <text x="58" y="51" class="lb">DC</text><text x="228" y="54" text-anchor="end" style="font:700 26px monospace">3.30 V</text>
  <circle cx="145" cy="127" r="36" fill="#fcfbf4" stroke="#736b60" stroke-width="2"/>
  <path d="M145 127L174 106" stroke="#0c5563" stroke-width="9" stroke-linecap="round"/>
  <g text-anchor="middle" class="lb"><text x="86" y="97">OFF</text><text x="75" y="130">Ω</text><text x="145" y="85">V~</text><text x="202" y="99" class="acc big">V⎓</text><text x="207" y="135">A</text><text x="68" y="183">A</text><text x="143" y="183">COM</text><text x="216" y="183">VΩ</text></g>
  <circle cx="68" cy="204" r="11" fill="#b44037"/><circle cx="68" cy="204" r="7" fill="#fcfbf4"/>
  <circle cx="143" cy="204" r="11" fill="#232323"/><circle cx="216" cy="204" r="11" fill="#ae2922"/>
  <g fill="none" stroke-width="5"><path d="M143 204V245Q143 257 160 257H270" stroke="#232323"/><path d="M216 204V232Q216 239 232 239H270" stroke="#ae2922"/></g>
  <g stroke="#0c5563" stroke-width="1.4" fill="none"><path d="M250 44H308M180 113H308M241 203H308"/></g>
  <g class="big lb"><text x="325" y="40">① 读数和单位</text><text x="325" y="107">② 旋钮指向直流电压</text><text x="325" y="195">③ 按标记找插孔</text></g>
  <text x="325" y="62">核对 DC 和 V，留意小数点。</text><text x="325" y="130">若电压档共用，按键切到 DC。</text><text x="325" y="219">黑笔 COM，红笔 VΩ。</text><text x="325" y="242" class="wrn lb">A 或 mA 孔先留空。</text>
</svg>
<figcaption>这是简化面板。接线时从下往上看，先找插孔，再选档，最后核对屏幕上的单位。图上的 3.30 V 是演示读数。</figcaption>
</figure>

:::lab 先量桌上的三件小东西
1. **先试表笔，再试跳线。** 找到像声波一样的通断档图标。几个图标挤在同一档时，按手册用 SELECT 切到蜂鸣符号。把两支笔尖碰在一起，表应该响，分开就停。碰在一起也没响，先检查插孔、档位和表笔。确认表能响了，再用两支笔各碰跳线一端，轻轻晃动接头。如果这时才出现时响时停的情况，换一根线试试，把可疑的线单独放好。
2. **拿电阻。** 让表笔离开跳线，切到 Ω。手动量程选 2 kΩ 或能覆盖 1 kΩ 的更高档。电阻平放在绝缘桌面，表笔各碰一脚。读到 0.220 kΩ 就是 220 Ω。把另一只也量一遍，给两只贴上实测值。若一直显示 OL，先查表笔接触，再换高一档。
3. **拿红 LED。** 按手册选二极管档，先用红笔碰长脚、黑笔碰短脚，记下读数。再把两支表笔对调。常见结果是一个方向能读出电压，另一个方向显示 OL。能读出正向压降的那次，红笔碰的那只脚就是阳极。两次都显示 OL，也可能是表的测试电压不够。查器件手册确认极性，不要拿电源直接碰两脚试亮。
4. **收尾。** 让笔尖离开元件，切回直流电压档。这个动作做完，才去拿电源。
:::

**别漏看数字旁边的单位。** 把刚才的读数连同单位一起抄下来。`0.220 kΩ` 里的 k 表示一千，读数乘 1000，才得到 220 Ω。若换一块表显示 `220 Ω`，两块表的结果完全相同。反过来，通断档的 `OL` 和 `0.0 Ω` 恰好指向两件相反的事。回想刚才的跳线测试。两笔分开，回路没接通，常见显示是 OL。两笔各碰一端，好的跳线读数接近零，算上表笔和接头的电阻，末位可能还有几个数。

**同一根线，量出了两种电阻？** 假设表笔直接相碰是 `0.2 Ω`，隔一根短跳线测是 `0.3 Ω`。先别急着在跳线上贴「0.1 Ω」。保持原档位，重新夹一次，若显示又变成 `0.2 Ω`，仅仅挪动接头就改变了最后一位。这轮只能记「和两笔直接相碰的读数差不多，轻动接头也没有断开」。要精确测这么小的电阻，还得考虑表笔电阻、接触和仪表精度。可以对照 [Fluke 87V MAX 手册里的通断与电阻测量](https://media.fluke.com/d6882a66-83b2-4309-9ea7-b10800c2b791_original%20file.pdf#page=19)。

**第一次量电压，先找黑笔放哪儿。** 直流电压档常写成 V⎓ 或 DC V。V~ 测交流。手动量程要大于预期值，例如测 3.3 V 选 20 V。屏幕给出红笔所在点的电位减去黑笔所在点的电位。先把黑笔夹在电路中标着 GND 的位置，再移动红笔。两笔对调，数值的正负也跟着换。看见负号先停下来查接法。

想知道电阻两头相差多少伏，就像左图那样把表笔搭在两端，原来的线都留着。想直接测流过它的电流，才需要像中图那样断电拆开一处，让电流经过表。右图要量的是电阻本身，已经把它取下来，由表提供测试电流。**第一次做灯，照左图量电压就够了。**

<figure class="fig">
<svg viewBox="0 0 660 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="万用表电压档、电流档、欧姆档的接法对比">
  <text x="108" y="26" text-anchor="middle" class="sml lb">电压档 V：并联</text>
  <text x="320" y="26" text-anchor="middle" class="sml lb">电流档 A：串联</text>
  <text x="534" y="26" text-anchor="middle" class="sml lb">欧姆档 Ω：断电测</text>
  <line x1="220" y1="44" x2="220" y2="160" stroke="#ddd6c8"/>
  <line x1="426" y1="44" x2="426" y2="160" stroke="#ddd6c8"/>
  <rect x="28" y="80" width="44" height="34" rx="3" fill="#e9f0ee" stroke="#0c5563"/>
  <text x="50" y="101" text-anchor="middle" class="sml">3.3V</text>
  <line x1="72" y1="90" x2="104" y2="90" stroke="#151515" stroke-width="1.5"/>
  <rect x="104" y="78" width="40" height="24" fill="#fff" stroke="#151515" stroke-width="1.4"/>
  <text x="124" y="95" text-anchor="middle" class="sml">R</text>
  <line x1="144" y1="90" x2="188" y2="90" stroke="#151515" stroke-width="1.5"/>
  <line x1="188" y1="90" x2="188" y2="132" stroke="#151515" stroke-width="1.5"/>
  <line x1="72" y1="132" x2="188" y2="132" stroke="#151515" stroke-width="1.5"/>
  <line x1="72" y1="114" x2="72" y2="132" stroke="#151515" stroke-width="1.5"/>
  <line x1="104" y1="90" x2="104" y2="64" stroke="#0c5563" stroke-width="1.4"/>
  <line x1="144" y1="90" x2="144" y2="64" stroke="#0c5563" stroke-width="1.4"/>
  <line x1="104" y1="64" x2="114" y2="56" stroke="#0c5563" stroke-width="1.4"/>
  <line x1="144" y1="64" x2="134" y2="56" stroke="#0c5563" stroke-width="1.4"/>
  <circle cx="124" cy="46" r="13" fill="#fff" stroke="#0c5563" stroke-width="1.5"/>
  <text x="124" y="50" text-anchor="middle" class="sml acc lb">V</text>

  <rect x="238" y="80" width="44" height="34" rx="3" fill="#e9f0ee" stroke="#0c5563"/>
  <text x="260" y="101" text-anchor="middle" class="sml">3.3V</text>
  <line x1="282" y1="90" x2="294" y2="90" stroke="#151515" stroke-width="1.5"/>
  <circle cx="310" cy="90" r="15" fill="#fff" stroke="#0c5563" stroke-width="1.5"/>
  <text x="310" y="95" text-anchor="middle" class="sml acc lb">A</text>
  <line x1="325" y1="90" x2="352" y2="90" stroke="#151515" stroke-width="1.5"/>
  <rect x="352" y="78" width="40" height="24" fill="#fff" stroke="#151515" stroke-width="1.4"/>
  <text x="372" y="95" text-anchor="middle" class="sml">R</text>
  <line x1="392" y1="90" x2="414" y2="90" stroke="#151515" stroke-width="1.5"/>
  <line x1="414" y1="90" x2="414" y2="132" stroke="#151515" stroke-width="1.5"/>
  <line x1="282" y1="132" x2="414" y2="132" stroke="#151515" stroke-width="1.5"/>
  <line x1="282" y1="114" x2="282" y2="132" stroke="#151515" stroke-width="1.5"/>

  <line x1="462" y1="90" x2="494" y2="90" stroke="#151515" stroke-width="1.5"/>
  <rect x="494" y="78" width="46" height="24" fill="#fff" stroke="#151515" stroke-width="1.4"/>
  <text x="517" y="95" text-anchor="middle" class="sml">R</text>
  <line x1="540" y1="90" x2="572" y2="90" stroke="#151515" stroke-width="1.5"/>
  <circle cx="462" cy="90" r="3" fill="#151515"/><circle cx="572" cy="90" r="3" fill="#151515"/>
  <line x1="494" y1="78" x2="494" y2="62" stroke="#0c5563" stroke-width="1.4"/>
  <line x1="540" y1="78" x2="540" y2="62" stroke="#0c5563" stroke-width="1.4"/>
  <line x1="494" y1="62" x2="508" y2="52" stroke="#0c5563" stroke-width="1.4"/>
  <line x1="540" y1="62" x2="526" y2="52" stroke="#0c5563" stroke-width="1.4"/>
  <circle cx="517" cy="44" r="13" fill="#fff" stroke="#0c5563" stroke-width="1.5"/>
  <text x="517" y="48" text-anchor="middle" class="sml acc lb">Ω</text>

  <text x="108" y="170" text-anchor="middle" class="sml mut">常见 10 MΩ，取电流很小</text>
  <text x="320" y="170" text-anchor="middle" class="sml mut">内阻很小，严禁跨接电源两端</text>
  <text x="534" y="170" text-anchor="middle" class="sml mut">表内电池供电；被测电路必须断电</text>
</svg>
<figcaption>沿导线找电流的去路。测电压时原回路保持完整，测电流时电流必须经过表，测电阻时由表自己提供测试电流。二极管档显示压降，蜂鸣档按本表的阈值判断通断。</figcaption>
</figure>

Table: 万用表各档速查

| 功能 | 红笔插孔 | 接法 | 读数怎么解释 |
|---|---|---|---|
| 直流电压 V | VΩ | 带电并联 | 负数表示红笔所在点电位更低，先复核极性 |
| 直流电流 A | 对应的电流孔 | 断电接入，串联后通电读数 | 量的是这一个分支，表自身会引入压降 |
| Ω / 蜂鸣 | VΩ | 断电、确认无残压后测 | 响表示低于本表阈值。要量单只电阻，至少抬起一脚 |
| 二极管 | 按表上二极管标记 | 断电，单测元件，通常红笔接阳极 | 读正向压降。OL 表示超量程或未导通，表的测试电压也可能点不亮 LED |

:::warn 电流档多一道收尾动作
测电流前先查本表手册，确认保险丝完好、插孔和量程能承受预期峰值，并遵守测量时限。断电后接好，先用合适的大量程。测完断电，撤下表笔，**立刻把红笔插回 VΩ、旋钮回到直流电压档**。只要红笔还插在电流孔，就绝不跨接电源或元件。
:::

:::tip 蜂鸣一声，能证明短路吗？
把两支表笔的笔尖碰一下，记下读数，分开后应显示开路（常见为 OL）。先用这个动作自检。测断开所有电源且无残压的电路板时，输入电容可能先让表响一下，随后阻值升高。若稳定在接近两表笔相碰的读数，就暂停上电、分段查线。没有响声也不能证明极性、电压都正确。
:::

## 9.3 可调电源：CV 与 CC 是两道上限

桌面电源的屏幕已经亮了，接线柱上却可能还是 0 V。看看面板上有没有 **OUTPUT**（输出）键。总开关让电源本身工作，OUTPUT 才控制端子是否送电。先选好通道，保持输出 OFF。照着说明书找找，哪里显示你设的电压和电流上限，哪里显示电源此刻实际送出的电压和电流？

<figure class="fig">
<svg viewBox="0 0 560 171" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="同一只 1 千欧电阻，电压设定 5 伏时，限流从 10 毫安改到 3 毫安，端电压由 5 伏降到 3 伏">
  <g fill="#eef5f3" stroke="#487974"><rect x="10" y="11" width="254" height="148" rx="9"/><rect x="296" y="11" width="254" height="148" rx="9"/></g>
  <g text-anchor="middle"><text x="137" y="35" class="lb">设定 5.00 V · 上限 10 mA</text><text x="423" y="35" class="lb">设定 5.00 V · 上限 3 mA</text>
  <rect x="28" y="51" width="218" height="56" fill="#263b44" rx="3"/><rect x="314" y="51" width="218" height="56" fill="#263b44" rx="3"/>
  <text x="137" y="86" class="wht" style="font:700 19px monospace">5.00 V　5 mA</text><text x="423" y="86" class="wht" style="font:700 19px monospace">3.00 V　3 mA</text>
  <text x="137" y="136" class="lb big acc">CV · 电压到达设定值</text><text x="423" y="136" class="lb big wrn">CC · 电流到达上限</text></g>
</svg>
<figcaption>假设负载始终是 1 kΩ。上边写的是你设的值，深色窗里是接通负载后的理论读数。它们有时相同，有时不同。</figcaption>
</figure>

只有一对红黑输出端时，认准 + 和 −。另有绿色接地柱的机型，要看手册确认端子功能，本实验不用接地柱。使用与端子匹配、带绝缘护套的引线和夹子，先把两只夹子分开放稳。若看见 0.010 A，那是 10 mA。把 0.010 A 看成 0.100 A 就相差十倍，开输出前读一遍屏幕。

如果你设了 5 V、10 mA，接上 1 kΩ 的电阻，电流会有 10 mA 吗？算一算，5 V 除以 1 kΩ 只有 5 mA。电源只要把电压稳在 5 V 就行，面板会亮 **CV**（恒压）。如果预设的电流上限只有 3 mA，支持连续恒流的电源就会降低电压，把电流稳在 3 mA，面板亮 **CC**（恒流）。有些机型开启过流保护（OCP）后会直接关断，先查说明书。

沿着下图看一遍。横轴看电流，纵轴看电压。想象把同一个设了上限的电源接到阻值越来越小的电阻上，工作点会先沿横线向右走，电流越来越大。到了拐角，电流已经到顶。阻值再减小，工作点就沿竖线往下走，电压越来越低。

<figure class="fig">
<svg viewBox="0 0 660 196" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="电源 CV 与 CC 输出特性">
  <line x1="70" y1="160" x2="610" y2="160" stroke="#151515" stroke-width="1.4"/>
  <line x1="70" y1="160" x2="70" y2="36" stroke="#151515" stroke-width="1.4"/>
  <text x="600" y="180" text-anchor="end" class="sml mut">电流 I</text>
  <text x="58" y="44" text-anchor="end" class="sml mut">电压 U</text>
  <line x1="70" y1="64" x2="330" y2="64" stroke="#0c5563" stroke-width="3"/>
  <line x1="330" y1="64" x2="330" y2="156" stroke="#a62d1d" stroke-width="3"/>
  <line x1="330" y1="64" x2="600" y2="64" stroke="#8a8578" stroke-width="1.2" stroke-dasharray="5 4"/>
  <line x1="330" y1="160" x2="330" y2="64" stroke="#a62d1d" stroke-width="0.8" stroke-dasharray="2 3"/>
  <circle cx="200" cy="64" r="4.5" fill="#0c5563"/>
  <text x="200" y="52" text-anchor="middle" class="sml acc">正常负载点（CV）</text>
  <text x="150" y="90" text-anchor="middle" class="sml acc lb">CV 段：电压钉在 5.00 V</text>
  <text x="188" y="121" text-anchor="middle" class="sml wrn lb">CC 段：电流钉在限流值</text>
  <text x="188" y="139" text-anchor="middle" class="sml mut">电压被主动拉低来压住电流</text>
  <text x="338" y="96" class="sml wrn">短路：U ≈ 0 V</text>
  <text x="338" y="112" class="sml wrn">I = CC 设定值</text>
  <text x="338" y="140" class="tiny mut">“电压掉、电流顶住”就是 CC 在干活</text>
</svg>
<figcaption>能连续恒流的电源有两种工作状态。看横线，电压保持不变。看竖线，电流保持不变。若电压意外掉下去，先关输出。</figcaption>
</figure>

:::lab 把同一个电阻测两次
只用额定功率 1/4 W 的 1 kΩ 电阻。此处用 5 V 方便心算，**开发板和 LED 都不接**。先关输出，按仪器手册用预设功能设 5.00 V、10 mA。若仪器不支持这些低电流设置，就在纸上算，切勿用导线短接输出试探。

1. 空载开启输出，用直流电压档复核输出电压及极性，关输出，等电压回落后接入电阻。
2. 开输出。预计 5 V / 1000 Ω = 5 mA，低于 10 mA，亮 CV。电阻消耗约 25 mW。
3. 关输出，预设改为 3 mA，再开输出。预计亮 CC，电阻两端只有 0.003 A × 1000 Ω = 3 V。用电压档验证。
4. 关输出，确认无残压，取下电阻。把预设值改回下一实验的 3.30 V、10 mA。
:::

**为什么第二次没量到 5 V？** 如果 1 kΩ 两端仍有 5 V，电流就得是 5 mA，已经高于刚设的 3 mA。电源只能把电压降到约 3 V。试着把两次结果写成两行，一行记「设 5 V、10 mA，读到 5 V、5 mA」，另一行自己填。把设定和读数分开写，下次就能一眼看出先碰到了哪道上限。

CC 只能限制这一路电源持续送出的电流。它有响应时间，输出电容还会放电，也挡不住接错的 5 V 信号。**未知原因进入 CC 就关输出排查**，不要靠加大限流值强行启动。

## 9.4 面包板：先找节点，再插元件

把面包板转到与图相同的方向，字母从上往下，数字从左往右。这里把 a 行、第 4 列的孔写成 `a4`。实物的字母印在另一侧也没关系，跟着字母和数字找。可以先对照 [SparkFun 拆开的面包板照片](https://learn.sparkfun.com/tutorials/how-to-use-a-breadboard/all)，看看一片铜夹怎样咬住几根引脚。

1. 上半区 `a4` 到 `e4` 五个孔共用一片金属夹。在电路图上，这五个孔可以画成一个点，叫作一个**节点**。下半区 `f4` 到 `j4` 是另一个节点。
2. 中槽把两组隔开。`e4` 与 `f4` 看着很近，铜片却没挨上。
3. 带 +、− 的长条叫电源轨，通常沿长边连通，可能中途分段。上、下两组各自独立。**印着 + 的轨本身没有电压**。

<figure class="fig">
<svg viewBox="0 0 720 566" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="面包板内部连通示意：同列五孔连通、中槽分隔、电源轨横向连通">
<rect x="28" y="30" width="664" height="424" rx="10" fill="#f1ece0" stroke="#c9c0ae" stroke-width="1.4"/>
<rect x="207" y="106" width="26" height="114" rx="7" fill="#0c5563" opacity="0.16"/>
<line x1="220" y1="116" x2="220" y2="212" stroke="#0c5563" stroke-width="1.6" stroke-dasharray="3 3"/>
<rect x="447" y="258" width="26" height="114" rx="7" fill="#b8860b" opacity="0.22"/>
<line x1="460" y1="268" x2="460" y2="364" stroke="#8a6508" stroke-width="1.6" stroke-dasharray="3 3"/>
<rect x="82" y="49" width="556" height="18" rx="4" fill="#f7e3de"/>
<line x1="80" y1="58" x2="640" y2="58" stroke="#a62a1d" stroke-width="2"/>
<circle cx="100" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<rect x="82" y="71" width="556" height="18" rx="4" fill="#dfeeeb"/>
<line x1="80" y1="80" x2="640" y2="80" stroke="#0c5563" stroke-width="2"/>
<circle cx="100" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<rect x="82" y="389" width="556" height="18" rx="4" fill="#dfeeeb"/>
<line x1="80" y1="398" x2="640" y2="398" stroke="#0c5563" stroke-width="2"/>
<circle cx="100" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<rect x="82" y="411" width="556" height="18" rx="4" fill="#f7e3de"/>
<line x1="80" y1="420" x2="640" y2="420" stroke="#a62a1d" stroke-width="2"/>
<circle cx="100" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="70" y="62" text-anchor="end" class="sml lb" fill="#a62a1d">+</text>
<text x="70" y="84" text-anchor="end" class="sml lb" fill="#0c5563">−</text>
<text x="70" y="402" text-anchor="end" class="sml lb" fill="#0c5563">−</text>
<text x="70" y="424" text-anchor="end" class="sml lb" fill="#a62a1d">+</text>
<rect x="78" y="224" width="564" height="32" fill="#e6dfcf"/>
<line x1="78" y1="240" x2="425" y2="240" stroke="#b9b2a2" stroke-width="1" stroke-dasharray="5 4"/>
<text x="76" y="119.5" text-anchor="end" class="mono tiny mut">a</text>
<circle cx="100" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="76" y="143.5" text-anchor="end" class="mono tiny mut">b</text>
<circle cx="100" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="76" y="167.5" text-anchor="end" class="mono tiny mut">c</text>
<circle cx="100" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="76" y="191.5" text-anchor="end" class="mono tiny mut">d</text>
<circle cx="100" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="76" y="215.5" text-anchor="end" class="mono tiny mut">e</text>
<circle cx="100" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="76" y="271.5" text-anchor="end" class="mono tiny mut">f</text>
<circle cx="100" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="76" y="295.5" text-anchor="end" class="mono tiny mut">g</text>
<circle cx="100" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="76" y="319.5" text-anchor="end" class="mono tiny mut">h</text>
<circle cx="100" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="76" y="343.5" text-anchor="end" class="mono tiny mut">i</text>
<circle cx="100" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="76" y="367.5" text-anchor="end" class="mono tiny mut">j</text>
<circle cx="100" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="100" y="102" text-anchor="middle" class="mono tiny mut">1</text>
<text x="140" y="102" text-anchor="middle" class="mono tiny mut">2</text>
<text x="180" y="102" text-anchor="middle" class="mono tiny mut">3</text>
<text x="220" y="102" text-anchor="middle" class="mono tiny mut">4</text>
<text x="260" y="102" text-anchor="middle" class="mono tiny mut">5</text>
<text x="300" y="102" text-anchor="middle" class="mono tiny mut">6</text>
<text x="340" y="102" text-anchor="middle" class="mono tiny mut">7</text>
<text x="380" y="102" text-anchor="middle" class="mono tiny mut">8</text>
<text x="420" y="102" text-anchor="middle" class="mono tiny mut">9</text>
<text x="460" y="102" text-anchor="middle" class="mono tiny mut">10</text>
<text x="500" y="102" text-anchor="middle" class="mono tiny mut">11</text>
<text x="540" y="102" text-anchor="middle" class="mono tiny mut">12</text>
<text x="580" y="102" text-anchor="middle" class="mono tiny mut">13</text>
<text x="620" y="102" text-anchor="middle" class="mono tiny mut">14</text>
<text x="590" y="245" text-anchor="end" class="sml mut">中间凹槽：上下两半互不相通</text>
<line x1="620" y1="58" x2="620" y2="34" stroke="#a62a1d" stroke-width="1.2" stroke-dasharray="2 2"/>
<text x="676" y="44" text-anchor="end" class="tiny lb" fill="#a62a1d">电源轨</text>
<text x="676" y="24" text-anchor="end" class="tiny mut">本图上方的 + 轨、− 轨各是一个节点</text>
<rect x="34" y="475" width="18" height="14" rx="3" fill="#0c5563" opacity="0.22"/>
<text x="60" y="486" class="sml"><tspan class="lb">a–e 这一列</tspan>：铜片把 5 个孔连成<tspan class="lb acc">同一个节点</tspan>。</text>
<rect x="34" y="497" width="18" height="14" rx="3" fill="#e6dfcf" stroke="#b9b2a2"/>
<text x="60" y="508" class="sml"><tspan class="lb">中间凹槽</tspan>：隔开上半区与下半区。黄色列的 f–j 也连通。</text>
<rect x="34" y="519" width="18" height="14" rx="3" fill="#dfeeeb" stroke="#0c5563" stroke-width="0.8"/>
<text x="60" y="530" class="sml"><tspan class="lb">上下电源轨</tspan>：各轨独立。实物可能中途分段，断电后用蜂鸣档确认。</text>
<text x="60" y="552" class="sml mut">口诀：<tspan class="lb">竖着通、横着不通（电源轨除外）、槽两边不通。</tspan></text>
</svg>
<figcaption>同一块面包板里有两种方向的铜片。先沿着青色列找遍五个孔，再试着找出黄色列和上方两条电源轨的边界。</figcaption>
</figure>

:::lab 第一次测通断，先别接电源
拿一块空板，两根跳线分别插进要比较的两个孔，表笔碰跳线的另一头。别硬把粗表笔塞进面包板，弹片会被撑松。

1. 测 `a4 ↔ e4`，应响。只把第二根移到 `a5`，应不响。
2. 测 `e4 ↔ f4`，应不响。再测 `f4 ↔ j4`，应响。
3. 分别测上方 + 轨两端、− 轨两端，再测 + 与 −。若某条轨两端不通，找出断点，把本次接线全部放在同一段内。若两轨互通，先排查。
:::

板上的红线印得很长，怎么找中间到底哪里断开？把第一根跳线留在 + 轨最左端，第二根先插到它旁边，确认能响。沿同一轨往右，每次只把第二根往前挪一组。第一次不响时，在那一组贴张纸做记号。再把两根都移到记号右侧，复查那一段内部能否相通。**这轮只画出各自连通的范围**，不用把断开的两段接起来。负轨也单独走一遍。

### 第一个回路，三处测点

先在纸上写成 `3.3 V → 220 Ω → 红 LED → GND`。电阻与 LED 之间那一点需要一个独立节点，就给它第 8 列。左右再各留一列给电源和地。每根引脚占一个孔。同一组铜片上别的空孔，就留给跳线和表笔。

<figure class="fig">
<svg viewBox="0 0 720 580" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="面包板接线示例：3V3 经电阻、LED 回到 GND 的实际插法">
<rect x="28" y="30" width="664" height="424" rx="10" fill="#f1ece0" stroke="#c9c0ae" stroke-width="1.4"/>
<text x="40" y="18" class="tiny mut">本图只用上方两条轨。断电接线，+ 轨接 3.3 V，− 轨接 GND，供电线省略。</text>
<rect x="207" y="106" width="26" height="114" rx="7" fill="#0c5563" opacity="0.11"/>
<rect x="367" y="106" width="26" height="114" rx="7" fill="#0c5563" opacity="0.11"/>
<rect x="447" y="106" width="26" height="114" rx="7" fill="#0c5563" opacity="0.11"/>
<rect x="82" y="49" width="556" height="18" rx="4" fill="#f7e3de"/>
<line x1="80" y1="58" x2="640" y2="58" stroke="#a62a1d" stroke-width="2"/>
<circle cx="100" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="58" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<rect x="82" y="71" width="556" height="18" rx="4" fill="#dfeeeb"/>
<line x1="80" y1="80" x2="640" y2="80" stroke="#0c5563" stroke-width="2"/>
<circle cx="100" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="80" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<rect x="82" y="389" width="556" height="18" rx="4" fill="#f6f2ea" stroke="#c9c0ae" stroke-width="0.8" stroke-dasharray="4 3"/>
<circle cx="100" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="398" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<rect x="82" y="411" width="556" height="18" rx="4" fill="#f6f2ea" stroke="#c9c0ae" stroke-width="0.8" stroke-dasharray="4 3"/>
<circle cx="100" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="420" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="70" y="62" text-anchor="end" class="sml lb" fill="#a62a1d">+</text>
<text x="70" y="84" text-anchor="end" class="sml lb" fill="#0c5563">−</text>
<text x="70" y="402" text-anchor="end" class="sml lb" fill="#0c5563">−</text>
<text x="70" y="424" text-anchor="end" class="sml lb" fill="#a62a1d">+</text>
<rect x="78" y="224" width="564" height="32" fill="#e6dfcf"/>
<text x="76" y="119.5" text-anchor="end" class="mono tiny mut">a</text>
<circle cx="100" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="116" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="76" y="143.5" text-anchor="end" class="mono tiny mut">b</text>
<circle cx="100" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="140" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="76" y="167.5" text-anchor="end" class="mono tiny mut">c</text>
<circle cx="100" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="164" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="76" y="191.5" text-anchor="end" class="mono tiny mut">d</text>
<circle cx="100" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="188" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="76" y="215.5" text-anchor="end" class="mono tiny mut">e</text>
<circle cx="100" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="212" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="76" y="271.5" text-anchor="end" class="mono tiny mut">f</text>
<circle cx="100" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="268" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="76" y="295.5" text-anchor="end" class="mono tiny mut">g</text>
<circle cx="100" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="292" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="76" y="319.5" text-anchor="end" class="mono tiny mut">h</text>
<circle cx="100" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="316" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="76" y="343.5" text-anchor="end" class="mono tiny mut">i</text>
<circle cx="100" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="340" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="76" y="367.5" text-anchor="end" class="mono tiny mut">j</text>
<circle cx="100" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="140" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="180" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="220" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="260" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="300" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="340" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="380" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="420" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="460" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="500" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="540" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="580" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="620" cy="364" r="4.6" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="100" y="100" text-anchor="middle" class="mono tiny mut">1</text>
<text x="140" y="100" text-anchor="middle" class="mono tiny mut">2</text>
<text x="180" y="100" text-anchor="middle" class="mono tiny mut">3</text>
<text x="207" y="100" text-anchor="middle" class="mono tiny acc lb">4</text>
<text x="260" y="100" text-anchor="middle" class="mono tiny mut">5</text>
<text x="300" y="100" text-anchor="middle" class="mono tiny mut">6</text>
<text x="340" y="100" text-anchor="middle" class="mono tiny mut">7</text>
<text x="380" y="100" text-anchor="middle" class="mono tiny acc lb">8</text>
<text x="420" y="100" text-anchor="middle" class="mono tiny mut">9</text>
<text x="448" y="100" text-anchor="end" class="mono tiny acc lb">10</text>
<text x="500" y="100" text-anchor="middle" class="mono tiny mut">11</text>
<text x="540" y="100" text-anchor="middle" class="mono tiny mut">12</text>
<text x="580" y="100" text-anchor="middle" class="mono tiny mut">13</text>
<text x="620" y="100" text-anchor="middle" class="mono tiny mut">14</text>
<path d="M180 58 C 184 80, 198 92, 220 114" fill="none" stroke="#b83227" stroke-width="3.6" stroke-linecap="round"/>
<circle cx="180" cy="58" r="2.6" fill="#b83227"/>
<circle cx="220" cy="116" r="2.6" fill="#b83227"/>
<line x1="220" y1="164" x2="268" y2="164" stroke="#6f6a5f" stroke-width="2.2"/>
<rect x="268" y="153" width="70" height="22" rx="7" fill="#ecdcb8" stroke="#8a6d3b" stroke-width="1.4"/>
<rect x="278" y="153" width="6" height="22" fill="#c0392b"/>
<rect x="288" y="153" width="6" height="22" fill="#c0392b"/>
<rect x="298" y="153" width="6" height="22" fill="#5b3a1e"/>
<rect x="324" y="153" width="5" height="22" fill="#c9a227"/>
<line x1="338" y1="164" x2="380" y2="164" stroke="#6f6a5f" stroke-width="2.2"/>
<circle cx="220" cy="164" r="2.6" fill="#6f6a5f"/><circle cx="380" cy="164" r="2.6" fill="#6f6a5f"/>
<rect x="259" y="113" width="88" height="22" rx="5" fill="#fbfaf6" stroke="#c9c0ae"/>
<text x="303" y="128" text-anchor="middle" class="sml"><tspan class="lb acc">②</tspan> <tspan class="lb">电阻 220 Ω</tspan></text>
<path d="M380 212 L 402 192" stroke="#6f6a5f" stroke-width="2" fill="none"/>
<path d="M460 212 L 438 192" stroke="#6f6a5f" stroke-width="2" fill="none"/>
<path d="M402 192 A18 18 0 1 1 438 192 Z" fill="#f2b09c" stroke="#a62a1d" stroke-width="1.6"/>
<circle cx="413" cy="180" r="5" fill="#fbe3d8" opacity="0.9"/>
<line x1="398" y1="168" x2="388" y2="160" stroke="#a62a1d" stroke-width="1.5" stroke-linecap="round"/>
<line x1="420" y1="163" x2="420" y2="150" stroke="#a62a1d" stroke-width="1.5" stroke-linecap="round"/>
<line x1="444" y1="168" x2="454" y2="160" stroke="#a62a1d" stroke-width="1.5" stroke-linecap="round"/>
<rect x="397" y="124" width="46" height="20" rx="5" fill="#fbfaf6" stroke="#c9c0ae"/>
<text x="420" y="138" text-anchor="middle" class="sml"><tspan class="lb acc">③</tspan> <tspan class="lb">LED</tspan></text>
<text x="374" y="240" text-anchor="end" class="tiny lb" fill="#a62a1d">长脚 ＋（阳极）</text>
<line x1="378" y1="230" x2="380" y2="218" stroke="#a62a1d" stroke-width="1" stroke-dasharray="2 2"/>
<text x="468" y="240" class="tiny lb">短脚 −（阴极）</text>
<line x1="464" y1="230" x2="460" y2="218" stroke="#151515" stroke-width="1" stroke-dasharray="2 2"/>
<path d="M460 116 C 459 104, 459 94, 460 80" fill="none" stroke="#151515" stroke-width="3.4" stroke-linecap="round"/>
<circle cx="460" cy="80" r="2.6" fill="#151515"/>
<circle cx="180" cy="41" r="8.5" fill="#b83227" stroke="#fbfaf6" stroke-width="1.4"/><text x="180" y="44.2" text-anchor="middle" class="tiny lb wht" fill="#fbfaf6">1</text>
<circle cx="477" cy="96" r="8.5" fill="#151515" stroke="#fbfaf6" stroke-width="1.4"/><text x="477" y="99.2" text-anchor="middle" class="tiny lb wht" fill="#fbfaf6">4</text>
<circle cx="42" cy="476" r="8" fill="#b83227"/>
<text x="42" y="479.5" text-anchor="middle" class="tiny lb wht" fill="#fbfaf6">1</text>
<text x="60" y="480" class="sml"><tspan class="lb">红线</tspan>：上方 + 轨 → a4。</text>
<circle cx="42" cy="497" r="8" fill="#8a6d3b"/>
<text x="42" y="500.5" text-anchor="middle" class="tiny lb wht" fill="#fbfaf6">2</text>
<text x="60" y="501" class="sml"><tspan class="lb">电阻</tspan>：c4 → c8，红、红、棕、金，220 Ω。</text>
<circle cx="42" cy="518" r="8" fill="#a62a1d"/>
<text x="42" y="521.5" text-anchor="middle" class="tiny lb wht" fill="#fbfaf6">3</text>
<text x="60" y="522" class="sml"><tspan class="lb">LED</tspan>：阳极插 e8，阴极插 e10。</text>
<circle cx="42" cy="539" r="8" fill="#151515"/>
<text x="42" y="542.5" text-anchor="middle" class="tiny lb wht" fill="#fbfaf6">4</text>
<text x="60" y="543" class="sml"><tspan class="lb">黑线</tspan>：a10 → 上方 − 轨。</text>
<text x="60" y="566" class="sml mut">空着的 b4、b8、b10 都可用作测点，测量时不必拔元件。</text>
</svg>
<figcaption>沿 ① 到 ④ 检查一遍。红线从上方正轨出发，经过电阻、LED，黑线回到上方负轨。电阻两脚可以互换，LED 的极性必须核对。</figcaption>
</figure>

| 顺序 | 一头插哪里 | 另一头插哪里 | 复核时看什么 |
|---|---|---|---|
| ① 红色跳线 | 上方 + 轨 | a4 | b4 留给测量，c4 留给电阻 |
| ② 220 Ω 电阻 | c4 | c8 | 两脚分在第 4 和第 8 列 |
| ③ 红 LED | 阳极 e8 | 阴极 e10 | e8 和 c8 共用铜片，e10 单独占一列 |
| ④ 黑色跳线 | a10 | 上方 − 轨 | e10 和 a10 共用铜片，回到电源负端 |

**为什么 a4 的线能给 c4 的电阻供电？** 把图里的塑料板想成透明的。第 4 列上半部的铜片接住 a4 和 c4，还剩一个方便表笔取样的 b4。再看第 8 列，c8 和 e8 之间看不见跳线，电流走的是它们脚下的那片铜。最后到第 10 列，e10 通过同一片铜接回 a10。现在盖住上表，沿这三列把整圈走一遍。

插之前先单独量电阻。红 LED 未剪脚时长脚通常是阳极，仍要查型号图或用二极管档确认。插电阻时，先把两脚在离本体一点距离处弯成直角，对准两孔一起轻压。如果两脚间距放不下，换一只尺寸合适的直插电阻。LED 脚也不要在塑封根部硬折。每插一件，用手指沿上表从左往右读一遍，尤其检查有没有把 8 看成 9。

**桌上这几根线，哪两根接电源？** 先把专门接电源端子的那一对供电线和电源一起放到旁边。上表里的红黑跳线两头都插在面包板上。照表插好跳线、电阻和 LED，再拿四根跳线当测试线。每根只插一头，另一头贴上标签，留给表笔夹。

| 测试线插在哪里 | 另一端贴什么字 | 等一下有什么用 |
|---|---|---|
| 上方 − 轨，和黑色跳线同段的空孔 | 地 | 黑表笔一直夹在这里 |
| b4 | 进 | 查电有没有送到电阻前端 |
| b8 | 中 | 量电阻与 LED 之间的节点 |
| b10 | 回 | 查 LED 另一端到负轨这段路 |

让四个线头各占一个位置，露出的金属针不能互碰。**先不接电源**，用 Ω 档检查两段路。

- 量「进」到「中」。两根线分别通到电阻的两只脚，读数应该和刚才单独测的差不多，约 220 Ω。如果接近 0 Ω，先看两脚有没有误插到同一片铜夹上。
- 量「回」到「地」。这一路只有铜夹和跳线，读数应该接近两支表笔直接相碰的读数。若显示 OL，先看 b10 和 a10 是不是同一列，再看黑色跳线和「地」是否在负轨同一段。

查完让表笔离开板子，确认红笔仍在 VΩ 孔，旋钮切回直流电压档。

:::lab 点亮红灯，再用电压档算电流
先读[第 10 章上电检查单](ch10.html#ch10-3)。下面就按那四步给灯通电。没有能预设 10 mA 限流的电源，就留在上面的断电练习。等把表收好，可以接着做[第 11 章的外接灯](ch11.html#ch11-5)。

1. 复核刚才的断电检查。电源轨没有短接，红 LED 方向已确认、额定连续电流允许 10 mA。220 Ω ±5% 的电阻应在 209–231 Ω 之间。
2. 电源关输出，复核无残压后接上供电线，另一端与面包板分开固定。预设 3.30 V、10 mA。黑笔夹预期负端、红笔夹预期正端，空载开输出，用直流电压档确认供电线末端为正 3.30 V 左右，再关输出并确认无残压。
3. 正线接上方 + 轨，与红色跳线同段。负线接上方 − 轨，与黑色跳线同段。黑笔夹「地」，红笔夹「进」。再读一次插孔、档位和电源设置。
4. 开输出，预计红灯常亮，电源处于 CV。若进入 CC 或有异常，立即关输出。正常时读「进」，关输出并确认无残压后，红笔改夹「中」，再开输出读数。同样量完「回」，关输出，确认无残压，撤掉供电线。
:::

Table: 假设这颗 LED 的正向压降为 2.0 V

| 测点 | 预期对地电压 | 如果读数出乎意料 |
|---|---|---|
| b4，电阻入口 | 约 3.3 V | 约 0 V 时，查电源是否开启、轨是否分段、红线是否插错 |
| b8，LED 阳极 | 约 2.0 V | 若与 b4 同为 3.3 V 且灯灭，查 LED 极性、接触和回路线 |
| b10，LED 阴极 | 约 0 V | 明显高于 0 V 时，先查 a10 回到 − 轨的黑线 |

**电阻两端到底有多少伏？** 刚才黑笔一直夹着「地」，所以 3.30 V 是「进」相对地的电压。可电阻另一只脚接在「中」，那里也比地高了 2.00 V。把「进」减去「中」，才得到电阻两端的电压。同样，LED 两端的电压要用「中」减去「回」。

- 电阻分到 `3.30 − 2.00 = 1.30 V`。用这个差值除以 220 Ω，得到 `0.00591 A`，也就是约 `5.9 mA`。
- LED 分到 `2.00 − 0.00 = 2.00 V`。两段加回去，`1.30 + 2.00 = 3.30 V`，正好回到电源的读数。
- 中间没有分岔，流过电阻的电流也流过了 LED。这样就知道灯里约有 5.9 mA，全程不用把红笔挪到电流孔。

换一组数试试。假设你记下的是 `3.29 V、1.91 V、0.00 V`，电阻实测 `224 Ω`。算出来应是 `(3.29 − 1.91) / 224 ≈ 0.00616 A`，约 6.16 mA。比刚才略大很正常，LED 的正向压降 Vf 会随型号、电流和温度变化。

**现在只换电阻。** 断电确认无残压，换成 1 kΩ，其他接线原样保留。先猜会变亮还是变暗，再复核接线上电，按上面的步骤重测 b4、b8，用新的电压差和阻值算电流。若沿用 2.0 V 假设，预测约 1.3 mA。实际电流较小时，Vf 往往也低些。第 11 章要用原电路，做完请断电换回 220 Ω 并拔掉外部电源线。

### 一列插错，会发生什么？

到[灯为什么没亮](lab.html?demo=open)试着找一处断路。网页用的是另一套接线，电源 5 V，电阻 330 Ω，先别套用刚才的 5.9 mA。沿着 R1 找到 `c8`，再从 D1 找到 `e9`。它们落在两片互不相通的铜片上，电流到这里就走不下去了。先运行，再用「通断 / Ω」测 `b8` 和 `b9`。网页会把供电从测量回路中断开。回到跳线工具，接上这两个空孔，重新运行。灯亮了吗？

**插错一列也可能让电流抄近路。** 下面左图的两个脚被同一片铜片连到了一起。若这恰好是 LED 的限流电阻，灯就失去了保护。右边两幅是双列直插芯片（DIP）的示意。图中为了看清孔位省略了实际脚距。先跨槽，再按芯片顶视图找圆点或缺口对应的 1 脚。

<figure class="fig">
<svg viewBox="0 0 720 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="面包板三种插法对错对照：两脚同列、芯片不跨槽、芯片跨槽">
<defs>
<marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#a62a1d"/></marker>
</defs>
<text x="122" y="22" text-anchor="middle" class="sml lb" fill="#a62a1d">错误 ① 两脚插在同一列</text>
<rect x="40" y="44" width="166" height="270" rx="8" fill="#f1ece0" stroke="#c9c0ae" stroke-width="1.3"/>
<rect x="40" y="168" width="166" height="28" fill="#e6dfcf"/>
<line x1="40" y1="182" x2="206" y2="182" stroke="#b9b2a2" stroke-width="1" stroke-dasharray="4 3"/>
<text x="54" y="67.5" text-anchor="end" class="mono tiny mut">a</text>
<circle cx="68" cy="64" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="100" cy="64" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="132" cy="64" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="164" cy="64" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="54" y="91.5" text-anchor="end" class="mono tiny mut">b</text>
<circle cx="68" cy="88" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="100" cy="88" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="132" cy="88" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="164" cy="88" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="54" y="115.5" text-anchor="end" class="mono tiny mut">c</text>
<circle cx="68" cy="112" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="100" cy="112" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="132" cy="112" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="164" cy="112" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="54" y="139.5" text-anchor="end" class="mono tiny mut">d</text>
<circle cx="68" cy="136" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="100" cy="136" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="132" cy="136" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="164" cy="136" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="54" y="163.5" text-anchor="end" class="mono tiny mut">e</text>
<circle cx="68" cy="160" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="100" cy="160" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="132" cy="160" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="164" cy="160" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="54" y="211.5" text-anchor="end" class="mono tiny mut">f</text>
<circle cx="68" cy="208" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="100" cy="208" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="132" cy="208" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="164" cy="208" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="54" y="235.5" text-anchor="end" class="mono tiny mut">g</text>
<circle cx="68" cy="232" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="100" cy="232" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="132" cy="232" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="164" cy="232" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="54" y="259.5" text-anchor="end" class="mono tiny mut">h</text>
<circle cx="68" cy="256" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="100" cy="256" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="132" cy="256" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="164" cy="256" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="54" y="283.5" text-anchor="end" class="mono tiny mut">i</text>
<circle cx="68" cy="280" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="100" cy="280" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="132" cy="280" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="164" cy="280" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="54" y="307.5" text-anchor="end" class="mono tiny mut">j</text>
<circle cx="68" cy="304" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="100" cy="304" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="132" cy="304" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="164" cy="304" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="360" y="22" text-anchor="middle" class="sml lb" fill="#a62a1d">错误 ② 芯片不跨槽</text>
<rect x="278" y="44" width="166" height="270" rx="8" fill="#f1ece0" stroke="#c9c0ae" stroke-width="1.3"/>
<rect x="278" y="168" width="166" height="28" fill="#e6dfcf"/>
<line x1="278" y1="182" x2="444" y2="182" stroke="#b9b2a2" stroke-width="1" stroke-dasharray="4 3"/>
<text x="292" y="67.5" text-anchor="end" class="mono tiny mut">a</text>
<circle cx="306" cy="64" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="338" cy="64" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="370" cy="64" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="402" cy="64" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="292" y="91.5" text-anchor="end" class="mono tiny mut">b</text>
<circle cx="306" cy="88" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="338" cy="88" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="370" cy="88" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="402" cy="88" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="292" y="115.5" text-anchor="end" class="mono tiny mut">c</text>
<circle cx="306" cy="112" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="338" cy="112" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="370" cy="112" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="402" cy="112" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="292" y="139.5" text-anchor="end" class="mono tiny mut">d</text>
<circle cx="306" cy="136" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="338" cy="136" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="370" cy="136" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="402" cy="136" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="292" y="163.5" text-anchor="end" class="mono tiny mut">e</text>
<circle cx="306" cy="160" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="338" cy="160" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="370" cy="160" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="402" cy="160" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="292" y="211.5" text-anchor="end" class="mono tiny mut">f</text>
<circle cx="306" cy="208" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="338" cy="208" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="370" cy="208" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="402" cy="208" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="292" y="235.5" text-anchor="end" class="mono tiny mut">g</text>
<circle cx="306" cy="232" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="338" cy="232" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="370" cy="232" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="402" cy="232" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="292" y="259.5" text-anchor="end" class="mono tiny mut">h</text>
<circle cx="306" cy="256" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="338" cy="256" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="370" cy="256" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="402" cy="256" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="292" y="283.5" text-anchor="end" class="mono tiny mut">i</text>
<circle cx="306" cy="280" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="338" cy="280" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="370" cy="280" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="402" cy="280" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="292" y="307.5" text-anchor="end" class="mono tiny mut">j</text>
<circle cx="306" cy="304" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="338" cy="304" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="370" cy="304" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="402" cy="304" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="598" y="22" text-anchor="middle" class="sml lb" fill="#2f5a37">正确 ③ 芯片跨在凹槽上</text>
<rect x="516" y="44" width="166" height="270" rx="8" fill="#f1ece0" stroke="#c9c0ae" stroke-width="1.3"/>
<rect x="516" y="168" width="166" height="28" fill="#e6dfcf"/>
<line x1="516" y1="182" x2="682" y2="182" stroke="#b9b2a2" stroke-width="1" stroke-dasharray="4 3"/>
<text x="530" y="67.5" text-anchor="end" class="mono tiny mut">a</text>
<circle cx="544" cy="64" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="576" cy="64" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="608" cy="64" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="640" cy="64" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="530" y="91.5" text-anchor="end" class="mono tiny mut">b</text>
<circle cx="544" cy="88" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="576" cy="88" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="608" cy="88" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="640" cy="88" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="530" y="115.5" text-anchor="end" class="mono tiny mut">c</text>
<circle cx="544" cy="112" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="576" cy="112" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="608" cy="112" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="640" cy="112" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="530" y="139.5" text-anchor="end" class="mono tiny mut">d</text>
<circle cx="544" cy="136" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="576" cy="136" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="608" cy="136" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="640" cy="136" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="530" y="163.5" text-anchor="end" class="mono tiny mut">e</text>
<circle cx="544" cy="160" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="576" cy="160" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="608" cy="160" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="640" cy="160" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="530" y="211.5" text-anchor="end" class="mono tiny mut">f</text>
<circle cx="544" cy="208" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="576" cy="208" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="608" cy="208" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="640" cy="208" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="530" y="235.5" text-anchor="end" class="mono tiny mut">g</text>
<circle cx="544" cy="232" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="576" cy="232" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="608" cy="232" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="640" cy="232" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="530" y="259.5" text-anchor="end" class="mono tiny mut">h</text>
<circle cx="544" cy="256" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="576" cy="256" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="608" cy="256" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="640" cy="256" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="530" y="283.5" text-anchor="end" class="mono tiny mut">i</text>
<circle cx="544" cy="280" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="576" cy="280" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="608" cy="280" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="640" cy="280" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<text x="530" y="307.5" text-anchor="end" class="mono tiny mut">j</text>
<circle cx="544" cy="304" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="576" cy="304" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="608" cy="304" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<circle cx="640" cy="304" r="4.0" fill="#ffffff" stroke="#8f8877" stroke-width="1.1"/>
<rect x="88" y="54" width="24" height="114" rx="6" fill="#a62a1d" opacity="0.14"/>
<line x1="100" y1="92" x2="100" y2="156" stroke="#a62a1d" stroke-width="1.6" stroke-dasharray="3 3"/>
<line x1="100" y1="88" x2="100" y2="104" stroke="#6f6a5f" stroke-width="2.2"/>
<rect x="90" y="102" width="20" height="46" rx="6" fill="#ecdcb8" stroke="#8a6d3b" stroke-width="1.4"/>
<rect x="90" y="110" width="20" height="5" fill="#c0392b"/>
<rect x="90" y="118" width="20" height="5" fill="#c0392b"/>
<rect x="90" y="126" width="20" height="5" fill="#5b3a1e"/>
<line x1="100" y1="148" x2="100" y2="160" stroke="#6f6a5f" stroke-width="2.2"/>
<path d="M104 90 C 148 110, 148 138, 104 158" fill="none" stroke="#a62a1d" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#ar)"/>
<text x="146" y="127" class="tiny lb wrn">绕开电阻</text>
<text x="146" y="151" class="tiny mut">走铜片</text>
<text x="122" y="342" text-anchor="middle" class="tiny lb">两脚都在第 2 列 → 被同一条铜片连起来</text>
<text x="122" y="358" text-anchor="middle" class="tiny wrn">电阻被旁路，失去限流作用</text>
<text x="122" y="374" text-anchor="middle" class="tiny mut">改法：两脚插在不同节点</text>
<rect x="295" y="54" width="22" height="114" rx="6" fill="#a62a1d" opacity="0.15"/>
<line x1="306" y1="92" x2="306" y2="156" stroke="#a62a1d" stroke-width="1.8" stroke-dasharray="3 3"/>
<rect x="327" y="54" width="22" height="114" rx="6" fill="#a62a1d" opacity="0.15"/>
<line x1="338" y1="92" x2="338" y2="156" stroke="#a62a1d" stroke-width="1.8" stroke-dasharray="3 3"/>
<rect x="359" y="54" width="22" height="114" rx="6" fill="#a62a1d" opacity="0.15"/>
<line x1="370" y1="92" x2="370" y2="156" stroke="#a62a1d" stroke-width="1.8" stroke-dasharray="3 3"/>
<rect x="391" y="54" width="22" height="114" rx="6" fill="#a62a1d" opacity="0.15"/>
<line x1="402" y1="92" x2="402" y2="156" stroke="#a62a1d" stroke-width="1.8" stroke-dasharray="3 3"/>
<rect x="296" y="102" width="118" height="44" rx="4" fill="#2a2823"/>
<path d="M296 118 a6 6 0 0 1 0 12" fill="#f1ece0" stroke="#2a2823" stroke-width="1.2"/>
<circle cx="306" cy="142" r="2.6" fill="#f1ece0"/>
<line x1="306" y1="104" x2="306" y2="91" stroke="#d9d2c2" stroke-width="2.4"/>
<line x1="306" y1="144" x2="306" y2="157" stroke="#d9d2c2" stroke-width="2.4"/>
<line x1="338" y1="104" x2="338" y2="91" stroke="#d9d2c2" stroke-width="2.4"/>
<line x1="338" y1="144" x2="338" y2="157" stroke="#d9d2c2" stroke-width="2.4"/>
<line x1="370" y1="104" x2="370" y2="91" stroke="#d9d2c2" stroke-width="2.4"/>
<line x1="370" y1="144" x2="370" y2="157" stroke="#d9d2c2" stroke-width="2.4"/>
<line x1="402" y1="104" x2="402" y2="91" stroke="#d9d2c2" stroke-width="2.4"/>
<line x1="402" y1="144" x2="402" y2="157" stroke="#d9d2c2" stroke-width="2.4"/>
<text x="360" y="342" text-anchor="middle" class="tiny lb">两排脚同在上半区，同列两脚短接</text>
<text x="360" y="358" text-anchor="middle" class="tiny wrn">芯片引脚两两短路，上电就可能烧芯片</text>
<text x="360" y="374" text-anchor="middle" class="tiny mut">改法：两排脚分跨凹槽</text>
<rect x="533" y="54" width="22" height="114" rx="6" fill="#0c5563" opacity="0.12"/>
<rect x="533" y="198" width="22" height="114" rx="6" fill="#b8860b" opacity="0.16"/>
<rect x="565" y="54" width="22" height="114" rx="6" fill="#0c5563" opacity="0.12"/>
<rect x="565" y="198" width="22" height="114" rx="6" fill="#b8860b" opacity="0.16"/>
<rect x="597" y="54" width="22" height="114" rx="6" fill="#0c5563" opacity="0.12"/>
<rect x="597" y="198" width="22" height="114" rx="6" fill="#b8860b" opacity="0.16"/>
<rect x="629" y="54" width="22" height="114" rx="6" fill="#0c5563" opacity="0.12"/>
<rect x="629" y="198" width="22" height="114" rx="6" fill="#b8860b" opacity="0.16"/>
<rect x="534" y="170" width="118" height="30" rx="4" fill="#2a2823"/>
<path d="M534 177 a6 6 0 0 1 0 12" fill="#f1ece0" stroke="#2a2823" stroke-width="1.2"/>
<circle cx="544" cy="189" r="2.4" fill="#f1ece0"/>
<line x1="544" y1="172" x2="544" y2="163" stroke="#e8e2d4" stroke-width="2.4"/>
<line x1="544" y1="198" x2="544" y2="205" stroke="#e8e2d4" stroke-width="2.4"/>
<line x1="576" y1="172" x2="576" y2="163" stroke="#e8e2d4" stroke-width="2.4"/>
<line x1="576" y1="198" x2="576" y2="205" stroke="#e8e2d4" stroke-width="2.4"/>
<line x1="608" y1="172" x2="608" y2="163" stroke="#e8e2d4" stroke-width="2.4"/>
<line x1="608" y1="198" x2="608" y2="205" stroke="#e8e2d4" stroke-width="2.4"/>
<line x1="640" y1="172" x2="640" y2="163" stroke="#e8e2d4" stroke-width="2.4"/>
<line x1="640" y1="198" x2="640" y2="205" stroke="#e8e2d4" stroke-width="2.4"/>
<text x="598" y="342" text-anchor="middle" class="tiny lb">上排脚在青区，下排脚在黄区</text>
<text x="598" y="358" text-anchor="middle" class="tiny" fill="#2f5a37">每只脚独占一个节点</text>
<text x="598" y="374" text-anchor="middle" class="tiny mut">用圆点或缺口核对 1 脚</text>
</svg>
<figcaption>三种插法对错对照。左：元件两脚插进同一列，等于用铜片把自己短路；中：DIP 芯片不跨槽，上下两排脚落在同一批列里，两两短接；右：芯片跨在凹槽上，上排脚占上半区、下排脚占下半区，每只脚各是一个独立节点。</figcaption>
</figure>

**碰一下线，灯就灭了。该换线还是换板？** 先断电，拆下两端的连接，照着[跳线](museum-wire.html)页量同一根线的两头。轻轻动一下靠近插头的地方，读数应该稳定。换上两根确认完好的线，插到[面包板](museum-breadboard.html)同一组相通的孔里。只换其中一个孔再测，哪一次开始不通？如果问题只在插上小板后出现，再看看[排针和排母](museum.html?compare=header,socket#catalogue)有没有错开一格。

## 9.5 逻辑分析仪与示波器：抓包和看波形

第 13 章会用两根信号线，让开发板和测距模块通信。这种通信方式叫 I2C。一根线传数据，另一根用时钟脉冲告诉双方什么时候读数据。要知道开发板发了什么、模块有没有应答，可以用逻辑分析仪把高低电平翻译成地址和字节。想看电压从低升到高究竟花了多长时间，再用示波器看波形。

例如第 13 章用 100 kHz I2C，时钟一周期 10 µs。分析仪用 2 MS/s，每 0.5 µs 取一次样，一周期约 20 个采样点，可以开始解码。若换成 20 MHz SPI，同样的仪器连一个周期都可能错过。

:::warn 地夹也会导电
只在已知的低压电路上测量。核对仪器输入范围、阈值和地的连接关系后，断电夹好 GND 和信号探头。许多台式示波器的地夹直通保护地，各通道地夹也彼此连通。夹在非地节点可能直接短路。不要拔保护地，也不要拿它试测市电。
:::

### 借到分析仪，先看一声应答

前四节做完就可以去第 10 章了。下面这个练习留到[第 13 章测距模块](ch13.html#ch13-2)接好后再回来做。选择至少两路输入、能识别 3.3 V 电平、软件支持 I2C 解码的逻辑分析仪。只有一只万用表也能用本书的扫描程序检查应答。

1. 板子断电，核对分析仪的输入范围和地。把分析仪的 GND 接开发板 GND，通道 0 接 SDA（IO21），通道 1 接 SCL（IO22）。不接分析仪的供电输出。
2. 在软件里把通道 0 改名为 SDA（数据），通道 1 改名为 SCL（时钟）。采样率先选 2 MS/s。添加 I2C 解码器，选好数据和时钟通道，地址显示选 7 位。复核接线后，给已经上传扫描程序的板子接回 USB。先开始采集，再按一下 EN 让板子重启、重新扫描。等串口显示扫描结果后再停止采集。
3. 放大一组脉冲。SCL 上的九个时钟里，前八个传地址和读写位，最后一个给接收方应答。找到地址 0x29 的写请求，看第九个时钟高电平期间 SDA 是否为低。把结果和串口里那条 found 记录并排看。
4. 两路一直高，先查采集时间是否错过了扫描，再断电核对通道有没有接反。只能看到杂乱的边沿，先核对采样率与输入门限。拆探头前断电。

### 示波器先量一个已知的慢信号

借用一支与示波器匹配的无源探头。先按[泰克的探头与接地说明](https://www.tek.com/en/documents/whitepaper/abcs-probes-primer)核对接地和补偿。探头选 10× 时，通道设置也要选 10×，否则读数会差十倍。只在已确认允许共地的低压系统做下面的观察。

回到第 11 章亮半秒、灭半秒的程序。断电后先夹地，再把探头接到 IO18 对应的 b4 测试引线。用直流耦合，竖向先选每格 1 V，横向每格 200 ms，上升沿触发，触发电平约 1.5 V。接通 USB，应该看到高、低各约两格半，完整一轮约五格。若只有一条直线，检查是否切到暂停，或时间轴放得太大只显示了半秒内的一小段。断电后先拆探头尖，再拆地夹。

借到仪器前，可以先试[信号发生器和示波器](instruments.html#scope)。把屏幕上的一周期调到五格，再只调一次探头倍率，看看哪一个读数变了。想试电流档和电源限流，从[电源和表笔](instruments.html#supply)开始。

## 9.6 焊接与连接

第一次可以买焊好排针的板子。真的要焊时，先断电移除电池，戴护目镜，用稳固烙铁架和[局部排烟设备](https://www.hse.gov.uk/asthma/solderers.htm)，手不要扶着即将加热的引脚。焊后洗手，食物留在工作台以外。

- 焊排针时让焊盘与引脚一起受热，送少量焊锡，先撤锡再撤烙铁。冷却后放大检查是否有锡桥、裂缝或未润湿处。无铅焊锡可能本来就偏哑光。
- 杜邦线适合桌面试验。会振动的机器要按实际电流选锁扣式连接器，使用匹配的端子和压接工具，留出应力释放。压接端通常不预先搪锡。
- 焊接线头时先套好热缩管。完全冷却后包住裸露部分，检查相邻导线间是否意外导通。

想体会只烫到引脚、焊盘还没热时会怎样，可以先在[焊接与热风练习](instruments.html#rework)里走一次顺序。

## 9.7 防静电与台面

触摸模组时拿住板边，避开金手指与芯片引脚。使用合规的防静电垫和配套接地设施，收纳用防静电屏蔽袋。工作区清走螺钉、焊锡屑、裸导线等会在板底搭桥的东西，别直接在屏蔽袋上给板子通电。

:::sw 给下次调试留一份记录
把灯板拍一张俯视照，照片里带上孔号和电源极性。旁边写下电源设置、实测电阻、b4、b8、b10 的读数。下次灯灭，先把三个数重测一遍。第一处与旧记录不同的地方，就值得仔细看。

下次遇到故障，先想想自己想看什么。查一根线通不通，断电确认无残压后用通断档。查灯为什么不亮，用电压档量电阻两端。怀疑程序发错了字节，再借逻辑分析仪。要看重启前有没有短暂掉压，才轮到示波器。下一章先拿刚搭好的灯练习，看看每次上电前，哪些地方值得多看一眼。
:::

**继续查证**　[Fluke 87V MAX 手册中的串联测流](https://media.fluke.com/d6882a66-83b2-4309-9ea7-b10800c2b791_original%20file.pdf#page=27) · [Keysight 的 CV / CC 工作曲线](https://www.keysight.com/us/en/assets/7018-06003/ebooks/5992-2716.pdf#page=5) · [Kingbright 红 LED 的测试条件](https://www.kingbrightusa.com/images/catalog/SPEC/WP7113ID.pdf#page=2) · [Tektronix 示波器接地说明](https://www.tek.com/en/documents/primer/setting-and-using-oscilloscope)

## 本章小结

- 万用表测电压并联、测电流串联，欧姆与通断档只测已断电且无残压的电路。
- CV 保持电压，CC 限制持续电流。排查意外限流前先关输出。
- 面包板看节点。电阻两端留出测点，就可以用电压差推算电流。
- 收工时，红笔回 VΩ、断开电源线、拍一张接线照片。下次上电前先对照照片。

**练习 9-1**　你想测一块明确支持 5V 排针输入的 ESP32 开发板（未接 USB）工作时从 5 V 电源取了多少电流。请写出操作步骤，并说明为什么不能用电流档直接并到开发板的 5 V 和 GND 上。（参考答案见附录 C。）
