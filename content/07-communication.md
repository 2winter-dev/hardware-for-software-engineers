<!--meta
part: II
num: 7
title: 通信：芯片之间的语言
subtitle: UART、I2C、SPI、CAN 与 USB
lead: 对软件工程师来说，这是全书最熟的一章——偏移只在物理层：这里没有 socket，没有 HTTP，只有电平和时间。帧格式就是 wire format，寻址就是路由，ACK 就是确认；读懂时序图，和读一份 RFC 是同一件事。
goals: 分清串行/并行、异步/同步、全双工/半双工、点对点/总线 | 读懂 UART 帧、I2C 帧、SPI 四线，知道各自的上拉、地址、片选与典型速率 | 知道 RS-485 / CAN 为什么用差分线，以及 USB 枚举在干什么 | 遇到「读不到设备」能按固定顺序排查：共地→接线→上拉→地址→时钟
seo_title: 芯片通信协议对比与 UART 波形解码
description: 拖动采样光标，逐位读出一帧 UART 8N1 数据。比较 I2C 寻址与 SPI 片选的区别，借助 ESP32 扫描程序排查设备没有应答的原因。
-->

## 7.1 四个分类维度

在认具体协议之前，先把它们放在同一张坐标系里：

- **串行 vs 并行**：一根线一位一位发，还是多根线同时发。串行线少、便宜、距离长；并行（老式并口、内存总线）快但线多、易受干扰。
- **异步 vs 同步**：UART 没有时钟线，靠双方事先约定波特率；I2C、SPI 有一根时钟线，由主机打节拍。
- **单工 / 半双工 / 全双工**：只能单向（广播）/ 双方轮流说（对讲机）/ 双方同时说（电话）。
- **点对点 / 总线 / 主从**：UART 点对点；I2C、CAN 多设备共享一根总线；SPI 一主多从，每个从设备一根片选。

## 7.2 UART：用时间排 0 和 1

UART 常见于调试口、GPS 和蓝牙模块。先确认接口电气规格，再看串行数据格式。

一帧的数据格式（8N1，最常见的配置）：空闲为高 → 1 位起始位（低）→ 8 位数据（**低位在前**）→ 无校验 → 1 位停止位（高）。

<figure class="fig fig-pair-fig">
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
</div>
<figcaption>上图：UART 发字符 'A'（0x41）的帧波形。下图：两个人按拍子传话——甲先喊一声「开始」（起始位），再按固定节拍一张一张举牌，从低位到高位念出 8 个比特（1 0 0 0 0 0 1 0），最后举「停」（停止位）。拍子的速度就是波特率，两人拍子不一致就会听岔。</figcaption>
</figure>

:::sw 在纸上解码一帧
用起始位的下降沿作零点。115200 bps 下每位 `T ≈ 8.68 µs`。先到 0.5T 确认起始位为低，再到 1.5T 读 d0，依次到 8.5T 读 d7，最后在 9.5T 检查停止位。图中只有 d0 和 d6 为 1，因此数值为 `2⁰ + 2⁶ = 65`，即 ASCII 的 A。若字节顺序看起来反了，先看解码器显示的是时间顺序还是数值的二进制写法。
:::

- **交叉接**。非隔离的逻辑电平 UART，TX 接对方的 RX，RX 接对方的 TX，两端共地。先查双方电平。标着 TTL 的模块也可能输出 5 V。
- **接口不同**。RS-232 使用不同电压和极性，需要匹配的收发器，不能直接接 GPIO。RS-485 则用差分传输。
- **半双工单线**。发送方说完后要释放线路再等回应。使用支持三态切换的接口或专用适配器，切勿直接并联两个推挽 TX。
- USB 转串口芯片（CH340、CP2102 等）负责在 USB 与 UART 之间转换，电脑上的串口监视器负责显示和发送字节。

## 7.3 I2C：两根线挂一串设备

I2C 只用两根线：**SDA**（数据）和 **SCL**（时钟），都是**开漏 + 上拉电阻**。主机产生时钟并发出地址，被寻址的设备把线拉低作为应答（ACK）。

