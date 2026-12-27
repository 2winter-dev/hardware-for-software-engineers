<!--meta
updated: 2026-12-27
change: 用两次经过同一位置的记录读懂滞回，补上故障恢复、串口排错和通信耗时的推算。
part: IV
num: 15
title: 系统集成：从测距指针到 Microduck
subtitle: 用两道门槛，解决一根指针的抖动
lead: 白卡放在 20 cm 处，串口轮流报 199 和 201。每条数据都挺合理，指针却来回打摆子。要让两个单独正常的模块合起来也正常，你需要给「刚好在边界」和「这次没读到」各写一条规则。
goals: 把 VL53L0X 和 FS90 组装成桌面测距指针 | 用滞回减少阈值附近的反复切换 | 复现正常、越界和超时三类输入 | 从双足机器人的电源、反馈和时间预算理解系统边界
seo_title: ESP32 测距指针与 Microduck 系统设计
description: 把 VL53L0X 和 FS90 组合成测距指针。在三维模型中移动白卡，观察双阈值滞回如何减少抖动，再分析双足机器人 Microduck 的供电和时间预算。
-->

## 15.1 先把两张接线图叠起来

先约定作品该怎么动。把白卡推近，指针偏过去。拿远，指针回到原位。它只有两个位置，像一盏用指针表示亮灭的灯。距离从 150 mm 缩到 100 mm，指针不会跟着多转一点。

你需要前两章验证过的开发板、测距模块、位置舵机、独立低压电源和白卡。用小块胶带把直尺固定在桌面，传感器对准白卡。舵机装在一旁，塑料舵盘当指针。**指针的整个运动范围都要避开传感器视场**，否则每次转动它都可能量到自己。

<figure class="fig">
<svg viewBox="0 0 660 274" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="VL53L0X 经 GPIO21 和 22 与 ESP32 通信，GPIO18 驱动 FS90。USB 给开发板和传感器供电，外部 5 V 给舵机供电，三者共地。">
  <g stroke-width="1.6">
    <rect x="16" y="82" width="150" height="112" rx="6" fill="#fbf7ee" stroke="#8a8578"/>
    <rect x="254" y="82" width="148" height="112" rx="6" fill="#e9f0ee" stroke="#0c5563"/>
    <rect x="493" y="82" width="151" height="112" rx="6" fill="#fbf7ee" stroke="#8a8578"/>
  </g>
  <g text-anchor="middle">
    <text x="91" y="109" class="big lb">VL53L0X</text><text x="91" y="135">测白卡距离</text><text x="91" y="161" class="sml mut">约每 50 ms 更新</text>
    <text x="328" y="109" class="big lb">ESP32</text><text x="328" y="135">保留上一次状态</text><text x="328" y="161" class="sml mut">待机 / 靠近</text>
    <text x="568" y="109" class="big lb">FS90</text><text x="568" y="135">两处指针位置</text><text x="568" y="161" class="sml mut">每 20 ms 一帧</text>
    <text x="328" y="24" class="lb">USB</text><text x="568" y="24" class="wrn lb">独立 5 V</text>
    <text x="169" y="50" class="wrn">3V3 → VIN</text>
    <text x="210" y="124" class="sml acc">I2C</text><text x="210" y="159" class="sml">21 / 22</text>
    <text x="447" y="124" class="sml acc">脉冲</text><text x="447" y="159" class="sml">GPIO18</text>
    <text x="328" y="257" class="lb">公共 GND · 舵机回流直接接外部电源负极</text>
  </g>
  <g stroke="#a62d1d" fill="none" stroke-width="2.2">
    <path d="M328 34V82M254 98H236V60H91V82M568 34V82"/>
  </g>
  <path d="M166 137H254M402 137H493" stroke="#0c5563" stroke-width="2.5"/>
  <path d="M166 137H254M402 137H493" class="anim-flow" stroke="#e9f0ee" stroke-width="2"/>
  <path d="M91 194V222H568V194M328 194V222" fill="none" stroke="#282923" stroke-width="2"/>
  <circle cx="328" cy="222" r="3.5" fill="#282923"/>
</svg>
<figcaption>系统框图。I2C 一条线代表两根信号线，接线细节见图 13-1 和图 14-1。红色是供电路径，青色是信号，黑色是公共参考地。</figcaption>
</figure>

