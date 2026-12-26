<!--meta
part: II
num: 6
title: 芯片如何「思考」
subtitle: 晶体管、寄存器、中断与 DMA
lead: 芯片不会思考，它只会按节拍开合开关。但从一个开关到一颗 SoC，中间只有五级台阶；而软件工程师最熟悉的回调、异步 IO、内存映射、初始化脚本，在硬件里都有精确的对应物。
goals: 说清从 MOSFET 到逻辑门、触发器、CPU 的五级台阶 | 分清 MCU、SoC 与 Linux 单板机的边界与选型 | 理解寄存器、MMIO、位操作、时钟门控，能写出「直接操作寄存器」的代码 | 用软件类比说清中断、DMA、PWM、ADC、看门狗分别解决什么问题
seo_title: 芯片怎样用寄存器、中断和 DMA 工作
description: 一次点灯调用怎样改变引脚电压？从晶体管和逻辑门讲到 CPU，对照 ESP32 寄存器和 digitalWrite 两种点灯方法，理解中断和 DMA 的分工。
-->

## 6.1 五级台阶：从一个开关到一颗芯片

把第 4 章的 MOSFET 当成积木最小块：

1. **晶体管 = 1 个开关**：栅极电压控制源漏通断。
2. **逻辑门 = 几个开关**：比如 CMOS 与非门（NAND）四个管子，只有两个输入都高时输出才低。
3. **运算与存储单元 = 许多门**：加法器做算术，多路选择器选通，两个与非门交叉耦合可以做锁存器。进一步用**触发器**在时钟边沿保存 1 位。
4. **CPU / MCU / SoC = 运算单元 + 寄存器堆 + 控制译码 + 存储 + 外设 + 总线**。
5. **你的程序**：C 代码编译成机器码，机器码变成「哪个开关开、哪个关」的序列，按主频节拍一步步翻转。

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
  <text x="330" y="243" text-anchor="middle" class="tiny mut">每一级都只是下一级的「抽象」——这就是硬件的分层</text>
</svg>
<figcaption>五级台阶：晶体管 → 逻辑门 → 运算与存储单元 → CPU/SoC → 你的程序。所谓「芯片运行程序」，就是最后一行的开关序列。</figcaption>
</figure>

两个量级概念记住就不会困惑：

- **主频 240 MHz** 表示每秒 2.4 亿个时钟周期，每周期约 4.17 ns。流水线可以让多条指令同时处于不同阶段，访存和分支也会带来停顿。假如某段循环实测平均每轮 30 周期，对应每秒约 800 万轮。
- **CMOS 动态功耗**可粗估成 `P ≈ α × C × V² × f`。α 表示开关活动程度，C 是等效电容。漏电、无线发射和稳压器损耗还要另算。

## 6.2 存储三兄弟：SRAM、DRAM、Flash

| | SRAM | DRAM | Flash |
|---|---|---|---|
| 单元 | 常见 6 管双稳态电路 | 1 个晶体管 + 1 个电容 | 浮栅 / 电荷陷阱 |
| 掉电 | 丢 | 丢（还要定时刷新） | **不丢** |
| 速度 | 快（几个 ns） | 中等 | 读快、写慢（先擦后写） |
| 擦写寿命 | 无擦除周期限制 | 无擦除周期限制 | 擦写次数有限，查型号 |
| 容量/成本 | 小、贵 | 大、便宜 | 大、便宜 |
| 在哪 | CPU 缓存、MCU 内存 | 电脑内存条 | ESP32 存固件、U 盘、SSD |

ESP32 烧进去的程序就存放在模组内部的 Flash 里，掉电不丢；运行时的变量在 SRAM。**RAM 断电就丢**不是 bug，是物理。

## 6.3 MCU、SoC、单板机：三种「电脑」的边界

MCU 描述微控制器这类芯片。SoC 描述系统集成在芯片上的程度，两者可以重叠，ESP32 就兼有两者的特点。单板机则指装配完成的板子。下表仅比较典型配置。

| | MCU（如 ESP32、STM32） | 应用 SoC（如 RK3566） | 单板机（如 树莓派、Radxa Zero 3W） |
|---|---|---|---|
| 核心 | 微控制器内核 + 闪存 + 外设 | 多核 ARM + 内存控制器 + 丰富接口 | SoC + 内存 + 电源 + 接口做成一块板 |
| 内存 | 片上 SRAM 几十到几百 KB | 外挂 DDR，上 GB 级 | 封在板上的 1–8 GB |
| 操作系统 | 裸机或 FreeRTOS | Linux | Linux（Debian/Armbian 等） |
| 启动时间 | 毫秒级 | 秒级 | 十几秒到几十秒 |
| 实时性 | 很好（微秒级中断延迟） | 一般（调度抖动） | 一般 |
| 功耗 | 几十到几百 mW | 几瓦 | 几瓦到十几瓦 |
| 典型角色 | 传感器、舵机、音频、低功耗控制 | 跑 AI 推理、视觉、主控 | 机器人的大脑 |

