<!--meta
part: IV
part_cn: 四
part_title: 从零件到系统
part_intro: 在桌上竖一张白卡。卡片靠近，指针偏转。卡片移开，指针归位。你会先分别验证距离传感器和舵机，再用十几行判断逻辑把它们连起来。有了这件能亲手调试的小作品，我们再拆解双足机器人 Microduck 的系统设计，看看怎样把一次成功做成别人也能复现的项目。
num: 13
title: 传感器：让硬件「看见」
subtitle: 用一把尺子检验 VL53L0X 的毫米读数
lead: 串口打印了 203 mm。你怎么知道它量到的是手里的白卡，没量到桌沿？这一章用四根线、两处刻度和一组对照数据，检查从 I2C 应答到距离读数之间的每一步。
goals: 按输出信号选择读取方式 | 分清模块的供电、电平与引脚 | 在 ESP32 上读出距离，识别超时和越界 | 用尺子区分偏差、抖动和异常值
seo_title: ESP32 与 VL53L0X 测距传感器实战
description: 用 ESP32 通过 I2C 读取 VL53L0X 的测距结果。把白卡放在两处刻度，对照直尺和串口日志，分辨测量偏差、读数抖动、越界与超时。
-->

## 13.1 同样叫传感器，程序该读什么

先挑一件熟悉的事。想知道柜门有没有关严，可以在门框上安一个限位开关。想知道还差几厘米才关上，就得换一种传感器。同一个物理现象，问题换了，程序拿到的数据类型也跟着换。

Table: 接线前，先看模块的输出栏

| 输出 | 举例 | 程序读到什么 | 还得查什么 |
|---|---|---|---|
| 连续电压 | 光敏电阻和固定电阻组成的分压器 | ADC 原始计数 | 电压范围、标定和光照的关系 |
| 高低电平 | 限位开关接带上拉的输入脚 | HIGH 或 LOW | 哪一侧有效、是否需要消抖 |
| 数字总线 | VL53L0X 测距模块 | 驱动解析后的毫米数与状态 | 地址、刷新周期、无效值 |

今天的主角用 **ToF（Time of Flight，飞行时间）** 测距。芯片发出红外光脉冲，根据反射光的往返时间估计距离。光每纳秒约走 30 cm，白卡放在 30 cm 处，一来一回只要约 2 ns。这个时间由专用芯片测量。ESP32 通过 I2C 取结果，每秒读约 20 次就够这次实验用了。

:::sw 三种「成功」
总线地址得到 ACK，说明有设备应答。初始化成功，说明驱动完成了它检查的那几步。移动白卡，读数跟着变化而且量级正确，这才给了你测距功能正常的证据。就像一个接口能连上、能返回 JSON、返回的是正确订单，分别需要三条测试。
:::

## 13.2 四根线，先核对模块版本

准备第 11 章的经典 **ESP32-DevKitC（ESP32-WROOM-32 系列）**、已焊好排针的 **Pololu #2490 VL53L0X**、四根短线、直尺和一张哑光白卡。拔掉 USB，移除先前实验的外接 LED 和跳线。按引脚名接下图，图中顺序只为读图方便。

<figure class="fig">
<svg viewBox="0 0 640 242" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ESP32 的 3V3、GPIO21、GPIO22、GND 分别接 Pololu 2490 的 VIN、SDA、SCL、GND。模块自带 I2C 电平转换和上拉。">
  <rect x="16" y="16" width="156" height="198" rx="8" fill="#e9f0ee" stroke="#0c5563" stroke-width="1.5"/>
  <rect x="390" y="16" width="234" height="198" rx="8" fill="#fbf7ee" stroke="#8a8578" stroke-width="1.5"/>
  <text x="94" y="43" text-anchor="middle" class="big lb">ESP32-DevKitC</text>
  <text x="506" y="43" text-anchor="middle" class="big lb">VL53L0X · Pololu #2490</text>
  <path d="M32 55H156M406 55H608" stroke="#c7c2b6"/>
  <g text-anchor="end" class="lb">
    <text x="154" y="83">3V3</text><text x="154" y="119">GPIO21</text><text x="154" y="155">GPIO22</text><text x="154" y="191">GND</text>
  </g>
  <g class="lb">
    <text x="408" y="83">VIN</text><text x="408" y="119">SDA</text><text x="408" y="155">SCL</text><text x="408" y="191">GND</text>
  </g>
  <g fill="none" stroke-width="2.2">
    <path d="M172 79H390" stroke="#a62d1d"/><path d="M172 115H390M172 151H390" stroke="#0c5563"/>
    <path d="M172 187H390" stroke="#272923"/>
    <path d="M172 115H390M172 151H390" class="anim-flow" stroke="#f5f4e7"/>
  </g>
  <g text-anchor="middle">
    <text x="281" y="71" class="wrn">3.3 V 供电</text><text x="281" y="107" class="acc">数据</text><text x="281" y="143" class="acc">时钟</text><text x="281" y="179">公共参考地</text>
    <rect x="465" y="97" width="143" height="72" rx="5" fill="#f2ead8"/>
    <text x="536" y="118" class="sml lb">板载上拉和电平转换</text><text x="536" y="138" class="sml">主控侧跟随 VIN</text><text x="536" y="156" class="sml">芯片侧约 2.8 V</text>
    <text x="320" y="234" class="sml mut">本实验留空 VDD、XSHUT、GPIO1。换模块时重新核对引脚和上拉接到哪一路。</text>
  </g>
