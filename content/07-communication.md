<!--meta
updated: 2026-12-31
change: 用逻辑分析仪调错解码速度，再判断扫描记录完整与否。
part: II
num: 7
title: 通信：芯片之间的语言
subtitle: UART、I2C、SPI、CAN 与 USB
lead: 上一章，开发板发来一行 ready，电脑就知道程序跑起来了。要是把示波器接到发出这行字的引脚上，只能看到电压忽高忽低。电脑怎么知道哪几段凑成一个字母？它又怎么分得清，长长的一段低电平里到底有几个 0？
goals: 从引脚名判断信号方向，分清时钟线、数据线和片选线 | 用位周期读出一个 UART 字节 | 解释 I2C 的地址与应答，核对 SPI 的采样边沿 | 通过总线电压、时序和返回值逐步排查通信故障
seo_title: 芯片通信协议对比与 UART 波形解码
description: 拖动采样光标，逐位读出一帧 UART 8N1 数据。比较 I2C 寻址与 SPI 片选的区别，借助 ESP32 扫描程序排查设备没有应答的原因。
-->

## 7.1 拿到通信接口，先问四个问题

看两张接线图，会发现一件有趣的事。两块板用串口通信，发送端 TX 要接对方的接收端 RX。到了第 13 章，测距板上的 SDA 却要接开发板上的 SDA。怎么一组要交叉接，另一组又要同名相接？

先把供电和地单独圈出来。比如测距板的 I2C 常被称为「两线」接口，实际要接四根跳线。两根传信号，另外两根是电源和地。剩下的信号线怎么接、怎样从线上读出一条消息，要看双方约定的通信规则，也就是**协议**。读协议时，先找四个问题的答案。

1. **每次传几位？** 串行接口把各位按时间排开。并行接口用多根数据线在同一时刻传递多位。光看线数无法断定哪种更快。
2. **什么时候读？** UART 的两端预先约好一位有多长，靠起始位对齐。I2C 和常见 SPI 则有单独的时钟线。
3. **两个方向能否同时发？** 只能单向传输叫单工。两边轮流用同一条通路叫半双工。收发各有独立通路、能同时传输叫全双工。
4. **这一条消息发给谁？** 两个 UART 接口可以直接点对点通信。多个 I2C 设备共享线路，用地址区分。常见 SPI 接法给每个设备单独一根片选线。

再看开头那两组接线。TX、RX 说的是这个引脚在自己板上负责发还是收，所以要把一边的 TX 接到另一边的 RX。SDA 说的是两边共用的那条数据线，双方都能在规定时刻把它拉低。把这根线画成第 5 章那两只并联的开关，接法就容易记了。

## 7.2 UART：用时间排 0 和 1

先把上一章的一行字缩短成一个字母 A。经典 ESP32 板上负责串口收发的电路叫 **UART**。它把表示 A 的一个字节拆成 8 个 0 或 1，按约好的节奏逐个发出去。每个 0 或 1 占一段等长的时间。加上标明开头和结尾的信号，这一整段就叫一**帧**。

最常用的格式写作 **8N1**。8 指 8 个数据位，N 表示没有额外的奇偶校验位，最后的 1 指一个停止位。还有一个每帧都有的起始位，名字里没写出来。

读图时从左往右走。空闲时线路为高，突然从高变低的那一刻叫**下降沿**。从这里开始数，先用一格低电平表示起始，接下来的八格才是数据，最末一格高电平表示停止。即使中途电压一直没变，时间也在往前走。