一句话选型：**要实时、要省电、要便宜，用 MCU；要跑 Linux、跑模型、跑网络服务，用单板机。** 双足机器人可以用单板机做视觉与推理，用 MCU 负责定时控制和故障保护。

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

寄存器代码的三个必备操作，和你在驱动里看到的一模一样：

- **位操作**：一个寄存器 32 位常管几十个功能。置第 2 位：`reg |= (1 << 2)`；清：`reg &= ~(1 << 2)`；读：`(reg >> 2) & 1`。
- **读-改-写**。`reg |= bit` 是读、或、写三步。若中断在中途改了别的位，最后写回旧值就会丢掉那次更新。还有些状态位是「写 1 清除」，读出来再整字写回会意外清掉其他标志。
- **时钟门控**。有些外设默认暂停时钟，用前要启用并解除复位。时钟暂停与切断供电是两回事。

而所谓「写驱动」，无非是：查手册找到寄存器地址与位定义 → 按顺序配置时钟、引脚复用、外设参数 → 读写数据寄存器 → 处理中断与错误。

## 6.5 中断、DMA、PWM、ADC、看门狗

| 硬件机制 | 它解决的问题 | 软件里的等价物 |
|---|---|---|
| 中断 IRQ | 外设事件主动通知 CPU，不必轮询 | 回调 / 事件循环 / `epoll` |
| DMA | 硬件搬数据，CPU 负责配置与收尾 | 异步 IO / `sendfile` / zero-copy |
| 定时器 / PWM | 在精确时刻翻转引脚，产生方波、调光、控舵机 | 高精度定时器 / 硬件调度 |
| ADC | 把量程内的模拟电压量化成数字 | 采样 + 量化（比如把浮点数映射到 uint16） |
| 看门狗 | 程序跑飞、死循环时自动重启 | 外部 supervisor / 健康检查 |
| Bootloader | 上电后先跑它，再启动应用；负责升级 | 引导程序 / init 脚本 |

轮询的响应时间由检查间隔决定。若每 10 ms 才读一次引脚，就可能完全漏掉一个 1 ms 的短脉冲。中断可以捕捉边沿，处理函数（ISR）只记录事件并通知任务，把打印和计算放到任务中。`volatile` 不能让复合操作变成原子操作，多核下仅关闭本核中断也保护不了另一个核的访问。优先使用平台提供的中断安全队列或任务通知。

DMA 让硬件直接搬数据。提交缓冲区到收到完成通知之间，不能随意复用这段内存，就像异步写文件必须遵守缓冲区的生命周期。

## 6.6 从按下电源到你的 `setup()`

ESP32 复位后的启动顺序，记住它，排查「板子不启动」就有章可循：

1. 复位释放，芯片从内部 ROM 读**复位向量**，ROM 里的引导程序检查启动模式（GPIO0、2、5、12、15 等 strapping 脚的电平，第 11 章）。
2. 正常模式下从 Flash 加载二级 bootloader → 分区表 → 应用固件。
3. 芯片初始化时钟、看门狗、内存，然后才进入你的 `main()` / `setup()`。
4. `setup()` 跑一次，`loop()` 无限循环。

所以「程序不跑」先查三处：**供电是否正常、复位/启动脚电平是否对、串口能否看到引导日志**。

:::sw 软件工程师视角：你早就见过驱动
把数据手册里的寄存器表当接口文档看：每个寄存器是一个字段，每个位是一面 flag，每个「保留」位是别碰的未公开 API，「clock gating」是懒加载，「errata」是已知 bug 列表，「时序图」是调用顺序与最小延迟。写驱动的流程就是：初始化（拿时钟、配引脚）→ 配置（写参数）→ 运行（读写数据、清标志）→ 关闭。你写过的每一个 SDK 初始化，无非如此。
:::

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

- 晶体管 → 逻辑门 → 运算/存储单元 → CPU/SoC → 你的程序，五级抽象。
- SRAM 快而贵且掉电就丢；DRAM 要刷新；Flash 断电不丢但先擦后写、有寿命。
- MCU 适合实时与低功耗，单板机适合 Linux 与服务；机器人两者都用。
- 寄存器是内存映射的硬件接口；位操作、读改写、时钟门控是写驱动的日常。
- 中断 = 回调，DMA = 异步 IO，PWM = 硬件定时，看门狗 = supervisor。

**练习 6-1**　为什么一颗标称 240 MHz 的 MCU 跑一个简单循环，每秒也未必能做到 2.4 亿次迭代？至少说出三个原因。（参考答案见附录 C。）
