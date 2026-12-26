<!--meta
updated: 2026-12-27
change: 增加舵机实物对照、分步上电和空载验收。
part: IV
num: 14
title: 舵机：把脉宽变成角度
subtitle: 从一根控制线到一条舵机总线
lead: 桌上有两颗几乎一模一样的舵机。收到同样的脉冲，一颗挪了一小步就停住，另一颗却一直转。买之前看清型号尾巴上的字母，比在代码里多加十条日志更有用。
goals: 认识位置舵机与连续旋转舵机 | 分清动力电源、公共地和控制信号 | 把微秒换算为 LEDC 计数，验证一次小幅动作 | 估算负载电流，读懂总线舵机的 ID 与反馈
seo_title: 用 ESP32 控制 FS90 舵机角度
description: 脉宽不变，只改周期，舵盘会转吗？在互动实验中对比占空比和目标位置，区分 FS90 与 FS90R，再把脉宽换算成 ESP32 的 LEDC 计数。
-->

## 14.1 三根线，两条供电路径

本章选 **飞特 FEETECH FS90**。它是位置舵机，内部有电机、减速齿轮、位置传感器和控制电路。给它一个位置目标，它会比较目标与当前角度，驱动电机减小误差。型号多一个 R 的 **FS90R** 是连续旋转款，同样的信号控制旋转方向和速度。先对照 [型号说明和实物图](https://www.pololu.com/product/2818)。

本实验继续用 USB 给 ESP32 供电，给一颗空载 FS90 另备一路 **5 V 稳压、具有限流保护、能提供 1 A** 的低压电源。用有明确正负标识、额定电流足够的舵机转接线。关掉输出，确认电源可与开发板共地。按下表逐根辨认，线色只作提示。

Table: 位置舵机接线，断电后再改动

| 引线 | 接点 | 这根线做什么 |
|---|---|---|
| V+，常见红色 | 独立电源 +5 V | 给控制电路和电机供电 |
| GND，常见棕或黑 | 独立电源负极，另接 ESP32 GND | 电机电流回电源，信号有共同参考 |
| SIG，常见橙或黄 | ESP32 GPIO18 | 接收 3.3 V 脉冲，FS90 支持此电平 |

<figure class="fig">
<svg viewBox="0 0 640 258" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="USB 给 ESP32 供电，GPIO18 向 FS90 发脉冲。外部电源正负两根粗线接舵机，ESP32 GND 单独接外部负极。">
  <rect x="16" y="29" width="150" height="170" rx="7" fill="#e9f0ee" stroke="#0c5563" stroke-width="1.6"/>
  <text x="91" y="52" text-anchor="middle" class="big lb">ESP32</text>
  <text x="91" y="70" text-anchor="middle" class="sml mut">USB 供电</text>
  <text x="149" y="100" text-anchor="end" class="lb">GPIO18</text><text x="149" y="179" text-anchor="end" class="lb">GND</text>
  <rect x="490" y="29" width="135" height="170" rx="7" fill="#fbf7ee" stroke="#8a8578" stroke-width="1.6"/>
  <text x="557" y="52" text-anchor="middle" class="big lb">FS90</text>
  <text x="557" y="70" text-anchor="middle" class="sml mut">位置舵机</text>
  <text x="505" y="100" class="lb">SIG</text><text x="505" y="140" class="lb">V+</text><text x="505" y="179" class="lb">GND</text>
  <path d="M166 96H490" stroke="#0c5563" stroke-width="2.2"/>
  <text x="328" y="80" text-anchor="middle" class="acc lb">3.3 V 控制信号</text>
  <path d="M233 53H244V31H257V53H336V31H350V53H429" fill="none" stroke="#0c5563" stroke-width="1.8"/>
  <rect x="250" y="115" width="130" height="85" rx="5" fill="#f3efe4" stroke="#8a8578" stroke-width="1.4"/>
  <text x="311" y="149" text-anchor="middle" class="lb">外部 5 V</text><text x="311" y="168" text-anchor="middle" class="sml mut">稳压 · 限流</text>
  <text x="361" y="141" class="big wrn lb">+</text><text x="361" y="180" class="big lb">−</text>
  <path d="M380 136H490" stroke="#a62d1d" stroke-width="3.8"/><path d="M380 175H490" stroke="#272923" stroke-width="3.8"/>
  <path d="M166 175H207V221H414V175" fill="none" stroke="#272923" stroke-width="1.7"/><circle cx="414" cy="175" r="4" fill="#272923"/>
  <text x="435" y="123" text-anchor="middle" class="sml wrn">+5 V</text>
  <text x="320" y="245" text-anchor="middle" class="sml">粗线承担电机电流。细地线给信号提供参考。两路电源的正极分开。</text>
</svg>
<figcaption>沿粗线从外部电源的正极出发，经过舵机回到负极。电机电流无需穿过开发板。再沿细地线回到 GPIO 的参考点，这就是共地。</figcaption>
</figure>

:::warn 先让轴上空无一物
移除第 11 章 GPIO18 上的 LED 和跳线，暂时收起测距模块。固定舵机外壳，先不装舵盘或连杆，留下充足转动空间。准备好随手能断开的动力开关。若持续嗡鸣、发热、卡住或主控反复复位，立即切断外部电源和 USB。不要用手硬拧输出轴，也不要故意堵转测电流。
:::

### 看懂手里那只三孔插头

捏住塑料外壳，沿着三根线从舵机端一直看到孔位。把带标记的舵机转接板或转接线放在旁边，对着实物图认出信号、正极和地。插头从接线面和插孔面看，左右会颠倒。先用纸条分别写上 SIG、+、−，等会儿插线时按字母核对。插头可以反着插进去的款式，尤其要再看一遍。

这次把图 14-1 摊在旁边，先在纸上沿粗线画一个圈。电源正极到 V+，经舵机，从 GND 回到电源负极。然后再画两根细线，IO18 到 SIG，ESP32 的 GND 到电源负极。这样即使动的是舵机，电机的大电流也不用绕过开发板。**电源的 +5 V 只去舵机，不能接开发板的 5V、3V3 或 GPIO。**

今天只把转接线摆好。先把程序送进裸板、读到 READY，再断电接舵机。若外部电源的负端能否与电脑 USB 地相连还不清楚，先向仪器供应商确认，或只做本章的网页实验。

## 14.2 把 1.5 毫秒写进程序

舵机从脉冲的上升沿开始计时，到下降沿结束。我们选每 20 ms 重发一次，即 50 Hz。先用 1500 µs 作为参考位置，再把高电平延长 150 µs。控制器在两次脉冲之间做什么，交给 ESP32 上的 LEDC 硬件去安排。

<figure class="fig">
<svg viewBox="0 0 640 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="两条波形在零点同时上升，在 1500 微秒和 1650 微秒分别下降。">
  <text x="102" y="22" class="lb">放大每帧的前 2 ms</text>
  <rect x="462" y="36" width="36" height="112" fill="#f5e1bd"/>
  <path d="M102 30V152M222 30V152M342 30V152M462 30V152M582 30V152" fill="none" stroke="#c8c1b5" stroke-dasharray="3 4"/>
  <path d="M78 82H102V46H462V82H600" stroke="#0c5563" stroke-width="2.4" fill="none"/>
  <path d="M78 146H102V110H498V146H600" stroke="#a62d1d" stroke-width="2.4" fill="none"/>
  <text x="23" y="62" class="lb">待机</text><text x="23" y="126" class="lb">偏转</text>
  <text x="269" y="68" text-anchor="middle" class="acc lb">1500 µs</text>
  <text x="269" y="132" text-anchor="middle" class="wrn lb">1650 µs</text>
  <text x="480" y="22" text-anchor="middle" class="lb">+150 µs</text>
  <g text-anchor="middle" class="mut">
    <text x="102" y="174">0</text><text x="222" y="174">500</text><text x="342" y="174">1000</text><text x="462" y="174">1500</text><text x="582" y="174">2000 µs</text>
  </g>
</svg>
<figcaption>注意下降沿。两条波形画到 2 ms 就结束了，余下 18 ms 都保持低电平。下一帧同在 20 ms 时开始。</figcaption>
</figure>

经典 ESP32 在这个频率下可选 16 位计数。把一帧 20,000 µs 切成 65,536 份，每份约 0.305 µs。取离目标最近的整数，得到下表。换芯片时要重新核对可用分辨率。

| 位置命令 | 高电平时间 | 占空比 | 计数值 |
|---|---|---|---|
| 参考位置 | 1500 µs | 7.50% | `round(1500 × 65536 / 20000) = 4915` |
| 小幅偏转 | 1650 µs | 8.25% | `round(1650 × 65536 / 20000) = 5407` |

**脉宽到角度没有通用换算表。** 换一颗舵机，连旋转方向都可能反过来。即使同一型号，装上舵盘时错开一齿，标尺读数也会变。需要角度时，先在安全的小范围内做实测标定。参看 [Pololu 的示波器实测](https://www.pololu.com/blog/17/servo-control-interface-in-detail)。

### 网页里动一次，想清楚要看哪一项

在下方实验里，先保持 1500 µs、20 ms，点「保存当前值作对照」。把周期改成 25 ms。频率从 50 Hz 变成 40 Hz，占空比从 7.5% 变成 6%，脉冲的高电平仍是 1500 µs。再把周期换回 20 ms，只改脉宽到 1650 µs。哪一次图里的指针跟着变了？实际操作沿用 20 ms，不拿模型里的角度刻度当实物标尺。

## 14.3 让它只动一次

新建独立草图。先只接开发板，上传下面的程序，用 115200 打开串口监视器。看到 `READY` 后，拔掉 USB，再按图 14-1 连接断电的舵机和独立电源。代码用 [Arduino-ESP32 3.2.1 的 LEDC 接口](https://github.com/espressif/arduino-esp32/blob/3.2.1/cores/esp32/esp32-hal-ledc.h)，`ledcWrite` 的第一个参数填 GPIO 号。

```cpp title="servo_step.ino"
constexpr uint8_t SERVO_PIN = 18;

void haltTest() {
  Serial.println("ERROR LEDC: switch off servo power");
  while (true) delay(1000);
}

void moveToUs(uint16_t us) {
  uint32_t count = (uint32_t(us) * 65536U + 10000U) / 20000U;
  if (!ledcWrite(SERVO_PIN, count)) haltTest();
  Serial.printf("target_us=%u count=%lu\n", unsigned(us),
                (unsigned long)count);
}

void setup() {
  Serial.begin(115200);
  if (!ledcAttach(SERVO_PIN, 50, 16)) haltTest();
  if (!ledcWrite(SERVO_PIN, 0)) haltTest();
  Serial.println("READY: power servo, then send G");
}

void loop() {
  if (Serial.read() != 'G') {
    delay(10);
    return;
  }
  moveToUs(1500);
  delay(1200);
  moveToUs(1650);
  delay(1200);
  moveToUs(1500);
  Serial.println("DONE: holding 1500 us");
}
```

### 第一次接舵机，分成三次检查

1. **只看串口。** 文件名是 `servo_step.ino`。若编译器不认 ledcAttach，先核对有没有选错板型，或者沿用了 Arduino-ESP32 2.x。对照[乐鑫 LEDC 接口说明](https://docs.espressif.com/projects/arduino-esp32/en/latest/libraries/ledc.html)，本例把 18 号脚、50 Hz 和 16 位分辨率交给硬件。上传完成只看到 READY 是正常的。暂时不发 G，拔下 USB。
2. **只验电源。** 舵机和开发板都先不接。把外部电源设为 5.00 V，按电源、导线、转接头和舵机规格设置保护。手里的电源和整条供电线要能承受预期的启动电流。用直流电压档在电源线末端核对正负和实际电压。关输出，确认无残压。不能确认电流能力、保护或极性时就暂停。
3. **两路都断开再接。** 把 V+、GND 接到转接件标好的供电端，动力线直接回独立电源。用另一根线从独立电源负端接到开发板 GND。最后接 SIG 到 IO18。固定好插头和舵机外壳，再从 SIG 往回检查一次，确保信号线没有接到电源正极。走线远离输出轴。

打开串口监视器后，看清窗口里哪一栏是发送框，哪一块是向上滚动的接收区。在发送框里只输入一个大写英文字母 G，行尾可以选「无行结束符」。程序比较的是字符本身，小写 g 不会触发。等准备好再按回车，别在输入框里反复敲 G，每个留在缓冲区里的 G 都可能再启动一轮。

:::lab 发送一个大写 G
1. 接通 USB，等串口出现 `READY`。此时 GPIO18 为零占空比。清空轴周围的空间，打开独立 5 V 输出，上电瞬间也可能有轻微动作。
2. 在串口监视器发送一个大写 `G`。预期计数依次为 4915、5407、4915。观察轴是否小幅移动又返回。若启动时就在参考位置，第一条指令可能没有可见动作。
3. `DONE` 表示程序仍在发参考位置脉冲。结束时关掉动力电源，随即拔掉 USB。想装短小的塑料舵盘作指针，务必两路都断电后再装，留足转动间隙。
:::

`+ 10000U` 是给整数除法加半个分母，做到四舍五入。两次 `delay(1200)` 只用来让人看清动作。硬件仍每 20 ms 发一帧。日志证明程序送出了目标，轴实际走没走到，还要靠观察或位置反馈。

### 对着屏幕和转轴分别验一次

下面是按程序推算的串口内容。启动时 GPIO18 先保持低电平。发出一次 G 后，前两条目标各保持约 1.2 秒，最后一条持续保持。

```text title="servo_step.ino 的预期顺序"
READY: power servo, then send G
target_us=1500 count=4915
target_us=1650 count=5407
target_us=1500 count=4915
DONE: holding 1500 us
```

第一次先看空轴。若看不清转动而且电源状态正常，按上面步骤断掉两路电源，确认轴已停下，在轴附近贴一小段刻度纸。换上短而轻的配套塑料舵盘，按厂家方式固定，不接负载。检查整段转动范围没有障碍，按同一顺序重新测试。用笔在旁边纸上标出起点和偏转位置，下一章就能用它们核对指针。若轴在抖动、卡住或电源意外进入 CC，先关动力，不能靠加长指针去试。

## 14.4 电源预算与故障排查

[这颗 FS90 的规格页](https://www.pololu.com/product/2818/specs)给出一个有用的量级。经销商在 6 V 下测得堵转电流约 600 mA。它是样品在特定条件下的测试值，无法当成 5 V 下所有批次的上限。实验选 5 V、1 A 能力的电源是为了给短时启动留空间。供电能力、限流设定和实际消耗是三个数字。

算一笔账。若某段供电线和接头的往返电阻合计 0.4 Ω，瞬间电流 0.6 A，舵机端就会少掉 0.24 V。电源面板还显示 5.00 V，舵机端可能只剩 4.76 V。先降低线阻、核对峰值供电能力，再按器件建议加去耦。短暂跌落可能快到万用表看不见。

| 现象 | 先查哪里 | 如何缩小范围 |
|---|---|---|
| 没有 READY | 开发板与串口 | 关动力，确认波特率、板卡包、编译输出 |
| 打印三行计数，轴没动 | 舵机端供电、共地、信号 | 对照丝印。用逻辑分析仪量 GPIO18 对 GND 的高电平时间 |
| 动作时主控重启 | 回流路径、接线或供电跌落 | 两路断电，确认正极分开，粗线直接回动力电源 |
| 一直转 | 核对 FS90 和 FS90R | 关动力，看标签。连续旋转款要用速度控制 |
| 卡住或响个不停 | 机械干涉、超行程 | 立刻断电，拆下连杆，再回到空轴测试 |

## 14.5 多个关节怎样共用一根数据线

一颗普通三线位置舵机，主控从 SIG 发目标。若要知道十几个关节各自走到了哪儿，可以考虑带地址的总线舵机。以 [ROBOTIS XL330-M288-T 控制表](https://emanual.robotis.com/docs/en/dxl/x/xl330-m288/) 为例，先找到 ID、目标位置和当前位置，再看它们各自的范围、单位与读写权限。

它用半双工 TTL 串行总线。控制器发完最后一个停止位后，要及时释放数据线让舵机回复。初学时用与型号匹配的接口板和厂商工具。别把普通 USB 串口的 TX 与 RX 短接，也别把一种舵机的寄存器地址照搬给另一种。

Table: 两个关节的台架记录示例，实际 ID 按项目配置分配

| 机械标签 | 目标 ID | 单颗在线时检查 | 接入总线后检查 |
|---|---|---|---|
| 左关节 | 11 | 写 ID，重启后读回 11 | 点名 11，确认只有左侧应答和动作 |
| 右关节 | 12 | 写 ID，重启后读回 12 | 点名 12，确认方向和右侧标记相符 |

先断电换线，每次只接一颗分配 ID，核对通信参数和可读状态。合并总线后，先读状态，再让单个空载关节在已知安全范围内移动。把中立位置、正方向和软限位一起写进配置。总线舵机的中立位置用它的原生单位记录，上一节的 1500 µs 只对脉冲输入有意义。

## 本章小结

- 识别型号，分开动力和信号，确认公共参考地。
- 固定周期后再换算计数。先用小动作实测，别从极限位置开始。
- 多个关节需要逐个确认身份、方向、初始位置和行程。电源还要承受它们同时动作的负载。

**练习 14-1**　假设有 15 颗只允许按 6 V 供电的位置舵机，每颗正常转动约 0.8 A，堵转 2.5 A。① 全部同时转动时，要为持续电流和极端峰值分别做多少预算？注明余量假设。② 为什么换成满电 8.4 V 的 2S 锂电池直接供电会有危险？③ 上电前该做哪三项保护检查？只做纸面估算。（参考答案见附录 C。）