<figure class="fig fig-pair-fig" id="scene-uart">
<div class="pair">
<div class="pair-pane abstract">
<span class="pair-tag">抽象电路图</span>
<svg viewBox="0 0 660 212" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="UART 发送字符 A 的帧波形">
  <text x="40" y="52" class="sml acc">空闲：高</text>
  <g stroke="#ddd6c8" stroke-width="1">
    <line x1="110" y1="44" x2="110" y2="160"/><line x1="154" y1="44" x2="154" y2="160"/><line x1="198" y1="44" x2="198" y2="160"/>
    <line x1="242" y1="44" x2="242" y2="160"/><line x1="286" y1="44" x2="286" y2="160"/><line x1="330" y1="44" x2="330" y2="160"/>
    <line x1="374" y1="44" x2="374" y2="160"/><line x1="418" y1="44" x2="418" y2="160"/><line x1="462" y1="44" x2="462" y2="160"/>
    <line x1="506" y1="44" x2="506" y2="160"/><line x1="550" y1="44" x2="550" y2="160"/>
  </g>
  <polyline points="40,70 110,70 110,130 154,130 154,70 198,70 198,130 418,130 418,70 462,70 462,130 506,130 506,70 612,70" fill="none" stroke="#0c5563" stroke-width="2.4"/>
  <text x="132" y="116" text-anchor="middle" class="tiny wrn">起始 0</text>
  <text x="176" y="100" text-anchor="middle" class="tiny">d0=1</text>
  <text x="220" y="100" text-anchor="middle" class="tiny">d1=0</text>
  <text x="264" y="100" text-anchor="middle" class="tiny">d2=0</text>
  <text x="308" y="100" text-anchor="middle" class="tiny">d3=0</text>
  <text x="352" y="100" text-anchor="middle" class="tiny">d4=0</text>
  <text x="396" y="100" text-anchor="middle" class="tiny">d5=0</text>
  <text x="440" y="100" text-anchor="middle" class="tiny">d6=1</text>
  <text x="484" y="100" text-anchor="middle" class="tiny">d7=0</text>
  <text x="528" y="100" text-anchor="middle" class="tiny">停止 1</text>
  <text x="132" y="152" text-anchor="middle" class="tiny mut">起始</text>
  <text x="176" y="152" text-anchor="middle" class="tiny mut">bit0</text>
  <text x="220" y="152" text-anchor="middle" class="tiny mut">bit1</text>
  <text x="264" y="152" text-anchor="middle" class="tiny mut">bit2</text>
  <text x="308" y="152" text-anchor="middle" class="tiny mut">bit3</text>
  <text x="352" y="152" text-anchor="middle" class="tiny mut">bit4</text>
  <text x="396" y="152" text-anchor="middle" class="tiny mut">bit5</text>
  <text x="440" y="152" text-anchor="middle" class="tiny mut">bit6</text>
  <text x="484" y="152" text-anchor="middle" class="tiny mut">bit7</text>
  <text x="528" y="152" text-anchor="middle" class="tiny mut">停止位</text>
  <text x="40" y="186" class="sml mut">字符 'A' = 0x41 = 二进制 0100 0001，低位先发 → 1 0 0 0 0 0 1 0；115200 bps 时每位约 8.68 µs</text>
</svg>
</div>
<div class="pair-pane concrete">
<span class="pair-tag">形象对照图</span>
<svg viewBox="0 0 660 212" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="形象对照：两个人按节拍举牌传比特，演示 UART 帧的起始位、8 个数据位与停止位"><line x1="20" y1="178" x2="640" y2="178" stroke="#151515" stroke-width="1.8"/><path d="M62 178 L64 132 Q 66 120 84 120 L96 120 Q 114 120 116 132 L118 178 Z" fill="#e9f0ee" stroke="#0c5563" stroke-width="1.8"/><circle cx="90" cy="96" r="17" fill="#fbfaf6" stroke="#0c5563" stroke-width="1.8"/><path d="M110 102 L140 90 L140 114 L110 106 Z" fill="#0c5563" stroke="#0c5563" stroke-width="1.4" stroke-linejoin="round"/><text x="90" y="194" class="sml lb" text-anchor="middle">甲：发送方 TX</text><path d="M548 178 L550 132 Q 552 120 570 120 L582 120 Q 600 120 602 132 L604 178 Z" fill="#f4ead6" stroke="#8a6508" stroke-width="1.8"/><circle cx="576" cy="96" r="17" fill="#fbfaf6" stroke="#8a6508" stroke-width="1.8"/><rect x="542" y="100" width="12" height="22" rx="2" fill="#151515" stroke="#151515" stroke-width="0"/><line x1="548" y1="111" x2="540" y2="106" stroke="#151515" stroke-width="1.6"/><text x="576" y="194" class="sml lb" text-anchor="middle">乙：接收方 RX</text><path d="M28 32 Q 28 24 36 24 L172 24 Q 180 24 180 32 L180 58 Q 180 66 172 66 L104 66 L86 78 L90 66 L36 66 Q 28 66 28 58 Z" fill="#fbfaf6" stroke="#0c5563" stroke-width="1.4"/><text x="104" y="51" class="sml lb" text-anchor="middle" fill="#0c5563">预备 —— 开始！</text><path d="M556 32 Q 556 24 564 24 L636 24 Q 644 24 644 32 L644 58 Q 644 66 636 66 L564 66 Q 556 66 556 58 Z" fill="#fbfaf6" stroke="#2f5a37" stroke-width="1.4"/><text x="600" y="51" text-anchor="middle" class="sml lb" fill="#2f5a37">0x41 = A ✓</text><text x="360" y="80" class="sml mut" text-anchor="middle">一张牌 = 一个比特的时间，从低位（LSB）开始举</text><rect x="206" y="92" width="26" height="30" rx="3" fill="#dcebea" stroke="#0c5563" stroke-width="1.5"/><text x="219.0" y="112" text-anchor="middle" class="sml lb" fill="#0c5563">起</text><rect x="236" y="86" width="26" height="30" rx="3" fill="#0c5563" stroke="#0c5563" stroke-width="1.5"/><text x="249.0" y="106" text-anchor="middle" class="sml lb" fill="#fbfaf6">1</text><rect x="266" y="98" width="26" height="30" rx="3" fill="#fbfaf6" stroke="#6f6a5f" stroke-width="1.5"/><text x="279.0" y="118" text-anchor="middle" class="sml lb" fill="#6f6a5f">0</text><rect x="296" y="98" width="26" height="30" rx="3" fill="#fbfaf6" stroke="#6f6a5f" stroke-width="1.5"/><text x="309.0" y="118" text-anchor="middle" class="sml lb" fill="#6f6a5f">0</text><rect x="326" y="98" width="26" height="30" rx="3" fill="#fbfaf6" stroke="#6f6a5f" stroke-width="1.5"/><text x="339.0" y="118" text-anchor="middle" class="sml lb" fill="#6f6a5f">0</text><rect x="356" y="98" width="26" height="30" rx="3" fill="#fbfaf6" stroke="#6f6a5f" stroke-width="1.5"/><text x="369.0" y="118" text-anchor="middle" class="sml lb" fill="#6f6a5f">0</text><rect x="386" y="98" width="26" height="30" rx="3" fill="#fbfaf6" stroke="#6f6a5f" stroke-width="1.5"/><text x="399.0" y="118" text-anchor="middle" class="sml lb" fill="#6f6a5f">0</text><rect x="416" y="86" width="26" height="30" rx="3" fill="#0c5563" stroke="#0c5563" stroke-width="1.5"/><text x="429.0" y="106" text-anchor="middle" class="sml lb" fill="#fbfaf6">1</text><rect x="446" y="98" width="26" height="30" rx="3" fill="#fbfaf6" stroke="#6f6a5f" stroke-width="1.5"/><text x="459.0" y="118" text-anchor="middle" class="sml lb" fill="#6f6a5f">0</text><rect x="476" y="86" width="26" height="30" rx="3" fill="#0c5563" stroke="#0c5563" stroke-width="1.5"/><text x="489.0" y="106" text-anchor="middle" class="sml lb" fill="#fbfaf6">停</text><rect x="0" y="82" width="2.8" height="50" rx="1.4" fill="#0c5563" opacity="0.55" class="anim-sweep"/><text x="219.0" y="140" class="tiny mut" text-anchor="middle">起始位</text><text x="489.0" y="140" class="tiny mut" text-anchor="middle">停止位</text><text x="356" y="140" class="tiny lb" text-anchor="middle">8 个数据位</text><text x="356" y="153" class="tiny mut" text-anchor="middle">0x41 = 0100 0001（低位先发）</text><text x="360" y="170" class="tiny mut" text-anchor="middle">拍子 = 波特率：9600 时一拍 ≈ 104 µs；两边时钟偏差过大 → 出现乱码</text></svg>
</div>
<!--scene:uart-->
</div>
<figcaption>实拍里先找发送端的 TX。再切到「抽象图」，从起始位的下降沿开始，按每一位占用的时间读出字母 A。</figcaption>
</figure>

