<!--meta
updated: 2026-12-31
change: 增加在线指针日志检查。拿同一个 221 mm 读数做两次实验，分清程序要指针去哪里、指针实际停在哪里。
part: IV
num: 15
title: 系统集成：做一根桌面测距指针
subtitle: 白卡没动，指针怎么来回摆？
lead: 把白卡固定在直尺的 20 cm 处。测距模块一会儿报 199 mm，一会儿报 201 mm，相差才两毫米。可要是约定「不超过 200 mm 就偏转，超过就归位」，指针就会在两个位置之间来回跳。怎样让它安静下来，又能在你拿走卡片时及时回去？
goals: 把 VL53L0X 和 FS90 组装成桌面测距指针 | 用滞回减少阈值附近的反复切换 | 复现正常、越界和超时三类输入 | 用 Python 复查串口记录，找到指针第一次选错位置的时刻
seo_title: ESP32 桌面测距指针接线、编程和调试
description: 用 ESP32、VL53L0X 和 FS90 搭一根桌面测距指针。先在三维模型里试两道门槛，再分两轮接线、上传程序，用 Python 检查超时后第一条指令。
-->

## 15.1 先把两张接线图叠起来

这次做一根只指两个位置的指针。白卡靠近，指针偏过去，表示「近」。白卡退远，指针回到原位，表示「待机」。从 150 mm 再挪近到 100 mm，指针也不会多转一点。你可以在纸上写好这两个词，等会儿贴在舵盘旁边。

