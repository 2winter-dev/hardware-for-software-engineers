<!--meta
updated: 2026-12-27
change: 对照照片认芯片、模组和开发板，跟着复位过程读寄存器。
part: II
num: 6
title: 芯片如何「思考」
subtitle: 晶体管、寄存器、中断与 DMA
lead: 程序把 GPIO18 写成高电平，转头去算别的东西，灯为什么还能一直亮？顺着这行代码往芯片里找，我们会看到保存这个 1 的地方，也会知道在哪些情况下，即使写进了 1，灯仍然不亮。
goals: 用两个开关理解逻辑门，分清计算和记忆 | 看懂开发板上的芯片、模组和存储器 | 用一张位表读懂 GPIO 寄存器与引脚复用 | 判断什么时候改用中断、定时器和 DMA
seo_title: 芯片怎样用寄存器、中断和 DMA 工作
description: 一次点灯调用怎样改变引脚电压？从晶体管和逻辑门讲到 CPU，对照 ESP32 寄存器和 digitalWrite 两种点灯方法，理解中断和 DMA 的分工。
-->

## 6.1 五级台阶：从一个开关到一颗芯片

第 4 章里，开关管控制一只负载的通断。在芯片里，许多晶体管用来决定下一根导线的电压。先看最小的例子，反相器。

### 从一个输入推到两个输入

画一条竖线，上接电源，下接地，中间引出输出 Y。在电源和 Y 之间放一个开关，在 Y 和地之间再放一个。让它们受同一个输入 A 控制，但行为相反。A 为低时只接通上方，Y 就高。A 为高时只接通下方，Y 就低。这是 CMOS 反相器在输入稳定时的简化图。上下两只管子要选不同类型，不要在面包板上拿两只手动开关试接电源。

再给下方的通路串一个受 B 控制的开关，给上方的通路并一个受 B 控制的互补开关。下面要 A、B 都为高才能接通。上面只要有一个输入低就能接通。把结果列出来，就是与非门 NAND。

| A | B | 下方通向地 | Y |
|---|---|---|---|
| 0 | 0 | 断开 | 1 |
| 0 | 1 | 断开 | 1 |
| 1 | 0 | 断开 | 1 |
| 1 | 1 | 接通 | 0 |

### 怎样把算出的 1 留下来

逻辑门的输入稳定后，输出由当前输入决定。把门的输出适当地接回输入，让电路有两种可以保持的状态，就能做出锁存器。再看一种常用的存储单元，D 触发器。如果在规定的时钟上升沿到来前后，输入 D 稳定为 1，输出 Q 稍后就会变成 1。即使 D 接着变成 0，只要下一个有效边沿还没到、也没有复位，Q 仍保持 1。把多位这样的状态组织起来，就能保存一组输出值。

沿下图往上看，程序编译成机器指令，CPU 取出并译码，控制运算单元、寄存器和总线进行操作。程序只需在需要改变输出时写一次，保存这个状态的电路会继续工作。

<figure class="fig">
<svg viewBox="0 0 660 252" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="从晶体管到程序的五级台阶">
  <rect x="180" y="14" width="300" height="36" rx="3" fill="#fff" stroke="#151515"/>
  <text x="194" y="37" class="sml lb">晶体管</text><text x="268" y="37" class="sml mut">1 个开关：栅压控制通断</text>
  <rect x="140" y="58" width="380" height="36" rx="3" fill="#fff" stroke="#151515"/>
  <text x="154" y="81" class="sml lb">逻辑门</text><text x="228" y="81" class="sml mut">几个管子 → 与非门（NAND）</text>
  <rect x="100" y="102" width="460" height="36" rx="3" fill="#e9f0ee" stroke="#0c5563"/>
  <text x="114" y="125" class="sml lb">运算 / 存储单元</text><text x="228" y="125" class="sml mut">加法器、多路选择器、触发器（锁 1 bit）</text>
  <rect x="60" y="146" width="540" height="36" rx="3" fill="#e9f0ee" stroke="#0c5563"/>
  <text x="74" y="169" class="sml lb">CPU / MCU / SoC</text><text x="188" y="169" class="sml mut">指令译码、ALU、寄存器堆、闪存、外设、总线</text>
  <rect x="20" y="190" width="620" height="36" rx="3" fill="#0c5563" stroke="#0c5563"/>
  <text x="34" y="213" class="sml wht lb">你的程序</text><text x="120" y="213" class="sml wht">C 代码 → 机器码 → 开关按时钟节拍翻转 → 屏幕亮了</text>
  <text x="330" y="243" text-anchor="middle" class="tiny mut">从电路往下读到程序，也可以从程序往上追到一次引脚变化</text>