<figure class="fig">
<svg viewBox="0 0 660 232" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="I2C 一帧的结构与起止条件">
  <rect x="70" y="46" width="34" height="34" fill="#0c5563"/>
  <text x="87" y="68" text-anchor="middle" class="sml wht lb">S</text>
  <rect x="108" y="46" width="146" height="34" fill="#e9f0ee" stroke="#0c5563"/>
  <text x="181" y="68" text-anchor="middle" class="sml">7 位地址（如 0x29）</text>
  <rect x="258" y="46" width="44" height="34" fill="#fff" stroke="#151515"/>
  <text x="280" y="68" text-anchor="middle" class="sml">R/W</text>
  <rect x="306" y="46" width="44" height="34" fill="#fff" stroke="#151515"/>
  <text x="328" y="68" text-anchor="middle" class="sml">ACK</text>
  <rect x="354" y="46" width="128" height="34" fill="#fff" stroke="#151515"/>
  <text x="418" y="68" text-anchor="middle" class="sml">数据字节 1</text>
  <rect x="486" y="46" width="44" height="34" fill="#fff" stroke="#151515"/>
  <text x="508" y="68" text-anchor="middle" class="sml">ACK</text>
  <rect x="534" y="46" width="36" height="34" fill="#151515"/>
  <text x="552" y="68" text-anchor="middle" class="sml wht lb">P</text>
  <text x="70" y="36" class="tiny acc">START</text>
  <text x="181" y="36" text-anchor="middle" class="tiny mut">主设备喊「谁在」</text>
  <text x="418" y="36" text-anchor="middle" class="tiny mut">读 / 写寄存器内容</text>
  <text x="552" y="36" text-anchor="end" class="tiny acc">STOP</text>
  <text x="330" y="100" text-anchor="middle" class="tiny mut">每字节 9 个时钟：8 位数据 + ACK 或 NACK</text>
  <line x1="40" y1="136" x2="300" y2="136" stroke="#d9d5cc" stroke-width="1"/>
  <line x1="330" y1="136" x2="630" y2="136" stroke="#d9d5cc" stroke-width="1"/>
  <text x="46" y="124" class="tiny lb">起始条件（S）</text>
  <polyline points="50,150 180,150 180,170 260,170" fill="none" stroke="#8a8578" stroke-width="1.6"/>
  <polyline points="50,188 100,188 100,206 260,206" fill="none" stroke="#0c5563" stroke-width="2"/>
  <text x="290" y="158" class="tiny mut">SCL</text>
  <text x="290" y="200" class="tiny mut">SDA</text>
  <text x="46" y="228" class="tiny mut">SCL 保持高，SDA 下降 = 开始</text>
  <text x="366" y="124" class="tiny lb">停止条件（P）</text>
  <polyline points="370,170 445,170 445,150 590,150" fill="none" stroke="#8a8578" stroke-width="1.6"/>
  <polyline points="370,206 510,206 510,188 590,188" fill="none" stroke="#0c5563" stroke-width="2"/>
  <text x="600" y="158" class="tiny mut">SCL</text>
  <text x="600" y="200" class="tiny mut">SDA</text>
  <text x="366" y="228" class="tiny mut">SCL 保持高，SDA 上升 = 结束</text>
</svg>
<figcaption>I2C 一帧：START → 7 位地址 + 读写位 → ACK → 每字节 8 位数据 + 应答位 → STOP。数据在 SCL 低电平时改变，在 SCL 高电平时被采样；SCL 高时 SDA 的跳变被保留给起始/停止条件。</figcaption>
</figure>

