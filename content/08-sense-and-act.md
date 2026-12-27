<!--meta
updated: 2026-12-27
change: 把电容挪近一列，看扇叶为什么会被卡住，电机电流又为什么会上升。
part: II
num: 8
title: 感知与动作
subtitle: 传感器、执行器与闭环控制
lead: 把旋钮停在正中，连续读十次，串口却打印出好几个相邻的数。要不要把它们平均？先弄清这个数字代表多宽的电压范围，再看看为了让读数平稳，会付出多少等待时间。
goals: 判断哪些信号要先转成电压，哪些要按协议读取 | 把 ADC 输出码换成电压范围，区分偏差和抖动 | 对比 LED 调光和舵机定位各看脉冲的哪个量 | 判断反馈是否有效，沿 H 桥画出电机换向和续流路径
seo_title: 从 ADC 采样到 PWM 输出与闭环控制
description: 同一个传感器电压，换一种 ADC 分辨率会读到几？用量化阶梯比较每格电压和输出码，再看控制器怎样根据反馈调整动作，延迟又如何引起振荡。
-->

## 8.1 传感器：把物理量变成电信号

拿出第 4 章的电位器。在纸上把电阻轨道两端分别接 3.3 V 和 GND，滑动端放在电阻的电气中点。若后面没有明显负载，滑动端对地就是 1.65 V。旋转时，上下两段电阻改变，输出电压也跟着变。要把这个连续变化的电压交给程序，可以用模数转换器，简称 ADC。

不同传感器给出的信息不一样。光敏电阻、热敏电阻直接改变的是阻值，可以先和固定电阻搭成分压器。模拟温度传感器可能直接给出随温度变化的电压。第 13 章的 VL53L0X 模块则通过 I2C 提供数字结果，还要结合状态判断这一次测量是否有效。买传感器时先看输出形式，才能知道该准备哪些引脚和程序。

**ADC 的分辨率**。假设理想 12 位模数转换器的满量程是 0–3.3 V，那么共有 `2¹² = 4096` 个编码，编号 0–4095，每级约 `3.3 / 4096 = 0.806 mV`，称为一个 LSB。分辨率只说台阶多高，准确度还取决于参考电压、偏移、非线性和噪声。

### 用三位 ADC 看清每个数字覆盖多宽

先把量程 0–3.3 V 分成 8 格。每格 `3.3 / 8 = 0.4125 V`。下面的实验采用从零开始编号、按区间向下取整的规则，输入 1.00 V 落在第 2 号格，范围从 0.825 V 到不足 1.2375 V。把输入调成 1.20 V，程序读到的还是 2。再升到 1.24 V，才会变成 3。

保留一组读数，把分辨率换成 12 位。输入相同，输出码一下变大了，因为每格变窄了。若把 3.3 V 恰好除以步长，会得到 4096，但最高只编到了 4095，所以模型在顶端封顶。

经典 ESP32 的 ADC 内部参考设计值约 **1.1 V**，芯片之间有差异。引脚可测范围还受衰减档影响。不能直接用 `raw × 3.3 / 4096` 得到实测电压。参考[乐鑫 ADC 校准说明](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/peripherals/adc/adc_calibration.html)。输入超过量程会饱和，超过引脚允许电压还可能损坏芯片。不要直接接入 5 V 信号。

带着这两个概念读下面的图。先从右边的实际值往回走，看传感器把什么量送回比较点。再从左边看控制器如何根据误差改变动作。第 8.5 节会把这条回路跑一遍。