</svg>
<figcaption>反过来读图，从一行程序往下追，找到执行指令的内核、保存结果的寄存器和实现它们的晶体管。</figcaption>
</figure>

### 时钟走了一拍，程序就能跑完一行吗

- **主频 240 MHz** 表示每秒 2.4 亿个时钟周期，每周期约 4.17 ns。流水线可以让多条指令同时处于不同阶段，访存和分支也会带来停顿。假如某段循环实测平均每轮 30 周期，对应每秒约 800 万轮。
- **CMOS 动态功耗**可粗估成 `P ≈ α × C × V² × f`。α 表示开关活动程度，C 是等效电容。漏电、无线发射和稳压器损耗还要另算。

## 6.2 断电之后，哪些数据还能留下

| | SRAM | DRAM | Flash |
|---|---|---|---|
| 单元 | 常见 6 管双稳态电路 | 1 个晶体管 + 1 个电容 | 浮栅 / 电荷陷阱 |
| 掉电 | 丢 | 丢（还要定时刷新） | **不丢** |
| 速度 | 快（几个 ns） | 中等 | 读快、写慢（先擦后写） |
| 擦写寿命 | 无擦除周期限制 | 无擦除周期限制 | 擦写次数有限，查型号 |
| 容量/成本 | 小、贵 | 大、便宜 | 大、便宜 |
| 在哪 | CPU 缓存、MCU 内存 | 电脑内存条 | ESP32 存固件、U 盘、SSD |

拿本书的 ESP32-WROOM-32 系列模组举例。烧录时，固件写进模组上的 Flash。运行时，普通可修改变量通常放在 RAM 中。假设程序里有个从零开始的计数器，每秒加一。运行到 50 后断电重启，程序还在，计数器却重新从零开始。要保留用户配置，可以在设置发生改变时用非易失存储接口保存，并在启动时读取。每次循环都写 Flash 既慢，又会浪费有限的擦写次数。

## 6.3 芯片、模组和开发板，买到的是哪一层

MCU 是微控制器，常把处理器、片上内存、定时器和通信外设集成在一起。SoC 表示片上系统，强调一颗芯片里集成了多种系统功能。ESP32 可以同时符合这两个描述。选购时，更值得问的是包装里到底包括什么。

| 拿到的东西 | 已经包括 | 自己还需考虑 |
|---|---|---|
| 单颗芯片 | CPU 内核、片上外设等 | 供电、时钟、存储和电路板设计，视具体型号而定 |
| ESP32-WROOM-32 系列模组 | ESP32、Flash、晶体及射频相关电路 | 稳定电源、下载接口和外围电路 |
| ESP32-DevKitC V4 开发板 | 模组、稳压、USB 转串口、按键及排针 | 数据线、电脑和外接实验器件 |
| 可运行 Linux 的单板机 | 应用处理器、内存及板上接口 | 操作系统、启动介质、供电和散热 |

做本书的测距指针，开发板已经有足够的输入输出和定时资源。假如换成需要摄像头、文件系统和现成图像库的项目，可以让单板机负责视觉计算，保留微控制器专门处理动作时序。实际响应速度还要测量，不能凭芯片名称推断。

## 6.4 寄存器与 MMIO：硬件给你的 API 是内存地址

配置好输出后，调用 `digitalWrite(18, HIGH)`，驱动层最终会写入外设寄存器。芯片把外设的控制/状态/数据都做成**寄存器**，映射到内存地址空间里（Memory-Mapped I/O，MMIO）。读它像读一个 `volatile` 变量，写它像写一个 `volatile` 指针。