</svg>
<figcaption>只接四根线。沿着最上面一根线读过去，就能判断这块载板主控侧的 I2C 高电平。虚点标出两根通信线。</figcaption>
</figure>

[这块载板的引脚表与原理图](https://www.pololu.com/product/2490)里有一条很容易跳过的信息。板上有稳压器，也有 I2C 电平转换器，**主控侧的上拉接到 VIN**。因此这里用 3V3 给 VIN 供电。若把 VIN 改接 5 V，主控侧的 SDA 和 SCL 也会被拉向 5 V，可能损坏 ESP32。VDD 是板上约 2.8 V 的稳压输出，本实验让它空着。

:::warn 外形相近，接口也会变
先确认芯片末尾写的是 L0X。外形相近的 VL53L1X 需要另一套驱动。其他厂家的载板要另查原理图，尤其是上拉接到哪一路。资料不明时，先让信号线与主控断开，核实供电和静态电平后再断电接线。保留光学组件原状，勿对眼使用。
:::

接好后复查极性，插入 USB。用第 7 章的 I2C 扫描程序确认 **7 位地址 `0x29`**。逻辑分析仪若显示总线上的完整首字节，写是 `0x52`，读是 `0x53`。把它们右移一位，两个结果都是 `0x29`。最低位用来区分读写。

## 13.3 第一条带状态的距离数据

沿用 Arduino IDE 的 **ESP32 Dev Module** 和 Espressif 的 **Arduino-ESP32 3.x** 板卡包。下面三章以 3.2.1 的 API 为例。在库管理器里搜 `VL53L0X`，选作者 **Pololu** 的 **1.3.1**。新建独立草图，替换全部默认内容，上传后把串口监视器调到 **115200**。如果错过开头，按一次 EN。

```cpp title="tof_read.ino"
#include <Wire.h>
#include <VL53L0X.h>

VL53L0X tof;

void setup() {
  Serial.begin(115200);
  if (!Wire.begin(21, 22, 100000)) {
    Serial.println("ERROR Wire.begin");
    while (true) delay(1000);
  }
  Wire.setTimeOut(50);   // 单次 I2C 事务，单位 ms
  tof.setTimeout(150);   // 等待测量就绪，单位 ms
  if (!tof.init()) {
    Serial.println("ERROR tof.init: check 0x29");
    while (true) delay(1000);
  }
  tof.startContinuous(50);
  Serial.println("READY interval_ms=50");
}

void loop() {
  uint16_t mm = tof.readRangeContinuousMillimeters();
  bool timedOut = tof.timeoutOccurred();
  if (timedOut || tof.last_status != 0) {
    Serial.println("ERROR timeout or I2C");
    delay(100);
    return;
  }
  const char *state = (mm >= 50 && mm <= 1000) ? "OK" : "OUT";
  Serial.printf("%s mm=%u\n", state, unsigned(mm));
}
```

`Wire.begin` 选总线引脚和 100 kHz 时钟。`init()` 在驱动里完成配置与校准。要看驱动怎样从「地址」走到「毫米」，可以搜索 [Pololu 库源码](https://github.com/pololu/vl53l0x-arduino/blob/1.3.1/VL53L0X.cpp)里的 `readRangeContinuousMillimeters`。它轮询数据就绪标志、取出距离，再清除中断标志，让下一次测量有机会报到。

这里有两个容易混淆的 50 ms。`Wire.setTimeOut(50)` 管一次 I2C 事务，`startContinuous(50)` 设两次测量开始的目标间隔。程序可能在等数据，也可能在等总线。**150 ms 是库等待就绪的超时参数，整个函数还可能花时间在多次总线操作上。**

Table: 串口示例与下一步

| 可能看到的行 | 能下的结论 | 下一步 |
|---|---|---|
| `READY interval_ms=50` | 初始化通过 | 移动白卡，看后续读数 |
| `OK mm=203` | 在本实验的 50–1000 mm 窗口内 | 用尺子核对 |
| `OUT mm=1370` | 超出我们选的工作区 | 把白卡移回，检查遮挡 |
| `ERROR timeout or I2C` | 等待超时或最近一次 I2C 发送失败 | 检查总线与供电 |

`last_status` 只记录最近一次发送的状态，不能代表整次测量。数值落在窗口内也可能是误读。这个简化驱动适合桌面实验。涉及防撞等用途，应另做完整的测距状态检查、失效分析和独立保护。

## 13.4 给传感器写一条验收测试

:::lab 固定白卡，动一把尺子
1. 固定模块，让光窗高于桌面并朝向白卡。尺子的零点对准光窗所在平面，白卡与光轴垂直。
2. 把白卡放在 150 mm 处，等待读数稳定。复制连续 5 行，包含错误行。再放到 300 mm 处重复同样的动作。
3. 先看有没有错误，再对每组有效值排序，取中间那个。两组中位数应分别靠近两处刻度，后一组比前一组约大 150 mm。若两组都报 80 mm，先看看光窗前的杜邦线。
4. 保持距离，单独改变白卡倾角或换深色卡片，记录越界次数和读数跨度。这样才能把环境影响和程序修改分开。
:::

举个算例。尺子指向 150 mm，五次读数是 `149, 151, 612, 150, 148`。平均值是 242 mm，中位数是 150 mm。中位数帮你抵抗了一次离群值，却解释不了 612 从哪里来。保留原始日志，下次才知道它是否总在舵机动作时出现。

如果五次都是 158 mm，重复性很好，仍比尺子多了 8 mm。换到 300 mm 再看差值，先检查量尺起点。**分辨率、重复性、准确度**分别回答能分几格、重复测有多散、与参考值差多少。显示单位是毫米，不能据此许诺误差只有 1 mm。

## 13.5 出错时，沿信号走一遍

1. **断电检查。** 核对 VIN 与 VDD、SDA 与 SCL。断开所有电源后，才用通断档检查两端 GND 和各根导线。
2. **上电量静态值。** 用直流电压档，黑笔接模块 GND，先量 VIN，再在总线无通信时量 SDA 和 SCL。预期都在 3.3 V 附近。若信号线异常偏高，立即断电核对上拉电源。
3. **扫地址。** 只留一块模块，使用 GPIO21、GPIO22 和 100 kHz。空闲为高但没有 ACK，检查引脚映射、焊点和总线波形。空闲为低还可能是短路或某个器件一直在拉低。
4. **查驱动和目标。** 有 ACK 却初始化失败，核对芯片和库。初始化成功却读数异常，检查镜头保护膜、视场和环境光。只有接上舵机才掉线，回到供电和地线的检查。

:::tip 两颗模块都叫 0x29 怎么办
这块载板给 XSHUT 加了约 2.8 V 上拉，没有给它做电平转换。用两个独立 GPIO，分别只在「输出低」与「高阻输入、关闭内部上拉」之间切换。先把两颗都拉低，再释放第一颗，等它启动、初始化，用 `setAddress(0x30)` 改到一个空闲地址。释放第二颗，保留它的默认地址。最后应扫到两个地址。传感器复位后地址会恢复，启动流程要重新分配。详见 [载板的 XSHUT 说明](https://www.pololu.com/product/2490)。
:::

## 本章小结

- 读模块资料时，分开查供电范围、信号电平和数据协议。
- 一次 ACK、一个有效数字和一次可重复的测距实验，提供的证据逐级增加。
- 保存每条样本的状态。下一章学会发出动作，第 15 章再决定哪些样本可以触发动作。

**练习 13-1**　你买了一块标着「3.3–5 V 兼容」的 I2C 模块，按资料确认可用 3.3 V 供电，接 ESP32 后却扫不到设备。请列出排查步骤。空闲时 SDA 对 GND 为 0 V，可能有哪些原因？若 SDA 和 SCL 都为 3.3 V，能否断定只剩地址问题？（参考答案见附录 C。）
