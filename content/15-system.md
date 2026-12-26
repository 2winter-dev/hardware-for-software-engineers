<!--meta
part: IV
num: 15
title: 系统集成：从测距指针到 Microduck
subtitle: 用两道门槛，解决一根指针的抖动
lead: 白卡放在 20 cm 处，串口轮流报 199 和 201。每条数据都挺合理，指针却来回打摆子。要让两个单独正常的模块合起来也正常，你需要给「刚好在边界」和「这次没读到」各写一条规则。
goals: 把 VL53L0X 和 FS90 组装成桌面测距指针 | 用滞回消除阈值附近的反复切换 | 复现正常、越界和超时三类输入 | 从双足机器人的电源、反馈和时间预算理解系统边界
seo_title: ESP32 测距指针与 Microduck 系统设计
description: 把 VL53L0X 和 FS90 组合成测距指针。在三维模型中移动白卡，观察双阈值滞回如何减少抖动，再分析双足机器人 Microduck 的供电和时间预算。
-->

## 15.1 先把两张接线图叠起来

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

同样是 221 mm，两次得到的输出不同。只写一条 `assert(221 → 待机)` 会漏掉半个需求。测试要带上初始状态和输入顺序。

:::warn 归位也是一次运动
实验只接收 50–1000 mm 的读数。越界、超时或驱动报告总线错误，都清掉「靠近」状态，重新请求 1500 µs。这个动作只适用于无负载、没有机械干涉的桌面指针。载重机械臂突然回中可能撞人，切断力矩也可能让重物掉下来。此程序不能用于防撞、夹持或其他安全保护。
:::

## 15.3 一份完整的联动草图

新建一个草图，使用第 13 章的板卡包和库，串口仍为 115200。代码中 `nextNear` 只接收上次状态、样本和有效标志。以后要改门槛，先改这一个函数。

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

一条容易忽略的边界是**等待期间**。读数函数还没返回时，LEDC 会继续输出上一次的命令。只有程序检测到错误，才会请求归位。若打印 `STOP`，程序已经停止推进，输出可能仍是旧值，立即切断动力。软件发出的指令不能代替独立的动力开关。

:::lab 先看日志，再看指针
1. 只接主控和测距模块，上传后，把白卡放到约 300 mm。看到 `READY` 后发大写 `G`。向前移动白卡，再原路退回。先比对上表与串口的实测读数。判断用日志里的毫米数，尺子只作参考。
2. 再做一次。进入 `NEAR` 后把白卡移到 1 m 以外，确保视场里没有近处杂物。若出现 `OUT`，目标应为 1500 µs。再回到约 220 mm，应保持 `IDLE`。背景墙也可能被测到，距离超出窗口不一定造成通信超时。
3. 要稳定重现超时分支，在这个无舵机版本中临时把 `bool ok = ...` 那行换成 `bool ok = false;`。预期每行都是 `ERROR` 和 1500 µs。这只检验程序收到错误后的处理。恢复原代码，重新上传并验证。
4. 断电接舵机。先接 USB，等 `READY`，再开舵机电源并发 `G`。从 300 mm 移到 150 mm，再回到 300 mm，应看到一次偏转、一次归位。重复三轮，检查是否复位或丢读数。结束时关动力，随即拔 USB。
:::

若日志稳定但轴乱动，回到第 14 章查供电、共地与机械干涉。若日志也来回切换，先断电取下舵机，确认光路和测距，再看动作时是否引入供电噪声。

## 15.4 哪一段是闭环

这台指针能响应白卡。它知道白卡离自己多远，却没有测量自己实际转过多少度。把信号画成箭头，闭环的位置就清楚了。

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

来做一个独立的纸面估算。假设要在 20 ms 里轮询 15 颗舵机，串口 1 Mbps，8N1，每颗请求和响应合计 24 字节。仅线上传输就占 `15 × 24 × 10 / 1,000,000 = 3.6 ms`。如果每颗还要等 0.4 ms 换向和处理，总共已用掉 9.6 ms。剩下的 10.4 ms 还得留给姿态估计、计算、写目标和系统调度。

若每颗单独允许超时 4 ms，15 颗失联就可能耗掉 60 ms。实际设计还要给整轮读取一道截止时间，记录样本年龄、连续超时次数和整帧耗时。过期指令不集中补发，关键反馈失效时切到已验证过的保护流程。这里的 20 ms 是练习用的任务周期，与 FS90 的 20 ms 脉冲周期碰巧相同，两者互不约束。

## 本章小结

- 让两个模块合作，要写清正常输入、边界状态和失败时的输出。
- 滞回靠上一次状态抑制反复切换，测距信号与位置反馈各有作用。
- 从一颗舵机扩到十五颗，电流、通信耗时和机械风险都要重新计算。把你的接线表、程序版本和验收日志留下来，下一章会用到。

**练习 15-1**　一套假设的 15 关节系统，舵机待机、站立和瞬时最大电流分别为每颗 20 mA、0.6 A、2.5 A。母线按 7.4 V 计算，舵机由母线供电，主控需要 5 V、5 W，由效率 90% 的降压器供电。① 分别求舵机支路的三种电流、降压器输入和输出电流、站立时母线总电流。哪些值关系到持续负载和瞬态能力？② 若目标周期 20 ms，一次读取却用去 35 ms，会发生什么？你会怎样修复？（参考答案见附录 C。）