<figure class="fig">
<svg viewBox="0 0 660 206" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="闭环控制系统框图">
  <defs><marker id="ah8" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#151515"/></marker></defs>
  <circle cx="52" cy="86" r="26" fill="#fff" stroke="#151515" stroke-width="1.3"/>
  <text x="52" y="84" text-anchor="middle" class="sml lb">r</text>
  <text x="52" y="98" text-anchor="middle" class="tiny mut">目标</text>
  <line x1="78" y1="86" x2="104" y2="86" stroke="#151515" stroke-width="1.5" marker-end="url(#ah8)"/>
  <circle cx="130" cy="86" r="22" fill="#e9f0ee" stroke="#0c5563" stroke-width="1.3"/>
  <text x="130" y="90" text-anchor="middle" class="sml acc">Σ</text>
  <text x="105" y="73" text-anchor="middle" class="tiny acc">+</text>
  <text x="113" y="120" text-anchor="middle" class="tiny wrn">−</text>
  <line x1="152" y1="86" x2="182" y2="86" stroke="#151515" stroke-width="1.5" marker-end="url(#ah8)"/>
  <text x="167" y="76" text-anchor="middle" class="tiny mut">误差 e</text>
  <rect x="186" y="60" width="96" height="52" rx="3" fill="#fff" stroke="#151515" stroke-width="1.3"/>
  <text x="234" y="82" text-anchor="middle" class="sml lb">控制器</text>
  <text x="234" y="98" text-anchor="middle" class="tiny mut">P / PI / PID</text>
  <line x1="282" y1="86" x2="312" y2="86" stroke="#151515" stroke-width="1.5" marker-end="url(#ah8)"/>
  <rect x="316" y="60" width="96" height="52" rx="3" fill="#fff" stroke="#151515" stroke-width="1.3"/>
  <text x="364" y="82" text-anchor="middle" class="sml lb">执行器</text>
  <text x="364" y="98" text-anchor="middle" class="tiny mut">舵机 / 电机 / 加热</text>
  <line x1="412" y1="86" x2="442" y2="86" stroke="#151515" stroke-width="1.5" marker-end="url(#ah8)"/>
  <rect x="446" y="60" width="100" height="52" rx="3" fill="#e9f0ee" stroke="#0c5563" stroke-width="1.3"/>
  <text x="496" y="82" text-anchor="middle" class="sml lb">被控对象</text>
  <text x="496" y="98" text-anchor="middle" class="tiny mut">身体 / 关节 / 温度</text>
  <line x1="546" y1="86" x2="606" y2="86" stroke="#151515" stroke-width="1.5" marker-end="url(#ah8)"/>
  <text x="580" y="76" text-anchor="middle" class="sml acc">y</text>
  <text x="580" y="102" text-anchor="middle" class="tiny mut">实际值</text>
  <polyline points="603,86 603,168 560,168" fill="none" stroke="#0c5563" stroke-width="1.4"/>
  <rect x="440" y="148" width="120" height="40" rx="3" fill="#fff" stroke="#0c5563" stroke-width="1.3"/>
  <text x="500" y="166" text-anchor="middle" class="sml">传感器（测量）</text>
  <text x="500" y="181" text-anchor="middle" class="tiny mut">编码器 / IMU / 温度计</text>
  <line x1="440" y1="168" x2="130" y2="168" stroke="#0c5563" stroke-width="1.4"/>
  <line x1="130" y1="168" x2="130" y2="109" stroke="#0c5563" stroke-width="1.4" marker-end="url(#ah8)"/>
  <text x="300" y="190" text-anchor="middle" class="tiny mut">反馈：测量值回到比较点，与目标相减</text>
  <line x1="460" y1="24" x2="460" y2="56" stroke="#a62d1d" stroke-width="1.4" marker-end="url(#ah8)"/>
  <text x="466" y="38" class="tiny wrn">扰动 d（负载、摩擦、风）</text>
</svg>
<figcaption>先沿上方箭头看到实际动作，再沿下方箭头读回测量值。如果这条回路断了，控制器怎样知道动作是否到位？</figcaption>
</figure>

## 8.2 采样、噪声与标定

### 先把五个数写出来

白卡固定在直尺的 200 mm 处。假设连续读到 `201、200、380、199、200`，单位都是毫米。均值是 `1180 / 5 = 236 mm`，排序后取中间那个数是 200 mm。一个孤立的异常值就把均值拉偏了 36 mm。先查那一次的状态码和时间戳，确认有没有超时，别急着把 380 删掉。若白卡真的在那一刻移开，滤波反而会掩盖一次真实变化。