- **主控侧**沿用第 13 章。3V3 接 VIN，GND 接 GND，GPIO21 接 SDA，GPIO22 接 SCL。
- **动作侧**沿用第 14 章。GPIO18 接 SIG，舵机正负极直接接独立 5 V 电源，负极另接开发板 GND。两个电源的正极分开。
- **第一次运行**先只接开发板和传感器，观察串口。核对通过后，断开两路电源，接上固定好的空载舵机。所有改线都在断电时进行。

### 先照这张表摆一次桌面

在桌面左边放白卡和尺子，右边放固定好的舵机。把第 13 章的接线照片和第 14 章的两处刻度放在手边。开发板上的信号线一共只有三根，哪一根贴着 D，哪一根贴着 C，哪一根去舵机，顺着线能认出来就够了。

| 第几轮 | 接哪些线 | 暂时不接哪些线 | 这一轮只验证什么 |
|---|---|---|---|
| 第一轮 | 3V3 到 VIN，GND 到 GND，21 到 SDA，22 到 SCL | 舵机、信号线和独立电源都不接 | 串口输出的目标是否跟读数一致 |
| 第二轮 | 保留四根传感器线，18 到 SIG，另一只 GND 接独立电源负端，舵机两根动力线直达独立电源 | 独立电源的正端与开发板保持分开 | 真实指针能否跟着同一目标往返 |