<figure class="fig">
<svg viewBox="0 0 660 246" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="MCU 内部结构与寄存器到引脚的通路">
  <defs><marker id="ah6" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#151515"/></marker></defs>
  <rect x="20" y="30" width="400" height="200" rx="4" fill="#fbfaf6" stroke="#151515" stroke-width="1.4"/>
  <text x="34" y="20" class="sml lb">一颗 MCU / SoC 的内部</text>
  <rect x="40" y="52" width="120" height="46" rx="3" fill="#0c5563"/>
  <text x="100" y="71" text-anchor="middle" class="sml wht lb">CPU 内核</text>
  <text x="100" y="87" text-anchor="middle" class="tiny wht">取指 / 译码 / 执行</text>
  <rect x="40" y="126" width="120" height="44" rx="3" fill="#fff" stroke="#151515"/>
  <text x="100" y="145" text-anchor="middle" class="sml">Flash / SRAM</text>
  <text x="100" y="160" text-anchor="middle" class="tiny mut">程序与变量</text>
  <line x1="172" y1="62" x2="172" y2="200" stroke="#151515" stroke-width="1.6"/>
  <line x1="160" y1="76" x2="172" y2="76" stroke="#151515" stroke-width="1.4" marker-end="url(#ah6)"/>
  <line x1="160" y1="148" x2="172" y2="148" stroke="#151515" stroke-width="1.4" marker-end="url(#ah6)"/>
  <rect x="196" y="52" width="208" height="118" rx="3" fill="#e9f0ee" stroke="#0c5563"/>
  <text x="300" y="70" text-anchor="middle" class="sml acc lb">外设寄存器（MMIO 地址）</text>
  <text x="210" y="90" class="tiny">GPIO 方向 / 输出 / 输入寄存器</text>
  <text x="210" y="108" class="tiny">UART 数据 · 状态 · 波特率</text>
  <text x="210" y="126" class="tiny">I2C 控制 · 地址 · 数据</text>
  <text x="210" y="144" class="tiny">ADC 结果 · PWM 比较值 · 定时器</text>
  <text x="210" y="162" class="tiny mut">读 = 查状态　写 = 下命令</text>
  <line x1="172" y1="112" x2="196" y2="112" stroke="#151515" stroke-width="1.4" marker-end="url(#ah6)"/>
  <rect x="196" y="186" width="208" height="34" rx="3" fill="#fff" stroke="#151515"/>
  <text x="300" y="207" text-anchor="middle" class="sml">IO_MUX 引脚矩阵（选路）</text>
  <line x1="300" y1="170" x2="300" y2="186" stroke="#151515" stroke-width="1.4" marker-end="url(#ah6)"/>
  <path d="M404 203H423 M467 203H493 M515 203H552" stroke="#151515" stroke-width="1.6"/>
  <rect x="423" y="196" width="44" height="14" fill="white" stroke="#151515"/>
  <text x="445" y="187" text-anchor="middle" class="tiny mut">GPIO18</text>
  <path d="M493 192V214L515 203Z" fill="#0c5563"/>
  <path d="M515 191V215 M498 189l9 -9h-4m4 0v4 M510 189l9 -9h-4m4 0v4" stroke="#151515" stroke-width="1.6" fill="none"/>
  <line x1="552" y1="203" x2="552" y2="214" stroke="#151515" stroke-width="1.5"/>
  <line x1="540" y1="214" x2="564" y2="214" stroke="#151515" stroke-width="1.5"/>
  <line x1="544" y1="219" x2="560" y2="219" stroke="#151515" stroke-width="1.5"/>
  <line x1="548" y1="224" x2="556" y2="224" stroke="#151515" stroke-width="1.5"/>
  <text x="486" y="232" text-anchor="middle" class="tiny mut">220 Ω + LED</text>
  <text x="530" y="62" text-anchor="middle" class="sml acc">写寄存器</text>
  <text x="530" y="80" text-anchor="middle" class="sml acc">→ 外设更新状态</text>
  <text x="530" y="98" text-anchor="middle" class="sml acc">→ 输出电平改变</text>
  <text x="530" y="128" text-anchor="middle" class="tiny mut">置位寄存器宏</text>
  <text x="530" y="144" text-anchor="middle" class="tiny mono">GPIO_OUT_W1TS_REG</text>
</svg>
<figcaption>寄存器是内存映射的硬件接口：CPU 往某个地址写一个数，外设把它翻译成引脚电平或一次通信动作；IO_MUX 决定这个引脚此刻归属哪个外设。</figcaption>
</figure>

### 只改一盏灯，别把另一盏也关掉

先拿 4 位假想输出寄存器演算，最右边是第 0 位。现在输出为 `1001`，第 3、0 位都亮着。想把第 2 位也点亮，直接写 `0100` 会丢掉原来的两位。普通可读写寄存器可以先读出 `1001`，再做按位或，`1001 OR 0100 = 1101`。如果外设另外提供「写 1 置位」的专用地址，向那个地址写 `0100` 就能得到同一结果。

看手册时，在地址旁边标上读写规则，尤其注意以下三点。

- **位操作**：一个寄存器 32 位常管几十个功能。置第 2 位：`reg |= (1 << 2)`；清：`reg &= ~(1 << 2)`；读：`(reg >> 2) & 1`。
- **读-改-写**。`reg |= bit` 是读、或、写三步。若中断在中途改了别的位，最后写回旧值就会丢掉那次更新。还有些状态位是「写 1 清除」，读出来再整字写回会意外清掉其他标志。
- **时钟门控**。有些外设默认暂停时钟，用前要启用并解除复位。时钟暂停与切断供电是两回事。