若每 20 ms 取一次样本，最近五个值从最早到最新横跨 80 ms。做等权滑动平均时，窗口中心比当前时刻早了 40 ms。对缓慢变化的信号，可以用这 40 ms 粗估跟踪的滞后。另一种办法是第 2 章的一阶平滑 `y += (x − y) × α`，α 越小，对新读数的反应也越慢。

### 每次都多出几毫米怎么办

假设直尺 100 mm 处平均读到 105 mm，300 mm 处平均读到 309 mm。两点之间实际差 200 mm，传感器读数差 204 mm。若这段近似线性，可以先把 105 对齐到 100，再按比例缩放。

> `修正距离 = 100 + (原始距离 − 105) × 200 / 204`

原始值 207 mm 时，修正后恰好为 200 mm。现在把白卡放到**没参与拟合**的 150 mm、250 mm 两处复查。若两端准确而中间仍明显偏离，就要查安装基准、反射条件和非线性。无效样本不参与拟合，工作范围之外也不能随便套用这条直线。

采样本身还可能把快变化看成慢变化。每秒采 100 次，90 Hz 的正弦信号在相邻样本之间前进 0.9 圈，恰好像反方向退了 0.1 圈，可能被看成 10 Hz。这叫混叠。已知信号带宽时，采样率要高于最高频率的两倍，并给前端抗混叠滤波留出余量。混叠发生以后，仅从这些样本做平均无法还原原信号。

:::lab 动手实验 · 比较三种读数
先完成第 9、11 章。经典 ESP32 DevKitC V4，Arduino-ESP32 3.x。断电，把两只 10 kΩ 电阻串联在板上 3V3 与 GND 之间，中点接 ADC1 的 GPIO34。理论中点约 1.65 V。用万用表直流电压档记录中点对地读数，再上传程序。

```cpp title="adc_check.ino"
void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
  analogSetPinAttenuation(34, ADC_11db);
}
void loop() {
  int raw = analogRead(34);
  uint32_t mv = analogReadMilliVolts(34);
  Serial.printf("raw=%d  calibrated=%lu mV\n", raw, (unsigned long)mv);
  delay(250);
}
```