- **速率**：标准模式 100 kHz，快速模式 400 kHz，高速模式 3.4 MHz。常见传感器大多在 100–400 kHz。
- **地址**：7 位地址 + 1 位读写位。数据手册常把 8 位写法（`0x29` 写成 `0x52` 写 / `0x53` 读）混用，注意区分——这是「I2C 扫不到」的头号乌龙。
- **ACK**：每 8 位后第 9 个时钟，接收方拉低 SDA 表示收到。没人拉低就是 NACK（地址不对、设备不在、或写寄存器被拒绝）。读事务的最后一个字节由主机主动 NACK，告诉从机「读完了」，这是正常收尾。
- **时钟拉伸**：设备可以按住 SCL 拉低，要求主机等它——慢速传感器处理数据时常见，说明 I2C 是「设备也能踩刹车」的总线。
- **上拉电阻**：SDA 和 SCL 各自需要上拉，先查模块自带的阻值和上拉电压；上拉太大上升沿太慢，线长了会看到「方波变三角波」。
- **地址冲突**：部分器件有地址选择脚，部分只能通过软件改地址。要独立寻址，同一总线段上的在线设备地址必须不同。VL53L0X 默认 `0x29`，挂两个就得靠 XSHUT 逐个改地址（见第 13 章）。

:::tip 0x29、0x52、0x53 为什么同时出现
假设读一个采用 8 位寄存器索引的器件，抓包显示 `S 52 A 10 A Sr 53 A 7B N P`，数值均为十六进制。主机先发写地址字节 `0x29 << 1 = 0x52`，指定寄存器 `0x10`。随后发重复起始 Sr 和读地址字节 `0x53`，从机回传 `0x7B`，主机用 NACK 和 STOP 收尾。A 表示 ACK，N 表示 NACK。`Wire` 库的两个方向都传 7 位地址 `0x29`。这段抓包用来练读图，不指定具体寄存器含义。
:::

## 7.4 SPI：四根线，全双工，快

SPI 用四根线：**SCLK**（时钟）、**MOSI**（主发从收）、**MISO**（从发主收）、**CS**（片选，低有效）。主机把某个从设备的 CS 拉低，然后每打一个时钟，主机移出一位、从机移出一位，同时进行——这就是**全双工**。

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
  <text x="322" y="198" text-anchor="middle" class="sml">CS　片选（低有效）：选中谁，谁才说话</text>
</svg>
<figcaption>SPI 四线是全双工：时钟为主机独占，两个数据方向各走一根线。每多一个从设备，就多一根 CS；时钟极性与相位（CPOL/CPHA）必须和设备手册一致。</figcaption>
</figure>

- 速度：几 MHz 到几十 MHz，比 I2C 快一到两个数量级，适合 Flash、LCD、高速 ADC。
- 代价：引脚多（每个从设备一根 CS），没有硬件 ACK（错了不知道，要靠上层校验）。
- **模式**：CPOL（时钟空闲高/低）和 CPHA（采样沿）组合出 4 种模式；这是 SPI 驱动的第一个坑——模式错了可能出现位移或不稳定读数。模式 0 的时钟空闲为低、首个上升沿采样，模式 3 则空闲为高、第二个边沿即上升沿采样。

## 7.5 RS-485 与 CAN：差分、抗干扰、多主

单端信号（UART、I2C、SPI）以 GND 为参照，长线、电机旁边，地电位差和共模噪声会把信号淹没。**差分**让接收端判断两线电压之差。两线若同时叠加 0.3 V 噪声，作差后这部分会抵消。接收器仍有共模电压上限。高低对应的逻辑含义、A/B 命名都要查具体器件。

- **RS-485** 规定电气接口，常在两线半双工总线上传 UART 帧。设备地址由上层协议规定。长线要按电缆特性阻抗在总线两端匹配，常见值为 120 Ω。
- **CAN**：汽车和机器人里最常见的多主总线，双绞差分，每帧带 ID 和 CRC，硬件自动仲裁（ID 小者优先）、自动重发。它「没有地址，只有消息 ID」——像发布订阅，而不是 RPC。

## 7.6 USB：枚举与端点

USB 是严格的主从结构：主机（电脑）管一切，设备被枚举。插上设备后，主机读它的描述符（厂商、产品、配置、接口、端点），然后加载对应驱动——即使叫「中断传输」，USB 2.0 也由主机安排轮询。