手里的板子和本书一致时，可以把右排第 1 脚 GND 给传感器，第 7 脚 GND 留给舵机信号的参考地。接线前再看[第 11 章的排针图](ch11.html#ch11-1)。不要把两根母头叠在一根排针上。

## 15.2 给开关加一点记忆

第一版代码容易写成 `nearby = mm <= 200`。第二版分开定义「进入」和「退出」。白卡靠近到 **200 mm 或以内**时偏转，退到 **250 mm 或以外**时归位。中间的 50 mm 保留上次状态。这种让切换门槛随当前状态变化的办法叫**滞回**。

Table: 同一串输入，两版代码各发生了什么

| 白卡读数 | 单门槛 200 mm | 双门槛 200 / 250 mm | 第二版发出的脉宽 |
|---|---|---|---|
| 300 mm | 待机 | 待机 | 1500 µs |
| 221 mm | 待机 | 继续待机 | 1500 µs |
| 199 mm | 靠近 | 进入靠近 | 1650 µs |
| 201 mm | 待机 | 保持靠近 | 1650 µs |
| 198 mm | 靠近 | 保持靠近 | 1650 µs |
| 221 mm | 待机 | 保持靠近 | 1650 µs |
| 250 mm | 待机 | 回到待机 | 1500 µs |

**把两行 221 mm 单独圈出来。** 第一次，白卡从 300 mm 过来，还没碰到 200 mm 这道门槛，指针留在原位。第二次，卡片刚从 198 mm 退回来，还没退到 250 mm，指针继续偏着。程序只用一个布尔值，就能记住上次停在哪一边。

再看 199、201、198 这三行。单门槛版刚偏过去就回头，马上又偏过去。双门槛版只动一次。它没有把 201 改算成 199，也没等够三次再下结论。已经偏过去以后，它只关心一件事。读数退到 250 mm 了吗？

:::warn 归位也是一次运动
实验只接收 50–1000 mm 的读数。越界、超时或驱动报告总线错误，都清掉「靠近」状态，重新请求 1500 µs。这个动作只适用于无负载、没有机械干涉的桌面指针。载重机械臂突然回中可能撞人，切断力矩也可能让重物掉下来。此程序不能用于防撞、夹持或其他安全保护。
:::

### 先在网页里把两种结果都做出来

1. 点「重置实验」，按顺序点 `300 → 221 → 199 → 201 → 198 → 221 → 250`。图中高位表示靠近，低位表示待机。上面一行应该切换四次，下面一行只切换两次。
2. 再点 `199 → 221`，确认双门槛版仍然偏着。这次别动距离，只把测量状态切到「超时」，再切回「正常」。指针回到待机。刚才的故障已经清掉了旧状态，221 mm 还不够让它重新偏过去。
3. 要验证门槛到底包不包括端点，在滑块上试试 200 mm 和 250 mm。它们分别触发靠近和归位。想让指针保持上次的位置，读数得落在 201 到 249 mm 之间。

## 15.3 一份完整的联动草图

两路都断电，只接好上表第一轮的四根线。用 USB 连电脑，沿用第 13 章的板卡包和库。新建独立草图 `distance_pointer.ino`，把默认内容全部替换为下方程序。点对勾验证，再上传到练习板。串口仍选 115200。代码中 `nextNear` 只接收上次状态、样本和有效标志。以后要改门槛，先改这一个函数。

```cpp title="distance_pointer.ino"
#include <Wire.h>
#include <VL53L0X.h>

constexpr uint8_t SERVO_PIN = 18;
VL53L0X tof;
bool nearby = false;
bool armed = false;

bool nextNear(bool previous, uint16_t mm, bool valid) {
  if (!valid || mm < 50 || mm > 1000) return false;
  if (mm <= 200) return true;
  if (mm >= 250) return false;
  return previous;
}

void stopTest(const char *reason) {
  Serial.printf("STOP %s: switch off servo power\n", reason);
  while (true) delay(1000);
}

void setPulse(uint16_t us) {
  uint32_t count = (uint32_t(us) * 65536U + 10000U) / 20000U;
  if (!ledcWrite(SERVO_PIN, count)) stopTest("LEDC");
}

void setup() {
  Serial.begin(115200);
  if (!ledcAttach(SERVO_PIN, 50, 16)) stopTest("attach");
  setPulse(0);  // 等待操作者确认
  if (!Wire.begin(21, 22, 100000)) stopTest("Wire");
  Wire.setTimeOut(50);
  tof.setTimeout(150);
  if (!tof.init()) stopTest("tof.init");
  tof.startContinuous(50);
  Serial.println("READY: power servo, then send G");
}

void loop() {
  if (!armed) {
    if (Serial.read() != 'G') {
      delay(10);
      return;
    }
    armed = true;
    setPulse(1500);
  }

  uint16_t mm = tof.readRangeContinuousMillimeters();
  bool ok = !tof.timeoutOccurred() && tof.last_status == 0;
  bool valid = ok && mm >= 50 && mm <= 1000;
  nearby = nextNear(nearby, mm, valid);
  uint16_t us = nearby ? 1650 : 1500;
  setPulse(us);

  const char *state = !ok ? "ERROR" : !valid ? "OUT" :
                      nearby ? "NEAR" : "IDLE";
  Serial.printf("%s raw=%u target_us=%u\n", state,
                unsigned(mm), unsigned(us));
  if (!ok) delay(100);
}
```

**读这段程序，先找两个开关。** `armed` 记的是操作者有没有发过 `G`，`nearby` 记的是指针现在该不该偏转。第一次发 `G` 后，程序就一直读距离。上章发一次 G 只做一次往返，这次不用每挪一下白卡就再发一次。复位后两个值都回到 `false`。

假设上一轮已经靠近，这一轮读到了 221 mm。把它代进 `nextNear(true, 221, true)`，前面三条判断都没让函数提前返回，于是走到 `return previous`，结果仍是 `true`。下一行选出 1650 µs。若这一轮读数无效，第一条判断就返回 `false`，不必再猜 `mm` 里存着什么。

**等着读数的这段时间，指针会怎么样？** 读数函数还没返回时，LEDC 会继续输出上一次的命令。只有程序检测到错误，才会请求归位。若打印 `STOP`，程序已经停止推进，输出可能仍是旧值，立即切断动力。软件发出的指令不能代替独立的动力开关。

### 第一轮，舵机放在一边也能查程序

在串口监视器中找到 `READY: power servo, then send G`。第一轮没有舵机，独立电源始终关着，这时直接发送一次大写 G。若先看到 STOP，先查它后面写的是哪一步。Wire 或 tof.init 失败就回到[单独测距](ch13.html#ch13-5)，attach 或 LEDC 失败就检查[舵机程序和板型](ch14.html#ch14-3)。

下面是按给定样本推算的几行输出，实际读数会有波动，串口也会出现许多重复行。第一列告诉你程序选了什么状态，中间一列是刚读到的值，最后一列是要发给舵机的脉宽。

```text title="按移动顺序抽出的预期日志"
IDLE raw=300 target_us=1500
IDLE raw=221 target_us=1500
NEAR raw=199 target_us=1650
NEAR raw=221 target_us=1650
IDLE raw=250 target_us=1500
```

白卡经过门槛时，程序先读样本，再决定状态，最后写入脉宽。进入 NEAR 后，把白卡停在约 220 mm，看它能否保持 NEAR。接着把白卡退到约 300 mm，等显示 IDLE，再放回约 220 mm。这次应保持 IDLE。操作时留意中间有没有一条 ERROR 或 OUT，它们也会改写状态。

:::lab 先看日志，再看指针
1. 沿用第一轮的接法，已经发过 G 的程序会持续读取距离。把白卡放到约 300 mm，向前移动，再原路退回。先比对上表与串口的实测读数。判断用日志里的毫米数，尺子只作参考。
2. 再做一次。进入 `NEAR` 后把白卡移到 1 m 以外，确保视场里没有近处杂物。若出现 `OUT`，目标应为 1500 µs。再回到约 220 mm，应保持 `IDLE`。背景墙也可能被测到，距离超出窗口不一定造成通信超时。
3. 要稳定重现超时分支，在这个无舵机版本中临时把 `bool ok = ...` 那行换成 `bool ok = false;`。预期每行都是 `ERROR` 和 1500 µs。这只检验程序收到错误后的处理。恢复原代码，重新上传并验证。
4. 确认已恢复原程序。拔掉 USB，独立电源也关着，确认无残压，按第二轮接线。先接 USB，等 `READY`，检查指针周围没有障碍，再开舵机电源并发一次 `G`。从 300 mm 移到 150 mm，再回到 300 mm，应看到一次偏转、一次归位。重复三轮，检查是否复位或丢读数。结束时关动力，随即拔 USB。
:::

### 第二轮，给作品留一张合格记录

初次加上舵机，留意任何异常气味、卡顿、持续嗡鸣或电源意外限流，出现异常先关动力再拔 USB。正常时每个位置停一两秒，抄下真实读数和目测刻度。三轮都做完之后，关动力再拔 USB。试验中断就记下停在哪一步，不必为了填满表格强行继续。

| 每轮停靠点 | 日志应有的变化 | 指针该在哪里 | 你的三轮记录 |
|---|---|---|---|
| 从约 300 mm 开始 | IDLE，1500 µs | 第 14 章标出的参考位置 | ____ / ____ / ____ |
| 靠近到约 150 mm | NEAR，1650 µs | 偏转位置 | ____ / ____ / ____ |
| 往后退到约 220 mm | 保持 NEAR | 仍在偏转位置 | ____ / ____ / ____ |
| 回到约 300 mm | 回到 IDLE | 回到参考位置 | ____ / ____ / ____ |

**怎样算通过？** 三轮状态顺序都对，指针能回到纸上的标记，串口没有重新打印 READY，也没有意外的 ERROR 或 OUT。若只验证了网页，就把结论写成「网页状态切换符合预期，硬件未测」。

**拿到一行意料之外的日志，先看哪一列？** 按下面的次序，从读数查到实际动作。改接线前先关动力、拔掉 USB 并确认无残压。

| 你看到的现象 | 值得回头看的一步 |
|---|---|
| 白卡没动，`raw` 却在指针动时突然变小 | 挪开舵机和线束，排除遮挡。回到第一轮，单独重测传感器 |
| 同样是 `raw=221`，有时 `NEAR`，有时 `IDLE` | 往前翻几行，找最近一次过门槛的读数，或找有没有 `ERROR`、`OUT` |
| `target_us` 从 1500 变到 1650，轴却没动 | 目标已经变了，回到第 14 章，查独立电源、共地、IO18 和机械间隙 |
| 重新看到 `READY` | 程序重新走过初始化。先关动力查复位原因，别急着再发 G |

## 15.4 哪一段是闭环

串口明明说 `NEAR`，为什么还要在舵盘旁边贴一张刻度纸？ESP32 能读到白卡有多远，也知道自己发出了哪条指令。可舵机的三根线上，没有一根把实际角度送回 ESP32。刚才是你在替它检查这一点。把信号画成箭头，闭环的位置就清楚了。

<figure class="fig">
<svg viewBox="0 0 660 205" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="外部距离输入经 ESP32 变成脉冲，FS90 内部位置检测反馈给误差控制器。当前指针角度没有反馈到 ESP32。">
  <defs><marker id="fb15" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#0c5563"/></marker></defs>
  <rect x="269" y="13" width="378" height="179" rx="10" stroke="#8a8578" stroke-dasharray="5 4" fill="#fbf7ee"/>
  <text x="288" y="37" class="lb">FS90 内部</text>
  <g stroke="#0c5563" fill="#e9f0ee" stroke-width="1.4">
    <rect x="10" y="57" width="80" height="52" rx="5"/><rect x="126" y="57" width="96" height="52" rx="5"/>
    <rect x="290" y="57" width="112" height="52" rx="5"/><rect x="484" y="57" width="142" height="52" rx="5"/>
    <rect x="386" y="135" width="120" height="38" rx="5"/>
  </g>
  <g text-anchor="middle" class="lb">
    <text x="50" y="88">距离</text><text x="174" y="88">ESP32</text><text x="346" y="88">比较并控制</text>
    <text x="555" y="88">电机与输出轴</text><text x="446" y="159">位置检测</text>
    <text x="255" y="71" class="sml acc">脉冲</text>
  </g>
  <g stroke="#0c5563" stroke-width="2.1" fill="none" marker-end="url(#fb15)">
    <path d="M90 83H125"/><path d="M222 83H289"/><path d="M402 83H483"/>
    <path d="M555 109V154H507"/><path d="M386 154H346V110"/>
  </g>
</svg>
<figcaption>沿箭头走，能绕回去的是舵机内部的位置反馈。把舵机换成可回读角度的型号，主控还要在计算下一次命令时用上角度，才能形成外层位置闭环。</figcaption>
</figure>

## 15.5 进阶读图：Microduck 的十五个关节

把桌上这根指针扩成双足机器人，会多出三类约束。这里阅读 [Microduck 社区复刻工程](https://github.com/fanhao375/microduck-replica)的飞特版本，它使用 Radxa ZERO 3W 主控与 15 颗 HD-1910。其他分支的舵机、机械配合件和固件可能不同。下面是一份读图练习，动手搭整机请使用同一版本的装配说明、BOM 和校准工具。

Table: 打开项目的 3D 接线图后，分三次读

| 看哪条路径 | 桌面指针 | 双足机器人要追问什么 |
|---|---|---|
| 电源与回流 | 一颗舵机和 USB 分开 | 动力经哪些接头和分配板到各个关节？主控稳压支路能否承受瞬时跌落？ |
| 命令与反馈 | 一根 GPIO 发脉冲 | 总线 ID 怎样对应左右关节？回读位置和躯干 IMU 数据怎样参与姿态控制？ |
| 机械与保护 | 空载短指针 | 左右方向、零位和软限位在哪里定义？失联、跌倒和失去动力时由什么支撑机身？ |

[打开项目的 3D 接线图](https://fanhao375.github.io/microduck-replica/wiring3d/)，任选一条腿，分别追踪电源线和数据线。先只读图，不带电改线。实物调试时用机械支撑固定机身并留出关节活动空间。先核对单颗身份，再校准单关节和整条腿，最后按项目流程验证整机。不要把指针实验里的「出错回中」照搬过去。

### 一帧到底装得下多少通信

来做一个独立的纸面估算。假设要在 20 ms 里轮询 15 颗舵机，串口 1 Mbps，8N1，每颗请求和响应合计 24 字节。[第 7 章的 8N1](ch7.html#ch7-2) 每个字节要加 1 个起始位和 1 个停止位，所以 8 位数据在线上占了 10 位。1 Mbps 意味着每位占 1 µs。先算一颗，`24 × 10 = 240 µs`。再算一排，`15 × 240 = 3600 µs`，也就是 3.6 ms。

主控问完，还得等舵机接过数据线、组织回复。假设每颗多等 0.4 ms，光是等待就要 `15 × 0.4 = 6 ms`。加上传输，一共用掉 9.6 ms。剩下的 10.4 ms 还得留给姿态估计、计算、写目标和系统调度。

若每颗单独允许超时 4 ms，15 颗失联就可能耗掉 60 ms。实际设计还要给整轮读取一道截止时间，记录样本年龄、连续超时次数和整帧耗时。过期指令不集中补发，关键反馈失效时切到已验证过的保护流程。这里的 20 ms 是练习用的任务周期，与 FS90 的 20 ms 脉冲周期碰巧相同，两者互不约束。

## 本章小结

- 让两个模块合作，要写清正常输入、边界状态和失败时的输出。
- 滞回靠上一次状态抑制反复切换，测距信号与位置反馈各有作用。
- 从一颗舵机扩到十五颗，电流、通信耗时和机械风险都要重新计算。把你的接线表、程序版本和验收日志留下来，下一章会用到。

**练习 15-1**　一套假设的 15 关节系统，舵机待机、站立和瞬时最大电流分别为每颗 20 mA、0.6 A、2.5 A。母线按 7.4 V 计算，舵机由母线供电，主控需要 5 V、5 W，由效率 90% 的降压器供电。① 分别求舵机支路的三种电流、降压器输入和输出电流、站立时母线总电流。哪些值关系到持续负载和瞬态能力？② 若目标周期 20 ms，一次读取却用去 35 ms，会发生什么？你会怎样修复？（参考答案见附录 C。）