第二列应与万用表读数接近，第一列未必是 2048。两个函数分别采样，数值不会严格一一对应。若一直读 0 或满码，先断电查中点、接地与引脚编号。若结果稳定但总有偏差，简单平均也消不掉偏差。参阅 [Arduino-ESP32 ADC API](https://docs.espressif.com/projects/arduino-esp32/en/latest/api/adc.html)。
:::

## 8.3 怎样让程序发出的命令变成动作

先在纸上分开画控制线和供电线。控制线决定何时动，供电线提供动作所需的能量。下表电流只是常见量级，设计电源时要查手上型号的工作、启动和堵转条件。

| 执行器 | 怎么控制 | 需要驱动吗 | 有反馈吗 | 典型电流 |
|---|---|---|---|---|
| LED | 电压/电流，或 PWM 调光 | 串限流电阻或恒流 | 无 | 几 mA–几十 mA |
| 蜂鸣器 | 有源：通断；无源：方波频率 | 三极管/MOSFET | 无 | 几十 mA |
| 继电器 | 线圈通电吸合 | 三极管/MOSFET + 续流二极管 | 无 | 几十–几百 mA |
| 直流电机 | 电压 + PWM 调速，H 桥换向 | H 桥驱动芯片 | 无（除非加编码器） | 几百 mA–几 A |
| PWM 舵机 | 50 Hz，脉宽定角度 | 独立供电，核对信号门限 | 内部有电位器反馈 | 堵转 0.5–2 A |
| 总线舵机 | 串口协议写目标位置 | 总线 + 独立电源 | 回读字段依型号 | 查堵转规格 |
| 步进电机 | 按相序发脉冲 | 步进驱动芯片 | 开环（或加编码器） | 几百 mA–几 A |

## 8.4 PWM 调光看比例，舵机定位看时间

PWM（脉冲宽度调制）就是快速开关：固定周期，改变高电平占的比例（占空比）。

<figure class="fig">
<svg viewBox="0 0 660 206" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="舵机 PWM 脉宽与角度的对应关系">
  <text x="70" y="24" class="sml lb">舵机 PWM：周期固定 20 ms（50 Hz），只改脉宽</text>
  <g stroke="#d9d5cc" stroke-width="1">
    <line x1="60" y1="44" x2="60" y2="168"/><line x1="170" y1="44" x2="170" y2="168"/><line x1="280" y1="44" x2="280" y2="168"/>
    <line x1="390" y1="44" x2="390" y2="168"/><line x1="500" y1="44" x2="500" y2="168"/><line x1="610" y1="44" x2="610" y2="168"/>
  </g>
  <text x="16" y="62" class="sml lb">短</text>
  <polyline points="46,72 60,72 60,52 170,52 170,72 610,72" fill="none" stroke="#0c5563" stroke-width="2.2"/>
  <text x="180" y="54" class="tiny mut">1.0 ms</text>
  <text x="16" y="110" class="sml lb">中</text>
  <polyline points="46,122 60,122 60,102 225,102 225,122 610,122" fill="none" stroke="#0c5563" stroke-width="2.2"/>
  <text x="235" y="104" class="tiny mut">1.5 ms</text>
  <text x="16" y="158" class="sml lb">长</text>
  <polyline points="46,170 60,170 60,150 280,150 280,170 610,170" fill="none" stroke="#0c5563" stroke-width="2.2"/>
  <text x="290" y="152" class="tiny mut">2.0 ms</text>
  <text x="60" y="192" class="tiny mut">0 ms</text>
  <text x="170" y="192" text-anchor="middle" class="tiny mut">1</text>
  <text x="280" y="192" text-anchor="middle" class="tiny mut">2</text>
  <text x="390" y="192" text-anchor="middle" class="tiny mut">3</text>
  <text x="500" y="192" text-anchor="middle" class="tiny mut">4</text>
  <text x="610" y="192" text-anchor="end" class="tiny mut">5 ms</text>
</svg>
<figcaption>三条波形各自展示前 5 ms，余下 15 ms 保持低电平。只改变高电平持续时间。具体角度范围要看舵机型号和装配。</figcaption>
</figure>

- **位置舵机看脉宽**。周期 20 ms 时，1.5 ms 对应 `1.5 / 20 = 7.5%`，常在中位附近。若写成 50%，脉宽就长达 10 ms，远超常见范围。不要拿未知脉宽试机械极限。
- **调光看占空比**。假设限流后的 LED 亮时流过 6 mA，灭时电流为零，25% 占空比对应平均 1.5 mA。肉眼感受到的亮度不一定正好是四分之一。
- **总线舵机看协议**。通过数据帧设定目标位置，很多型号还能回读位置、温度等状态（见第 14 章）。

现在把周期从 20 ms 改成 10 ms，先只在纸上算。维持 7.5% 占空比，高电平缩短为 0.75 ms。若要保持 1.5 ms 脉宽，占空比反而得改成 15%。这就是把调光程序直接拿来控位置舵机容易出错的地方。实际舵机是否接受这个周期，要看手册，别把这组演算值直接发给它。

## 8.5 闭环：从误差到动作

开环控制按预定指令动作。闭环控制把测得的结果用于下一次调整。要先说清站在哪一层看。主控只给目标角度却不读反馈，在这一层是开环。普通位置舵机内部却能用电位器测角，自行闭环。

假设电机轴上有个编码器，可以测出实际转速。用目标转速减去测量值，得到误差。最简单的比例控制（P）把这个误差乘一个系数 Kp，得到输出命令。机械负载越重，维持转速需要的输出可能越大，单靠比例控制可能要保留一定误差才能提供这份输出。

积分项（I）累积过去的误差，微分项（D）关注误差变化的速度。实际调试先看测量是否可信、时间间隔是否稳定、输出是否碰到上限，再考虑增加控制项。若输出已经到了 100%，积分仍在往上累积，即使后来超过目标，输出也可能迟迟降不下来。要限制积分累积，另外设置独立的机械限位、过流保护和停机手段。

:::sw 把控制循环手算两拍
假设目标转速为 100 转/分，第一次测得 70。纯比例控制的增益为每差 1 转/分输出 2 个百分点，输出就是 60%。下一拍测到 92，输出降为 16%。若传感器滞后一拍，控制器仍看到 70，就会多维持一拍 60%。延迟、增益与惯性叠加，便可能冲过目标。若测量无效或超时，进入预先设计的安全状态，别把无效值当成零转速。
:::

## 8.6 H 桥：让电机正反转

在[电机起动实验](lab.html?demo=motor)里，按一次「+1 s」，看 M1 的转速和电流。再到[扇叶受阻的例子](lab.html?demo=jam)里做同样的事。轴不动了，为什么电流反而大了十几倍？点选 M1，看「反电动势」。沿着[这张换孔表](lab.html#lab-7)把电容挪开，再试一次。真实电机运转时不要触碰扇叶。

直流电机要正反转，需要把电机的两端电压「掉个头」。四个开关组成 H 桥：

<figure class="fig fig-pair-fig" id="scene-bridge">
<div class="pair">
<div class="pair-pane abstract">
<span class="pair-tag">抽象电路图</span>
<svg viewBox="0 0 660 246" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="H 桥的两条桥臂，S1 和 S4 闭合，电流从左到右穿过电机">
  <path d="M170 32H490 M170 212H490 M224 32V212 M436 32V212 M224 122H436" fill="none" stroke="#151515" stroke-width="1.8"/>
  <path d="M224 32V122H436V212" stroke="#0c5563" stroke-width="3" fill="none" class="anim-flow"/>
  <path d="M278 115L290 122L278 129Z M402 115L414 122L402 129Z" fill="#0c5563"/>
  <circle cx="224" cy="122" r="4" fill="#151515"/><circle cx="436" cy="122" r="4" fill="#151515"/>
  <circle cx="330" cy="122" r="30" fill="#fff" stroke="#0c5563" stroke-width="2"/>
  <g text-anchor="middle">
    <text x="330" y="22" class="sml lb">电机电源正端</text>
    <text x="330" y="237" class="sml lb">GND</text>
    <text x="330" y="128" class="big lb acc">M</text>
    <rect x="183" y="61" width="82" height="30" fill="#e9f0ee" stroke="#0c5563"/>
    <rect x="395" y="153" width="82" height="30" fill="#e9f0ee" stroke="#0c5563"/>
    <rect x="395" y="61" width="82" height="30" fill="#fff" stroke="#151515"/>
    <rect x="183" y="153" width="82" height="30" fill="#fff" stroke="#151515"/>
    <text x="224" y="81" class="sml lb acc">S1 闭合</text>
    <text x="436" y="81" class="sml mut">S2 断开</text>
    <text x="224" y="173" class="sml mut">S3 断开</text>
    <text x="436" y="173" class="sml lb acc">S4 闭合</text>
    <text x="92" y="85" class="sml lb">正向 S1 + S4</text>
    <text x="92" y="106" class="sml mut">电流从左到右</text>
    <text x="92" y="152" class="sml lb">反向 S2 + S3</text>
    <text x="92" y="173" class="sml mut">电流从右到左</text>
    <text x="568" y="94" class="sml wrn lb">禁止同侧直通</text>
    <text x="568" y="119" class="sml wrn">S1 + S3</text><text x="568" y="141" class="sml wrn">或 S2 + S4</text>
    <text x="568" y="165" class="tiny mut">会直接短接电源</text>
  </g>
</svg>
</div>
<div class="pair-pane concrete">
<span class="pair-tag">形象对照图</span>
<svg viewBox="0 0 660 280" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="形象对照：H桥像四个阀门控制水路方向，只开对角线，同侧齐开会短路"><path d="M330 40 L330 56" fill="none" stroke="#86b6c0" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M330 56 L210 118" fill="none" stroke="#86b6c0" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M330 56 L450 118" fill="none" stroke="#86b6c0" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M210 118 L330 190" fill="none" stroke="#86b6c0" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M450 118 L330 190" fill="none" stroke="#86b6c0" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M210 118 L450 118" fill="none" stroke="#86b6c0" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M330 190 L330 206" fill="none" stroke="#86b6c0" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M330 56 L210 118 L292 118" fill="none" stroke="#0c5563" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" class="anim-flow" marker-end="url(#p8a)"/><path d="M368 118 L450 118" fill="none" stroke="#0c5563" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" class="anim-flow"/><path d="M450 118 L336 184" fill="none" stroke="#0c5563" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" class="anim-flow" marker-end="url(#p8a)"/><rect x="294" y="12" width="72" height="30" rx="3" fill="#cfe6ea" stroke="#0c5563" stroke-width="1.6"/><line x1="297" y1="21" x2="363" y2="21" stroke="#9fc9d1" stroke-width="2"/><text x="376" y="26" class="sml lb acc">高处水池 = VCC</text><text x="376" y="40" class="sml lb">（下方低处水池 = GND）</text><rect x="270" y="206" width="120" height="14" rx="3" fill="#cfe6ea" stroke="#9fc9d1" stroke-width="1.4"/><g transform="rotate(152 268 86)"><polygon points="248,73 248,99 268,86" fill="#bfe0cb" stroke="#2f5a37" stroke-width="1.8" stroke-linejoin="round"/><polygon points="288,73 288,99 268,86" fill="#bfe0cb" stroke="#2f5a37" stroke-width="1.8" stroke-linejoin="round"/></g><g transform="rotate(28 392 86)"><polygon points="372,73 372,99 392,86" fill="#efece4" stroke="#6f6a5f" stroke-width="1.8" stroke-linejoin="round"/><polygon points="412,73 412,99 392,86" fill="#efece4" stroke="#6f6a5f" stroke-width="1.8" stroke-linejoin="round"/></g><g transform="rotate(29 268 152)"><polygon points="248,139 248,165 268,152" fill="#efece4" stroke="#6f6a5f" stroke-width="1.8" stroke-linejoin="round"/><polygon points="288,139 288,165 268,152" fill="#efece4" stroke="#6f6a5f" stroke-width="1.8" stroke-linejoin="round"/></g><g transform="rotate(151 392 152)"><polygon points="372,139 372,165 392,152" fill="#bfe0cb" stroke="#2f5a37" stroke-width="1.8" stroke-linejoin="round"/><polygon points="412,139 412,165 392,152" fill="#bfe0cb" stroke="#2f5a37" stroke-width="1.8" stroke-linejoin="round"/></g><circle cx="242" cy="66" r="11" fill="#dff0e4" stroke="#2f5a37" stroke-width="1.6"/><text x="242" y="70" text-anchor="middle" class="sml lb" fill="#2f5a37">A</text><circle cx="418" cy="66" r="11" fill="#f1eee6" stroke="#6f6a5f" stroke-width="1.6"/><text x="418" y="70" text-anchor="middle" class="sml lb" fill="#6f6a5f">B</text><circle cx="242" cy="172" r="11" fill="#f1eee6" stroke="#6f6a5f" stroke-width="1.6"/><text x="242" y="176" text-anchor="middle" class="sml lb" fill="#6f6a5f">C</text><circle cx="418" cy="172" r="11" fill="#dff0e4" stroke="#2f5a37" stroke-width="1.6"/><text x="418" y="176" text-anchor="middle" class="sml lb" fill="#2f5a37">D</text><g class="anim-spin"><circle cx="330" cy="118" r="31" fill="#fbfaf6" stroke="#151515" stroke-width="2.4"/><line x1="330" y1="118" x2="358.0" y2="118.0" stroke="#151515" stroke-width="1.4"/><line x1="330" y1="118" x2="349.8" y2="137.8" stroke="#151515" stroke-width="1.4"/><line x1="330" y1="118" x2="330.0" y2="146.0" stroke="#151515" stroke-width="1.4"/><line x1="330" y1="118" x2="310.2" y2="137.8" stroke="#151515" stroke-width="1.4"/><line x1="330" y1="118" x2="302.0" y2="118.0" stroke="#151515" stroke-width="1.4"/><line x1="330" y1="118" x2="310.2" y2="98.2" stroke="#151515" stroke-width="1.4"/><line x1="330" y1="118" x2="330.0" y2="90.0" stroke="#151515" stroke-width="1.4"/><line x1="330" y1="118" x2="349.8" y2="98.2" stroke="#151515" stroke-width="1.4"/><circle cx="330" cy="118" r="6.8" fill="#151515"/></g><path d="M370 92 A 46 46 0 0 1 378 122" fill="none" stroke="#0c5563" stroke-width="2.4" marker-end="url(#p8b)"/><text x="330" y="166" class="sml lb" text-anchor="middle" fill="#0c5563">正转 ↻</text><text x="36" y="236" class="sml">绿色阀门开着、灰色关着：A + D 开 → 水左上进、从左向右推轮子、右下出 = 正转。</text><text x="36" y="252" class="sml mut">换 B + C 开 → 水反向冲轮子 = 反转。</text><text x="36" y="270" class="sml" fill="#a62d1d">同侧两个同时开（A+C 或 B+D）→ 高处的水不经过轮子直冲低处 = 直通短路，管子发烫。</text><defs>
<marker id="p8a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#0c5563"/></marker>
<marker id="p8b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#0c5563"/></marker>
</defs></svg>
</div>
<!--scene:bridge-->
</div>
<figcaption>抽象图里的 S1 和 S4 导通时，电流从左向右穿过电机。换成 S2 和 S3，电流反向。实际电路里，驱动芯片负责切换，不能让同侧上下两管同时导通。</figcaption>
</figure>

去[实验室拨一拨这四个开关](lab.html?demo=bridge)。先记下 V1 的正负号，断开 S1、S4，再合上 S2、S3。实验里用电阻代替电机，看电流怎么换向。再对照[直通排查步骤](lab.html#lab-3)，找出一条绕过电阻的回路。故障接法只在网页里试。

:::warn 关断时，电流还得有路走
单向继电器驱动常在线圈两端反并联一只二极管。双向电机若照做，反转时这只二极管就可能把驱动输出短接。H 桥通过各开关管的体二极管、外接续流路径或受控导通来处理电感电流。切换时还需要死区时间，让上一个开关完全关断后再开下一个。

新手优先选有互锁和过流保护的成品电机驱动板，按手册的输入真值表操作。图中省略了驱动与保护电路，不能当作接线图。详见 [TI 关于续流和衰减模式的说明](https://www.ti.com/lit/an/slva321a/slva321a.pdf)。
:::

## 本章小结

- 看到 ADC 读数，先问量程、位数和校准方法。最高码无法告诉你引脚是否已经过压。
- 读数偶尔跳变，先查状态与时刻。若一直有偏差，用已知参考量检查，另取几处位置验算。
- PWM 的周期、脉宽和占空比，知道两个就能算第三个。调光和位置控制关心的量不同。
- 反馈要看时间和有效性。画电机回路时，除了正转、反转，也要能说出开关关断后线圈电流往哪里走。

**练习 8-1**　假设理想 12 位 ADC 的量程为 0–3.3 V，一个模拟传感器输出 1.0 V，读数大约是多少？若把 4.5 V 输出直接接到经典 ESP32 的 ADC 引脚，会有什么风险？（参考答案见附录 C。）