- 线：VBUS 5 V、GND、D+、D−（USB 2.0）；USB-C 多了 CC 线，用于正反插与 PD 握手。
- 常见类：CDC（虚拟串口）、HID（键鼠）、大容量存储（U 盘）、音频类（麦克风/声卡）。
- 为什么开发板要 USB 转串口芯片：ESP32 的 USB 接口一般只做供电+下载（或另一路原生 USB），调试串口还得靠 CH340/CP2102 翻译。
- 插头形状不能保证供电能力或数据能力。USB-C 接口能否用更高电压，取决于电源、线缆与设备支持的协议和协商结果。

## 7.7 一表对比与排查顺序

Table: 常见有线协议对比

| 协议 | 线数 | 双工 | 典型速率 | 拓扑 / 寻址 | 距离 | 典型用途 |
|---|---|---|---|---|---|---|
| UART | 2（TX/RX） | 全双工 | 9.6 kbps–1 Mbps | 点对点，无地址 | 板内/几米 TTL | 调试、GPS、蓝牙、舵机 |
| I2C | 2（SDA/SCL） | 半双工 | 100 / 400 kHz | 总线，7 位地址 | 几十厘米 | 传感器、OLED、EEPROM |
| SPI | 4 | 全双工 | 1–50 MHz | 一主多从，CS 片选 | 板内/短排线 | Flash、LCD、高速 ADC |
| RS-485 | 2 差分 | 半双工 | 数十 kbps–数十 Mbps | 多点，靠地址轮询 | 可达 1200 m | 工业、长线、Modbus |
| CAN | 2 差分 | 半双工（仲裁） | ≤ 1 Mbps | 多主，消息 ID | 几十米（高速）/更长（低速） | 汽车、机器人关节总线 |
| USB | 4（含电源） | USB 2.0 半双工 | 12 / 480 Mbps / 更高 | 主机-设备，端点 | ≤ 几米 | 电脑外设、烧录、供电 |

:::pit 地址扫不到，先别换库
断电检查 GND、SDA、SCL 同名相接，并核对模块供电与上拉电压。确认后上电，用电压档量供电和空闲总线，两根信号应接近上拉电压。持续低电平时先断电检查短接和接线。若空闲正常，确认时钟和地址格式，再查复位脚。第 13 章的载板上，XSHUT 已有上拉，不能想当然地往它灌 5 V。
:::

:::lab 动手实验 · 只扫描一块已知的测距模块
经典 ESP32 DevKitC V4、Arduino-ESP32 3.x、[Pololu #2490 VL53L0X](https://www.pololu.com/product/2490)。断电连接 `3V3 → VIN`、`GND → GND`、`GPIO21 → SDA`、`GPIO22 → SCL`，其余脚不接。这块板的主机侧上拉接 VIN。不要在装有未知设备的总线上运行扫描，某些器件会把探测当成命令。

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

打开 115200 波特串口，按一下 EN 重新扫描。单块模块预期显示 `found 0x29` 和 `count=1`。地址应答只说明有人响应，无法证明型号、测距结果或同地址设备数量。若 `count=0`，按上面的次序排查。引脚与频率参数见 [Arduino-ESP32 I2C 接口说明](https://docs.espressif.com/projects/arduino-esp32/en/latest/libraries/i2c.html)。
:::

## 本章小结

- UART：两根信号线、异步、约定波特率；TX/RX 交叉、必须共地；帧 = 起始 + 8 位 + 停止。
- I2C：两根开漏线上拉、同步、7 位地址、每字节跟应答位、起止条件；总线挂多设备，注意地址冲突。
- SPI：四线全双工、CS 片选、CPOL/CPHA 四个模式；快，但引脚多、无 ACK。
- RS-485 / CAN：差分抗共模，多设备长距离；CAN 用消息 ID 仲裁。
- USB：严格主从，插入即枚举；开发板的调试串口通常经 USB 转串口芯片。
- 排查固定顺序：共地 → 接线 → 上拉/电平 → 供电 → 地址/模式 → 波形。

**练习 7-1**　在 115200 bps、8N1 下，发送 1 个字节需要多少微秒？理论最高每秒多少个字节？若收发相对偏差为 3%，假设起始沿同步理想、无抖动且在位中心采样，第 8 个数据位还能采对吗？（参考答案见附录 C。）