回到灯不亮的问题。GPIO 的输出寄存器里读到了 1，接着要查输出驱动是否启用、引脚是否被别的外设接管，再量引脚相对 GND 的电压。即使引脚上确实是高电平，也还要查看电阻、LED 和回线。寄存器值、引脚电压、灯的亮灭，是三份不同的证据。

## 6.5 中断、DMA、PWM、ADC、看门狗

| 硬件机制 | 拿它做什么 | 程序还得负责什么 |
|---|---|---|
| 中断 IRQ | 按钮电平变化时通知 CPU | 配置触发条件，处理回跳，及时记录事件 |
| 直接内存访问 DMA | 按配置在外设与内存间传一批数据 | 交接缓冲区，检查传输是否完成 |
| 定时器与 PWM | 按规定周期改变输出 | 选择时钟、周期和脉宽 |
| 模数转换器 ADC | 把电压转成数字 | 选择量程、采样时刻和校准方法 |
| 看门狗 | 发现任务太久没有正常推进 | 设计健康检查、超时处理与故障恢复 |

轮询的响应时间由检查间隔决定。若每 10 ms 才读一次引脚，就可能完全漏掉一个 1 ms 的短脉冲。中断可以捕捉边沿，处理函数（ISR）只记录事件并通知任务，把打印和计算放到任务中。`volatile` 不能让复合操作变成原子操作，多核下仅关闭本核中断也保护不了另一个核的访问。优先使用平台提供的中断安全队列或任务通知。

DMA 让硬件直接搬数据。提交缓冲区到收到完成通知之间，不能随意复用这段内存，就像异步写文件必须遵守缓冲区的生命周期。

## 6.6 从按下电源到你的 `setup()`

插上 USB，先看清板上的灯接在哪里。第 11 章用的开发板上，电源指示灯亮只说明相应的电源支路有电。离运行到你的代码还有几步。

1. 复位释放时，芯片采样启动配置脚。片内 ROM 中的程序根据启动条件决定是从 Flash 启动，还是进入下载等模式。
2. 正常从 Flash 启动时，ROM 引导程序加载二级引导程序，后者读取分区表、选择并加载应用。
3. 运行环境初始化后，Arduino 框架调用一次 `setup()`，再反复调用 `loop()`。

在 `setup()` 里启动串口后打印一次 `ready`，在 `loop()` 中每秒打印一个递增数字。若 `ready` 隔一阵就重新出现且数字归零，说明程序很可能反复启动。记录它是否恰好发生在电机动作时。若只看到引导信息，检查[乐鑫的启动模式说明](https://docs.espressif.com/projects/esptool/en/latest/esp32/advanced-topics/boot-mode-selection.html)。若连引导信息也没有，先核对供电、数据线、串口选择和波特率。

:::lab 动手实验：绕开封装直接写寄存器
只适用于经典 ESP32 DevKitC V4（WROOM-32），Arduino-ESP32 3.x。先读第 9、11 章完成接线和上传环境准备。断电接 `GPIO18 → 220 Ω → 红 LED 阳极 → 阴极 → GND`，移除同一引脚的其他外设。

```cpp title="reg_blink.ino"
#include <Arduino.h>
#include "soc/soc.h"
#include "soc/gpio_reg.h"

constexpr uint32_t ledMask = 1UL << 18;
void setup() {
  pinMode(18, OUTPUT);
}
void loop() {
  REG_WRITE(GPIO_OUT_W1TS_REG, ledMask);
  delay(500);
  REG_WRITE(GPIO_OUT_W1TC_REG, ledMask);
  delay(500);
}
```

预期亮半秒、灭半秒。`W1TS` 表示写 1 置位，`W1TC` 表示写 1 清位。掩码中为 0 的其他位都保持不变。对照[乐鑫寄存器定义](https://github.com/espressif/esp-idf/blob/master/components/soc/esp32/register/soc/gpio_reg.h)，这两个寄存器只管 GPIO0–31。

把两处写操作分别改成 `digitalWrite(18, HIGH);` 和 `digitalWrite(18, LOW);`，现象应相同。两种写法都不亮，先检查 LED 方向、共地、引脚编号。日常代码优先使用驱动 API。
:::

## 本章小结

- 输出寄存器能保持已写入的值。判断外部电路是否按预期工作，还要查引脚复用、输出使能和实测电压。
- 在改一个位之前，先读清这个地址是普通读写、写 1 置位还是写 1 清除。
- 估算程序速度，用每秒时钟周期数除以每轮实际耗费的周期数，再看中断和其他任务占用了多少时间。

**练习 6-1**　为什么一颗标称 240 MHz 的 MCU 跑一个简单循环，每秒也未必能做到 2.4 亿次迭代？至少说出三个原因。（参考答案见附录 C。）