手边没有器材，也能做[白卡实验](#lab)，再拿[一份有错的日志](#ch15-5)练习排查。如果打算接线，先翻出第 13 章白卡往返的读数，以及第 14 章舵盘停过的两个位置。哪一份还没有，就先回去单独试那一件。想直接看双足机器人，可以跳到[第 20 章 Microduck](ch20.html)。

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

在桌面左边放白卡和尺子，右边放固定好的舵机。把第 13 章的接线照和第 14 章的接线照并排放好。贴着 D 和 C 的两条信号线去传感器，第三条从 IO18 去舵机。第一轮先把第三条放在桌上，不接入电路。

| 第几轮 | 接哪些线 | 暂时不接哪些线 | 这一轮只验证什么 |
|---|---|---|---|
| 第一轮 | 3V3 到 VIN，GND 到 GND，21 到 SDA，22 到 SCL | 舵机、信号线和独立电源都不接 | 串口输出的目标是否跟读数一致 |
| 第二轮 | 保留四根传感器线，18 到 SIG，另一只 GND 接独立电源负端，舵机两根动力线直达独立电源 | 独立电源的正端与开发板保持分开 | 真实指针能否跟着同一目标往返 |

手里的板子和本书一致时，可以把右排第 1 脚 GND 给传感器，第 7 脚 GND 留给舵机信号的参考地。接线前再看[第 11 章的排针图](ch11.html#ch11-1)。不要把两根母头叠在一根排针上。

## 15.2 给开关加一点记忆

先试一个最简单的写法 `nearby = mm <= 200`。用纸遮住下表右边两列，从上往下读。每遇到一次「待机」和「靠近」互换，就在纸上画一笔。白卡只往返了一趟，指针得动几次？

再看右边两列。这次，指针在原位时，只有读数到 **200 mm 或以内**才偏转。已经偏转了，就等读数到 **250 mm 或以外**再归位。两道门槛之间，指针保持原来的状态。这种让切换门槛随当前状态变化的办法叫**滞回**。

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

先断开两路电源，只接好上表第一轮的四根线。用 USB 连电脑，沿用第 13 章的板卡包和库。新建独立草图 `distance_pointer.ino`，把默认内容全部替换为下方程序。点对勾验证，再上传到练习板。串口监视器选 115200 波特。

第一次看代码，可以从 `nextNear` 读起。它只回答「这次该不该偏转」，需要知道三件事。上次该偏转吗？这次读到多少毫米？这次读数能用吗？把这三个答案代进去，就能用纸笔跟着程序走一遍。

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

**两份程序开头一模一样，怎么认出来？** 第 14 章的 `servo_step.ino` 和这里的 `distance_pointer.ino` 都会打印 `READY: power servo, then send G`。只看这行，分不清刚才有没有传错程序。第一轮没有舵机，独立电源始终关着。把白卡固定在 300 mm，按一下 EN，看到这次启动的 `READY: power servo, then send G` 后，发送一次大写 G。

| 从按 EN 开始观察 | 板上更像是哪一份 | 怎么办 |
|---|---|---|
| 三行 `target_us=… count=…`，接着出现 `DONE` | 第 14 章的往返程序 | 保持舵机断开，核对 IDE 正打开的文件名和端口。重新上传本章草图 |
| 不断有 `OK mm=…`，移动卡片，数值跟着变 | 第 13 章的测距程序，没发 G 时就会报数 | 保留这份能测距的程序，另开本章草图，确认上传成功 |
| 连续出现 `IDLE raw=… target_us=…`，靠近后变成 `NEAR` | 本章的联动程序 | 再做一次往返，核对两个门槛 |

**把卡片放好再按 EN** 还有一个原因。`setup()` 里先有 `startContinuous(50)`，后有 READY。等你发 G 时，传感器已经开工了。[库的读取函数](https://github.com/pololu/vl53l0x-arduino/blob/1.3.1/VL53L0X.cpp#L755-L776)检查结果是否就绪，程序没有给你刚取出的数标上测量时间。若在发 G 的同时才把白卡拿走，第一条记录未必代表拿走以后的场景。先保持卡片不动，等几条连续读数再移动。

如果刚启动就看到 STOP，先查它后面写的是哪一步，不发 G。Wire 或 tof.init 失败就回到[单独测距](ch13.html#ch13-5)，attach 或 LEDC 失败就检查[舵机程序和板型](ch14.html#ch14-3)。

下面几行是按给定读数推算的例子。先读中间的 `raw`，这是传感器交回来的数。再往左看程序选了哪个状态，最后看右边的 `target_us`，也就是发给舵机的目标脉宽，单位是微秒。真实读数会有波动，串口里也会有许多重复行。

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
3. 仍然不接舵机。把本章草图另存一份，临时把 `bool ok = ...` 那行换成 `bool ok = false;`。上传，等 READY，再发一次 G。此后每条测量记录都应为 `ERROR` 和 1500 µs。这一步只验证程序遇到报错后会怎么做。遇到真实的通信超时，程序能不能及时发现，还没试过。换回原文件重新上传，发 G 后应能再次得到 IDLE 和 NEAR。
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

串口明明说 `NEAR`，为什么还要在舵盘旁边贴一张刻度纸？ESP32 能读到白卡有多远，也知道自己发出了哪条指令。可舵机的三根线上，没有一根把实际角度送回 ESP32。刚才是你在替它检查这一点。

舵机自己倒是一直在检查。它把输出轴的位置和目标位置作比较，差得远就继续转，转过头了就往回调。实际位置又影响了下一次动作，这一圈就叫**闭环**。沿图里的箭头走一圈，看看这条路经过 ESP32 吗？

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

**检查箭头，能看出程序不知道什么。** 假设你在第一轮只接了传感器，桌上没有舵机。现在 ESP32 读到 150 mm，照样会打印 `NEAR raw=150 target_us=1650`。第二轮舵机接好并且确实偏转，日志可能一字不差。把图里 FS90 的虚线框整个遮住，看看还有哪根箭头能把轴的位置送回 ESP32？这就是为什么验收表里要给真实指针单留一列。

## 15.5 找出第一条错指令

想象你收到了朋友发来的六行记录。他说，测距偶尔报错，恢复后指针有时会莫名其妙地偏一下。你能指出哪一行最先暴露问题吗？

离线包的 `examples/pointer-check/` 里已经放好了两个文件，可以直接跳到运行那一步。想自己写，就从这里开始。下面是**故意写错一行的练习数据**。从刚启动、尚未靠近开始。把六行原样复制到一个空文件夹里，存成纯文本 `trial.txt`。

```text title="trial.txt"
IDLE raw=300 target_us=1500
NEAR raw=199 target_us=1650
NEAR raw=221 target_us=1650
ERROR raw=65535 target_us=1500
NEAR raw=221 target_us=1650
IDLE raw=300 target_us=1500
```

先遮住最右边一列，用手指代替舵盘。读到第 2 行，把手指偏过去。第 3 行让它留在那儿。第 4 行先看见的是 `ERROR`，不用再猜 65535 表示多远，按约定把手指收回来。接下来又是 221 mm。这一次，手指该不该动？

### 让电脑替你逐行核对

在同一个文件夹里建一个 `check_pointer.py`，贴入下面的代码。只要有 Python 3.9 或更新版本就能运行，不用连开发板。比如看到 `NEAR raw=221`，检查程序会根据前一行判断这次该保持什么位置，再核对 `NEAR` 写得对不对。遇到 `ERROR` 时，它会按报错处理，清掉之前的状态。

```python title="check_pointer.py"
import re
from pathlib import Path

rows = Path("trial.txt").read_text(encoding="utf-8-sig").splitlines()
if not rows:
    raise SystemExit("没有记录，请先保存 trial.txt")

near = False
for n, line in enumerate(rows, 1):
    match = re.fullmatch(r"(IDLE|NEAR|OUT|ERROR) raw=([0-9]+) target_us=([0-9]+)", line.strip())
    if not match:
        raise SystemExit(f"第 {n} 行格式不对，检查时间前缀、空行和重启记录")
    state, raw, target = match.groups()
    mm = int(raw)
    if state == "ERROR":
        near, expected = False, "ERROR"
    elif not 50 <= mm <= 1000:
        near, expected = False, "OUT"
    else:
        near = mm <= 200 or (near and mm < 250)
        expected = "NEAR" if near else "IDLE"
    us = 1650 if near else 1500
    if state != expected or int(target) != us:
        raise SystemExit(f"第 {n} 行应为 {expected}，目标 {us} µs。原文是 {line}")
print(f"{len(rows)} 行都符合规则")
```

在这个文件夹打开终端，运行 `python3 check_pointer.py`。Windows 装有 Python 启动器时可以用 `py -3 check_pointer.py`。若提示找不到文件，先检查当前文件夹内是否同时有这两个文件，文件名末尾有没有多一个 `.txt`。

没有 Python 时，直接在[指针日志检查](https://esp.2winter.com/?tool=pointer#13)里试这六行。程序根据上一行的状态推算下一行，能帮你找到最先偏离规则的位置。

第一次应停在第 5 行，提示应为 `IDLE`，目标 1500 µs。这就是你刚才把手指收回来以后的位置。把练习文件的第 5 行换成 `IDLE raw=221 target_us=1500`，再跑一次，应该看到「6 行都符合规则」。再试一次，只把这行末尾改成 1650。状态名虽然对了，检查器依旧能发现目标脉宽错了。

### 换成自己的记录

1. 保留练习文件。另建一个文件夹，把检查程序复制过去。按[第一轮的接法](#ch15-1)只接传感器，舵机和独立电源都不接。把白卡放到约 300 mm 处，从 `READY` 开始观察，发一次 G。
2. 等到出现 `IDLE`，把白卡移近，再退回。复制从发 G 后第一条状态开始的连续记录，另存为新文件夹里的 `trial.txt`。关掉监视器的时间前缀，不要把开头的 `READY` 放进去。中途再出现 `READY`，说明这段记录跨过了重启，先查重启原因。
3. 在新文件夹运行同一条命令。若报错，留下原件，单独摘出出错行和前几行。先核对程序版本、门槛、有没有漏抄中间一行。**只改刚才的练习数据，别为了通过检查去改实测记录。**

这个检查器信任日志报出的 `ERROR`，也假设记录连续。它能核对「给定这些输入，程序该发什么」，无法判断传感器有没有看错、串口有没有漏行、舵盘是否真的转了。想查漏行，可以接着做[第 18 章的心跳实验](ch18.html#ch18-3)。想把这次排查留给朋友，下一章会用到这份文件。

## 本章小结

- 让两个模块合作，要写清正常输入、边界状态和失败时的输出。
- 滞回靠上一次状态抑制反复切换，测距信号与位置反馈各有作用。
- 把记录从头走一遍，先找第一条出乎意料的命令。再拿舵盘旁边的刻度核对实际位置。

**想再往前走一步？** 下面的进阶练习先算一笔多关节系统的账。把电源画在左边，往右分两条路，一路直达舵机，一路经过降压器再到主控。只有回到分岔之前，才能把同一电压下的两路电流相加。题里的数字只供纸上练习。[第 20 章](ch20.html)会带你单独拆解 Microduck。

**练习 15-1**　一套假设的 15 关节系统，舵机待机、站立和瞬时最大电流分别为每颗 20 mA、0.6 A、2.5 A。母线按 7.4 V 计算，舵机由母线供电，主控需要 5 V、5 W，由效率 90% 的降压器供电。① 分别求舵机支路的三种电流、降压器输入和输出电流、站立时母线总电流。哪些值关系到持续负载和瞬态能力？② 若目标周期 20 ms，一次读取却用去 35 ms，会发生什么？你会怎样修复？（参考答案见附录 C。）