:::sw 在纸上解码一帧
把起始位的左边界当作零点，给波形盖上一张等宽方格纸。每一格画多宽？还记得串口监视器里选的 115200 吗？在这种 UART 接法里，每格用高或低表示一位，波特率选 115200，就表示每秒传 115200 位（bps）。每格占用的时间是 `T = 1 / 115200 秒 ≈ 8.68 µs`。读每格中间的电平，避开可能正在变化的边界。

1. 走到 0.5T，确认起始位为低。再向右走一格，到 1.5T，才读到第一个数据位 d0。
2. 每次向右走一格，直到 8.5T 读完 d7。最后在 9.5T 检查停止位是否为高。
3. 数据位从**最低位**开始发送。按时间顺序，在 d0 到 d7 下方依次写上 `1、2、4、8、16、32、64、128`。哪一格是高，就把下面的数加进来。

图中只有 d0 和 d6 为高，结果是 `1 + 64 = 65`。按 ASCII 字符表查 65，正是大写 A。如果写成平常的二进制数，高位要放左边，写作 `01000001`。回头看 d1 到 d5，电压一直没变，但从方格纸上能数出整整五个 0。
:::

### 自己解第二帧

再来一帧。这次读到的数据是 `0 1 0 0 0 0 1 0`。先拿上面的八个数对一遍，再看结果。

高电平在 d1 和 d6，相加得到 `2 + 64 = 66`，十六进制写成 `0x42`，也就是字符 B。如果想把这个字母发给同伴，在程序里写 `Serial.print(66)`，他就会收到 B 吗？

在[逐位解码实验](#lab)里把「字节值」调到 66，拖动「采样时隙」。第 1 格是起始位，所以 d1 和 d6 分别在第 3、8 格。再把波特率从 115200 改成 9600，注意看「整帧」的时间。波形看着没变，因为横轴画的是格数，每格占用的时间却变成了原先的 12 倍。

**接收端说「我看到了两个 6」。** 先别换波特率，把实验里的「字节值」改成 54。你会看到 `0x36`。这就是字符 6 的 ASCII 编码。对照 [Arduino 的打印说明](https://docs.arduino.cc/language-reference/en/functions/communication/serial/print/)和[换行规则](https://docs.arduino.cc/language-reference/en/functions/communication/serial/println/)，再算算下面三种写法各要走几帧。

| 发送语句 | 线路上的字节，十六进制 | 文本终端显示什么 |
|---|---|---|
| `Serial.write(66)` | `42` | B |
| `Serial.print(66)` | `36 36` | 66 |
| `Serial.println(66)` | `36 36 0D 0A` | 66，随后回车、换行 |

数一数中间那列，三种写法分别要走 1 帧、2 帧和 4 帧。最后一行的回车和换行也各占一帧。按 115200 bps、8N1 连续发送，光这一行就要 `4 × 10 × 8.68 µs ≈ 347 µs`。

如果双方说好「一个字节记一次测量」，发送端却用了第二种写法，接收端可能会记成两次 54。两边都没丢数据，数值却错了。遇到这种情况，把发送端实际发出的字节和接收端期望的字节并排写下来，看看从哪一格开始对不上。

要是两端给一格定的宽度略有不同呢？第一格中心也许只偏了一点，越往后就偏得越多。算到最后一位时，从起始沿开始数经过了多少格，再乘上每格的时间偏差。

- **交叉接**。非隔离的逻辑电平 UART，TX 接对方的 RX，RX 接对方的 TX，两端共地。先查双方电平。标着 TTL 的模块也可能输出 5 V。
- **接口不同**。RS-232 使用不同电压和极性，需要匹配的收发器，不能直接接 GPIO。RS-485 则用差分传输。
- **半双工单线**。发送方说完后要释放线路再等回应。使用支持三态切换的接口或专用适配器，切勿直接并联两个推挽 TX。
- USB 转串口芯片（CH340、CP2102 等）负责在 USB 与 UART 之间转换，电脑上的串口监视器负责显示和发送字节。

想亲自看一次解码出错的样子，打开[逻辑分析仪](instruments.html#logic)，发送端留在 9600，解码器调到 19200。橙点有没有落在每一位的中间？等能解释为什么字符错了，再回到这里。

## 7.3 I2C：两根线挂一串设备

刚才读 UART 时，我们自己算出每一格有多宽。换成 I2C，旁边就有一根专门打节拍的时钟线 **SCL**，数着它的脉冲去读数据线 **SDA** 就行。这里用的普通 I2C 接法，两根线都靠[开漏和上拉电阻](ch5.html#ch5-3)工作。

拿[第 13 章的测距板](ch13.html#ch13-2)举例，ESP32 发起请求，叫**主机**。同一对线上可以接好几块板，主机先发一串数字来点名。这串数字就是**设备地址**。测距板听到自己的地址，才会回答。

看下面的波形，先在时钟线上数九个脉冲。前八个脉冲传一个字节。第九个脉冲有个特别之处，刚才发送的那一方松开 SDA，换接收方来决定这条线是高还是低。接收方拉低，就表示「收到了」，这叫应答，缩写 **ACK**。

<figure class="fig">
<svg viewBox="0 0 660 402" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="I2C 写入的地址字节为 01010010，第九拍 SDA 仍为低，设备应答。下方给出起止条件。">
  <rect x="70" y="46" width="34" height="34" fill="#0c5563"/>
  <text x="87" y="68" text-anchor="middle" class="sml wht lb">S</text>
  <rect x="108" y="46" width="146" height="34" fill="#e9f0ee" stroke="#0c5563"/>
  <text x="181" y="68" text-anchor="middle" class="sml">7 位地址 0x29</text>
  <rect x="258" y="46" width="44" height="34" fill="#fff" stroke="#151515"/>
  <text x="280" y="68" text-anchor="middle" class="sml">写 0</text>
  <rect x="306" y="46" width="44" height="34" fill="#fff" stroke="#151515"/>
  <text x="328" y="68" text-anchor="middle" class="sml">ACK</text>
  <rect x="354" y="46" width="128" height="34" fill="#fff" stroke="#151515"/>
  <text x="418" y="68" text-anchor="middle" class="sml">数据字节 1</text>
  <rect x="486" y="46" width="44" height="34" fill="#fff" stroke="#151515"/>
  <text x="508" y="68" text-anchor="middle" class="sml">ACK</text>
  <rect x="534" y="46" width="36" height="34" fill="#151515"/>
  <text x="552" y="68" text-anchor="middle" class="sml wht lb">P</text>
  <text x="70" y="36" class="tiny acc">START</text>
  <text x="181" y="36" text-anchor="middle" class="tiny mut">主机发地址</text>
  <text x="418" y="36" text-anchor="middle" class="tiny mut">主机写一字节</text>
  <text x="552" y="36" text-anchor="end" class="tiny acc">STOP</text>
  <text x="330" y="100" text-anchor="middle" class="tiny mut">放大第一个字节和应答位</text>
  <rect x="540" y="116" width="60" height="148" fill="#f4ead6"/>
  <g class="tiny mut" text-anchor="middle">
    <text x="90" y="132">1</text>
    <text x="150" y="132">2</text>
    <text x="210" y="132">3</text>
    <text x="270" y="132">4</text>
    <text x="330" y="132">5</text>
    <text x="390" y="132">6</text>
    <text x="450" y="132">7</text>
    <text x="510" y="132">8</text>
    <text x="570" y="132">第 9 拍</text>
  </g>
  <path d="M90 140V240 M150 140V240 M210 140V240 M270 140V240 M330 140V240 M390 140V240 M450 140V240 M510 140V240 M570 140V240" stroke="#8a8578" stroke-dasharray="3 4" fill="none"/>
  <text x="14" y="168" class="sml lb">SCL</text>
  <text x="14" y="222" class="sml lb">SDA</text>
  <path d="M60 180H75V152H105V180H135V152H165V180H195V152H225V180H255V152H285V180H315V152H345V180H375V152H405V180H435V152H465V180H495V152H525V180H555V152H585V180H600" fill="none" stroke="#151515" stroke-width="2"/>
  <path d="M60 230H120V204H180V230H240V204H300V230H420V204H480V230H600" fill="none" stroke="#0c5563" stroke-width="2.4"/>
  <g class="sml lb" text-anchor="middle">
    <text x="90" y="254">0</text>
    <text x="150" y="254">1</text>
    <text x="210" y="254">0</text>
    <text x="270" y="254">1</text>
    <text x="330" y="254">0</text>
    <text x="390" y="254">0</text>
    <text x="450" y="254">1</text>
    <text x="510" y="254">0</text>
    <text x="570" y="254">ACK</text>
  </g>
  <line x1="40" y1="301" x2="300" y2="301" stroke="#d9d5cc" stroke-width="1"/>
  <line x1="330" y1="301" x2="630" y2="301" stroke="#d9d5cc" stroke-width="1"/>
  <text x="46" y="289" class="tiny lb">起始条件（S）</text>
  <polyline points="50,315 180,315 180,335 260,335" fill="none" stroke="#8a8578" stroke-width="1.6"/>
  <polyline points="50,353 100,353 100,371 260,371" fill="none" stroke="#0c5563" stroke-width="2"/>
  <text x="290" y="323" class="tiny mut">SCL</text>
  <text x="290" y="365" class="tiny mut">SDA</text>
  <text x="46" y="393" class="tiny mut">SCL 保持高，SDA 下降 = 开始</text>
  <text x="366" y="289" class="tiny lb">停止条件（P）</text>
  <polyline points="370,335 445,335 445,315 590,315" fill="none" stroke="#8a8578" stroke-width="1.6"/>
  <polyline points="370,371 510,371 510,353 590,353" fill="none" stroke="#0c5563" stroke-width="2"/>
  <text x="600" y="323" class="tiny mut">SCL</text>
  <text x="600" y="365" class="tiny mut">SDA</text>
  <text x="366" y="393" class="tiny mut">SCL 保持高，SDA 上升 = 结束</text>
</svg>
<figcaption>上面是一笔写入的全貌，中间只放大前九拍。虚线对准 SCL 为高的中间位置，顺着它往下读 SDA。传数据时 SDA 趁 SCL 为低时改变。下方两幅图里，SDA 在 SCL 为高时跳变，分别表示起始和停止。</figcaption>
</figure>

拿纸挡住波形下面的数字。先数第 1 到第 7 拍，得到 `0 1 0 1 0 0 1`。刚才 UART 先送最低位，**I2C 先送最高位**。这次从左往右把权重写成 `64、32、16、8、4、2、1`。把为高的三格加起来，`32 + 8 + 1 = 41`，写成十六进制就是 `0x29`。第 8 拍是 0，表示写。第 9 拍也是 0，却表示接收方应答了。两拍之间 SDA 一直低，看不出换过人，得靠数时钟才知道现在轮到谁。

:::tip 设备地址是 0x29，为什么还能看到 0x52 和 0x53
把两件事写在一起，就要多一位。前 7 位回答「找谁」，最后 1 位回答「写还是读」，0 表示写，1 表示读。把地址 `0x29` 左移一位，给最后这一位腾地方，就得到写地址字节 `0x52`。把末位改成 1，就得到读地址字节 `0x53`。程序里的 `Wire` 库会帮你组合，所以两个方向都只填 `0x29`。

逻辑分析仪把线上每次高低变化记下来，再按协议还原成字节，这就叫抓包。假设抓到下面这段记录。数值都用十六进制，器件用一个字节选择寄存器。这里用的是教学示例，别把它当成测距板的真实读数。

> `S 52 A 10 A Sr 53 A 7B N P`

| 按时间读 | 谁发了什么 | 谁来应答 |
|---|---|---|
| `S 52 A` | 主机发出起始条件，告诉地址 0x29 的设备「我要写」 | 设备拉低 SDA，记作 A |
| `10 A` | 主机写入要读的寄存器编号 0x10 | 设备应答 |
| `Sr 53 A` | 主机再次发起始条件，这回改成「我要读」 | 设备应答 |
| `7B N P` | 设备送回寄存器里的数据 0x7B | 主机不再拉低 SDA，记作 N，然后发停止条件 P |

为什么读一个数，开头却要写？先告诉设备「我要看哪一项」，再让它把那一项交出来。这里的 `0x29` 选设备，`0x10` 选设备内部的位置，`0x7B` 才是读回的数据。
:::

第九拍没有人拉低 SDA，就叫 **NACK**。在上例最后一行，这是主机告诉设备「已经读够了」。若第一行就收到 NACK，则表示这个地址没有得到应答，要查接线、供电和地址。看到 NACK 先找它跟在哪个字节后面。对照 [NXP 规范第 3.1 节](https://www.nxp.com/docs/en/user-guide/UM10204.pdf#page=10)的图 6，还可以找到下一组时钟从哪里开始。

准备把模块接上板子时，还有三件事值得先查。

- **两块板地址相同**。点名一次，两块都可能应答，主机看不出有几块。想独立读取两块 VL53L0X，要用 XSHUT 让它们逐个启动、逐个分配地址，见[第 13 章](ch13.html)。
- **线松开后升得很慢**。SDA 和 SCL 各自需要上拉。先核对模块自带的阻值和上拉电压，再看[第 5 章的计算](ch5.html#ch5-2)。标准模式最高 100 kHz，快速模式最高 400 kHz。高速模式还可达 3.4 MHz，需要两端都支持。提速后留给上升沿的时间更少。
- **某一拍特别长**。有些设备会暂时把 SCL 保持在低电平，请主机多等一会儿，叫时钟拉伸。主机和驱动要支持这种行为，程序也要设超时，避免无限等待。

### 一次读寄存器要多久

上面的例子分成四组，每组有 8 位和 1 个应答时钟。算上地址和寄存器索引，拿到一个字节就用了 `4 × 9 = 36` 个时钟。100 kHz 下一个时钟周期是 10 µs，单算这部分已经要 360 µs。起止条件、设备等待和软件开销还要另算。如果程序要求每 100 µs 取得一次读数，先算这笔时间，再考虑改代码。完整时序见 [NXP I2C 总线规范](https://www.nxp.com/docs/en/user-guide/UM10204.pdf)。

## 7.4 SPI：片选决定谁应答，时钟决定何时读取

换成常见的四线 SPI，主机想找谁说话，就把通往那块板的 **CS**（片选）拉低。主机在 **SCLK** 上发时钟，**MOSI** 把数据从主机送出去，**MISO** 把数据送回来。每走一个时钟周期，两个方向都能各传一位，这叫全双工。

<figure class="fig">
<svg viewBox="0 0 660 214" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="SPI 四线连接示意">
  <defs><marker id="ah7" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#151515"/></marker></defs>
  <rect x="40" y="52" width="140" height="138" rx="4" fill="#e9f0ee" stroke="#0c5563" stroke-width="1.4"/>
  <text x="110" y="108" text-anchor="middle" class="sml lb">主设备（MCU）</text>
  <text x="110" y="124" text-anchor="middle" class="tiny mut">产生时钟、选片</text>
  <rect x="470" y="52" width="150" height="138" rx="4" fill="#fff" stroke="#151515" stroke-width="1.4"/>
  <text x="545" y="108" text-anchor="middle" class="sml lb">从设备</text>
  <text x="545" y="124" text-anchor="middle" class="tiny mut">Flash · 屏幕 · ADC</text>
  <line x1="180" y1="74" x2="464" y2="74" stroke="#151515" stroke-width="1.5" marker-end="url(#ah7)"/>
  <text x="322" y="66" text-anchor="middle" class="sml acc">SCLK　时钟</text>
  <line x1="180" y1="104" x2="464" y2="104" stroke="#151515" stroke-width="1.5" marker-end="url(#ah7)"/>
  <text x="322" y="96" text-anchor="middle" class="sml">MOSI　主 → 从</text>
  <line x1="466" y1="134" x2="182" y2="134" stroke="#151515" stroke-width="1.5" marker-end="url(#ah7)"/>
  <text x="322" y="156" text-anchor="middle" class="sml">MISO　从 → 主　（同时收发）</text>
  <line x1="180" y1="180" x2="464" y2="180" stroke="#151515" stroke-width="1.5" marker-end="url(#ah7)"/>
  <text x="322" y="198" text-anchor="middle" class="sml">CS　低电平选中设备</text>
</svg>
<figcaption>这组四线 SPI 可以同时收发。沿箭头看，只有 MISO 指回主机。按这种接法再加一块设备，需要再给它一根片选线。</figcaption>
</figure>

假设手册规定先发 1 字节命令，再读 2 字节结果。在纸上画三格，每格代表 8 个时钟。对照上面的连线图，给每格写两行，上面记 MOSI，下面记 MISO。下面的器件不需要额外等待，整个过程保持 CS 有效。

| 时钟 | 主机在 MOSI 发什么 | 主机在 MISO 收什么 |
|---|---|---|
| 1–8 | 命令 | 此例中忽略 |
| 9–16 | 占位字节 | 结果的第一个字节 |
| 17–24 | 占位字节 | 结果的第二个字节 |

读数据时为什么还要发东西？这类控制器在发送时才产生时钟。只发了命令就停下，后面 16 个时钟没了，设备也就没机会把结果送出来。至于占位字节填什么、要不要额外等几个周期、何时释放 CS，都要查器件手册。

拿一段模拟记录练练。主机发出 `A1 00 00`，同一时间收到 `FF 12 34`。划掉命令期间收到的 `FF`，剩下的才是 `12 34`。

如果这次只收到 `FF 12` 呢？先数 CS 拉低期间的时钟。若只有 16 拍，把手指盖在表格最后一行上，就知道少了什么。第 17 到 24 拍没发出去，设备还没机会送回 `34`。这时要让主机在 CS 仍然有效时补足第三个字节的时钟，光改程序读取的位置找不回这个数。

**SPI 没有统一的应答位。** 程序返回成功，可能仅表示控制器把时钟发完了。若器件有只读的型号寄存器，可以先读它，再和手册对照。若总是 `0xFF`，先查 CS 是否真的有效、MISO 是否有人驱动，再检查时序。

读时序图要看 CPOL 和 CPHA。前者决定时钟空闲时的电平，后者决定在第一个还是第二个边沿采样。模式 0 空闲为低，第一个上升沿采样。模式 3 空闲为高，第二个边沿也是上升沿。只知道「上升沿采样」还不足以选模式。四种波形可对照 [ADI 的 SPI 接口图解](https://www.analog.com/en/resources/analog-dialogue/articles/introduction-to-spi-interface.html)。

## 7.5 RS-485 与 CAN：差分、抗干扰、多主

前面几种板上接法，量信号时都把黑表笔接在 GND，读的是一根线相对地的电压，这叫**单端**。线拉得很长，或旁边有电机在转，两端的地电位差和线路上的干扰都可能让接收端读错。

**差分**接收器看的是两根线之间的电压差。假设某一刻两根线分别是 3 V 和 2 V，相差 1 V。若两根线同时受到相同的干扰，都升高 0.3 V，算出来仍是 `3.3 − 2.3 = 1 V`。这种两边一起变的干扰叫**共模噪声**。接收器能承受的共模电压仍有范围，高低对应的逻辑含义和 A、B 的命名也要查具体器件。

- **RS-485** 规定电气接口，常在两线半双工总线上传 UART 帧。设备地址由上层协议规定。长线要按电缆特性阻抗在总线两端匹配，常见值为 120 Ω。
- **CAN** 总线上的多个节点都能发起通信。两个节点同时发送时，还会监测总线电平。发出隐性位却读到显性位的一方在仲裁中让出总线。对帧格式相同、标识符不同的两条标准数据帧，标识符数值较小的优先。这里的标识符用来区分消息，由上层约定它代表什么。可对照 [TI 的 CAN 总线入门](https://www.ti.com/lit/an/sloa101b/sloa101b.pdf)。

两个接口都需要匹配的收发器。不要把开发板上的普通 GPIO 直接接到 RS-485 的 A、B 或 CAN 的 CANH、CANL。

## 7.6 USB：枚举与端点

把经典 ESP32 开发板插到电脑上，电脑会先弄清接进来的是什么设备。这个识别和配置的过程叫**枚举**。电脑是主机，它向板上的 USB 转串口芯片读取描述符，了解厂商、产品和支持的功能，再加载相应驱动。即使叫「中断传输」，USB 2.0 也是由主机安排轮询。

- 先认 USB 2.0 常见的四根线。VBUS 和 GND 负责供电，D+ 和 D− 负责传数据。USB-C 接口还有 CC 引脚，参与方向检测和供电协商。
- 再看电脑识别出了什么。比如 HID 常见于键盘和鼠标，U 盘通常属于大容量存储类，一些虚拟串口使用 CDC。
- 端点是 USB 设备内部供主机交换数据的逻辑通道。本书这块经典 ESP32 开发板通过板上的转换芯片把 USB 数据送给芯片的 UART。电脑能列出串口，说明转接部分已被识别，主控上的程序是否运行还需另查。
- 插头形状不能保证供电能力或数据能力。USB-C 接口能否用更高电压，取决于电源、线缆与设备支持的协议和协商结果。

## 7.7 一表对比与排查顺序

同一对线允许跑多快、多远，取决于收发器、电缆、终端和布线。表中的速度与距离仅帮助辨认常见应用，不能把同一行的两项最大值拼成一项设计要求。除 USB 外，线数只计典型接法中的信号线。

Table: 常见有线协议对比

| 协议 | 线数 | 双工 | 典型速率 | 拓扑 / 寻址 | 距离 | 典型用途 |
|---|---|---|---|---|---|---|
| UART | 2（TX/RX） | 全双工 | 9.6 kbps–1 Mbps | 点对点，无地址 | 板内或短距离 | 调试、GPS、蓝牙、舵机 |
| I2C | 2（SDA/SCL） | 半双工 | 100 / 400 kHz | 总线，7 位地址 | 几十厘米 | 传感器、OLED、EEPROM |
| SPI | 4 | 全双工 | 1–50 MHz | 一主多从，CS 片选 | 板内/短排线 | Flash、LCD、高速 ADC |
| RS-485 | 2 差分 | 半双工 | 数十 kbps–数十 Mbps | 多点，寻址由上层规定 | 可达 1200 m | 工业、长线、Modbus |
| 经典 CAN | 2 差分 | 半双工（仲裁） | ≤ 1 Mbps | 多主，消息 ID | 几十米（高速）/更长（低速） | 汽车、机器人关节总线 |
| USB | 4（含电源） | USB 2.0 半双工 | USB 2.0 全速 12、高速 480 Mbps | 主机-设备，端点 | ≤ 几米 | 电脑外设、烧录、供电 |

:::pit 地址扫不到，先别换库
断电检查 GND、SDA、SCL 同名相接，并核对模块供电与上拉电压。确认后上电，用电压档量供电和空闲总线，两根信号应接近上拉电压。持续低电平时先断电检查短接和接线。若空闲正常，确认时钟和地址格式，再查复位脚。第 13 章的载板上，XSHUT 已有上拉，不能想当然地往它灌 5 V。
:::

:::lab 动手实验 · 只扫描一块已知的测距模块
<div id="scan-demo"></div>

没拿到板子也可以先做[一次扫描记录检查](https://esp.2winter.com/?tool=scan#13)。试着删掉最后一行 `count=1`，看到地址应答和扫完整条总线是两件事。拿到实物再对着下面的程序核对。

这次先不量距离。主机点到 0x29 时，线上会有设备应答吗？准备经典 ESP32 DevKitC V4、Arduino-ESP32 3.x 和一块 [Pololu #2490 VL53L0X](https://www.pololu.com/product/2490)。**不要在装有未知设备的总线上运行扫描**，某些器件会把探测当成命令。

1. 断电，移除其他外设。对照[第 13 章的四根跳线](ch13.html#ch13-2)，接好 `GND → GND`、`3V3 → VIN`、`GPIO21 → SDA`、`GPIO22 → SCL`，其余脚不接。
2. 从模块往回查。SCL 应该回到 22，SDA 回到 21。特别看一眼 VIN，这块板的主机侧上拉接 VIN，接到 5 V 会把两根信号线也拉向 5 V。确认接的是 3V3，再接 USB。
3. 按[第 11 章的上传步骤](ch11.html#ch11-5)，把下面的代码单独保存为 `i2c_scan.ino` 并上传。程序会从地址 `0x08` 问到 `0x77`，每找到一个有应答的地址就打印一行。

```cpp title="i2c_scan.ino"
#include <Wire.h>

void setup() {
  Serial.begin(115200);
  delay(500);
  if (!Wire.begin(21, 22, 100000)) {
    Serial.println("I2C init failed");
    return;
  }
  Wire.setTimeOut(50);
  int found = 0;
  for (uint8_t addr = 0x08; addr <= 0x77; ++addr) {
    Wire.beginTransmission(addr);
    uint8_t status = Wire.endTransmission();
    if (status == 0) {
      Serial.printf("found 0x%02X\n", unsigned(addr));
      ++found;
    } else if (status != 2) {
      Serial.printf("check bus: status=%u\n", unsigned(status));
      return;
    }
  }
  Serial.printf("count=%d\n", found);
}
void loop() {}
```

打开串口监视器，选 115200，按一下板上的 EN 键。扫描放在 `setup()` 里，`loop()` 是空的，所以开机只扫一遍。想再看一遍，按 EN 就行。记下所有 `found` 行，再看最后一行。

| 串口显示 | 已经知道什么 | 接下来做什么 |
|---|---|---|
| `found 0x29`，接着是 `count=1` | 找到一个会应答的地址 | 去[读第一条距离](ch13.html#ch13-3)，核对状态和实际距离 |
| `count=1`，但地址不对 | 扫完了，有一个地址应答，和这块板的预期不符 | 断电，核对模块型号和实际接上的设备 |
| `count=0` | 扫描结束，没有地址应答 | 断电，按上面的方法逐根核对四条线 |
| `I2C init failed` | 本机接口没初始化成功，还没开始扫描 | 先核对所选板型和引脚 |
| `check bus` 后面跟着数字 | 扫描中途遇到异常，已经停下 | 记下数字，查供电、空闲电压和所用库的返回码 |

如果先看到 `found 0x29`，最后却是 `check bus`，说明 0x29 曾经应答，整轮还没扫完。若一行也没看到，先查端口和速率，再按 EN。空白窗口和 `count=0` 是两种情况。

`count` 只统计应答的地址数。看到 1，仍然无法证明型号对不对、距离准不准，或有几块板共用这个地址。引脚与频率参数见 [Arduino-ESP32 I2C 接口说明](https://docs.espressif.com/projects/arduino-esp32/en/latest/libraries/i2c.html)。
:::

## 本章小结

- 先查接口电压。UART 看收发方向、位宽与帧格式，I2C 看空闲电压、目标地址和第九个时钟上的应答，SPI 看片选、时钟模式和返回内容。
- 抓到字节后，还要核对内容。连上 USB 不等于程序已经启动，I2C 地址有应答也不代表传感器已经量到了距离。
- 估算吞吐量时，把每个字节之外的起始、停止、地址、应答和等待时间也算进去。

**练习 7-1**　在 115200 bps、8N1 下，发送 1 个字节需要多少微秒？理论最高每秒多少个字节？若收发相对偏差为 3%，假设起始沿同步理想、无抖动且在位中心采样，第 8 个数据位还能采对吗？（参考答案见附录 C。）
