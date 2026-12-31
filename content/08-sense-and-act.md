<!--meta
updated: 2026-12-31
change: 加上不接板的分压练习和换回实物的步骤。
part: II
num: 8
title: 感知与动作
subtitle: 传感器、执行器与闭环控制
lead: 把旋钮转到中间，松开手。旋钮停稳了，屏幕上数字的最后一位却还在跳。要是让一根指针跟着这些数字转，它会不会也跟着抖？先看看数字是怎么来的，再算算让读数平稳些要多等多久。
goals: 判断哪些信号要先转成电压，哪些要按协议读取 | 把 ADC 输出码换成电压范围，区分偏差和抖动 | 对比 LED 调光和舵机定位各看脉冲的哪个量 | 判断反馈是否有效，沿 H 桥画出电机换向和续流路径
seo_title: 从 ADC 采样到 PWM 输出与闭环控制
description: 同一个传感器电压，换一种 ADC 分辨率会读到几？用量化阶梯比较每格电压和输出码，再看控制器怎样根据反馈调整动作，延迟又如何引起振荡。
-->

## 8.1 传感器：把物理量变成电信号

还记得第 4 章那只三脚电位器吗？轨道两端叫 A 和 C，中间会动的滑片叫 B。沿用当时的接法，滑片两侧阻值相等时，理想电压是 1.65 V。要是像第 5 章读按钮那样去读，偏偏落在高低电平都没保证的地方。怎样才能让程序知道旋钮转到了哪儿？

1. **位置变成电阻**。转动旋钮，滑片 B 沿着电阻轨道移动。A 到 B 的电阻变大，B 到 C 的电阻就变小。
2. **电阻变成电压**。沿用第 4 章的接法，在纸上把 A 接到 3.3 V，C 接到 GND。滑片两侧电阻相等、后面又没有明显负载时，就得到了[分压器](ch2.html#ch2-3)的中点电压 1.65 V。
3. **电压变成数字**。模数转换器（ADC）把一段电压范围分成许多小格。每次测量时，它告诉程序「这次落在几号格」。这个整数就是输出码。

换个传感器，先看它替你做到了哪一步。光敏电阻、热敏电阻改变的是阻值，可以先和固定电阻搭成分压器。模拟温度传感器可能直接给出随温度变化的电压。上一章扫到地址的 VL53L0X 模块，内部已经能算出距离。主控要按 I2C 协议把数字读回来，还得核对这次测量是否有效。第 13 章会用一张白卡来试。

### 用三位 ADC 看清每个数字覆盖多宽

打开[量化阶梯实验](#lab)，把「分辨率」选成 3 位。这里用一个理想的 ADC 做演示。3 位能写出 `000` 到 `111` 共 8 个数，换成十进制，从 0 数到 7。把 0–3.3 V 平分成 8 格，每格就有 `3.3 / 8 = 0.4125 V` 宽。图里从左往右是输入电压，从下往上是输出码。先把输入调到 1.00 V，再慢慢往右拖。小圆点什么时候才会往上跳一级？

| 输入电压 | 看横轴，落在哪两条分界线之间 | 程序读到 |
|---|---|---|
| 1.00 V | 0.8250 V 至不足 1.2375 V | 2 |
| 1.20 V | 0.8250 V 至不足 1.2375 V | 还是 2 |
| 1.24 V | 1.2375 V 至不足 1.6500 V | 3 |

明明加了 0.20 V，数字却没变，再加 0.04 V 又跳了一格。原因就藏在交界处。反过来也一样，程序只告诉你「2」，你就没法分辨刚才是 1.00 V 还是 1.20 V。把连续的量归进有限个格子，叫**量化**。

再调回 1.00 V，把分辨率换成 12 位。现在有 `2¹² = 4096` 个码，每格约 `3.3 / 4096 = 0.806 mV`，这就是常说的一个 LSB。按实验里的规则，算 `1.00 × 4096 / 3.3`，把小数部分舍掉，得到 1241。计数从零开始，所以最后一格编号是 4095。恰好输入 3.3 V 时，模型也只报 4095。

**回到开头那个停在正中的旋钮。** 读数忽大忽小，旋钮就一定松了吗？把分辨率调回 3 位，选 1.64 V，点「保存当前值作对照」。再移到 1.66 V。两次电压只差 0.02 V，为什么输出码从 3 跳到了 4？看 4 号格的左边界，恰好是 `4 × 0.4125 = 1.65 V`。只要输入在这条线两边轻微波动，哪怕旋钮纹丝不动，输出码也会在 3 和 4 之间来回跳。

现在保持 1.66 V 不动，改成 12 位。输出码变成 2060。换回 1.64 V，读数是 2035。两次相差 25 格，看起来比刚才吓人。把格数换回电压，`25 × 0.806 mV ≈ 20.15 mV`，和刚才的 20 mV 很接近。示例里两次输入之差是我们手动设定的，格数之差还取决于两次分别落在格子的什么位置。

**格子更细，量得就一定更准吗？** 想象尺子上多了很多刻度，零刻度却印偏了。分辨率提高了，偏差还在。实际 ADC 的准确度也受参考电压、偏移、非线性和噪声影响。

拿到实物，先把网页里那把 0–3.3 V 的理想尺子放到一边。经典 ESP32 的 ADC 用一个内部电压作比较的基准，设计值约 **1.1 V**，每颗芯片还会有些差异。测量前可以先在芯片内部把输入电压按比例缩小，这叫**衰减**。选的衰减档不同，引脚能测的电压范围也不同。所以不能直接用 `raw × 3.3 / 4096` 得到实测电压。参考[乐鑫 ADC 校准说明](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/peripherals/adc/adc_calibration.html)。

还要分清两个上限。超出量程，读数可能已经顶到最大值，电压再升也分辨不出来，这叫**饱和**。超过引脚允许的电压，还可能损坏芯片。**别把 5 V 信号直接接进来**，调衰减档也不能提高引脚的耐压。

下面这张图把「测量」放回一台会动的机器里。第一遍只看下方那条线，找到传感器，看看测量结果送回了哪里。到[第 8.5 节](#ch8-5)，我们再用这条线送回的数字决定下一步该怎么做。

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

假设把白卡固定在直尺的 200 mm 处。传感器每量一次，我们记一个数，这叫**采样**。连续五次读到 `201、200、380、199、200`，单位都是毫米。如果你在旁边扶着卡片，看到第三个数时会先检查什么？

前后四个数都在 200 附近，可五个数加起来取平均，却是 `1180 / 5 = 236 mm`。一个 380 就把平均值拉高了 36 mm。先查那一次的状态码和时间戳，确认有没有超时，也回想一下卡片有没有移开。我们常用几次读数一起算，减小偶然波动的影响，这是一种**滤波**。如果那一刻卡片真的移开了，滤波也可能掩盖一次真实变化。

把五个数从小到大排成 `199、200、200、201、380`。取正中间的那个数，就是**中位数**。它对这次孤立的跳变不太敏感。可如果你想知道自己会多晚发现白卡真的移开了，就得把数据按时间排回去。

假设每隔 20 ms 读一次，白卡原本一直停在 200 mm。现在把它一下移到 300 mm，假设每次都能准确读到。程序每来一个新数就丢掉最早的数，只用最近五个数求平均。这叫**滑动平均**。

| 时刻 | 最近五次读数，单位 mm | 平均值 | 中位数 |
|---|---|---|---|
| 0 ms | 200、200、200、200、200 | 200 | 200 |
| 20 ms | 200、200、200、200、300 | 220 | 200 |
| 40 ms | 200、200、200、300、300 | 240 | 200 |
| 60 ms | 200、200、300、300、300 | 260 | 300 |
| 80 ms | 200、300、300、300、300 | 280 | 300 |
| 100 ms | 300、300、300、300、300 | 300 | 300 |

在表里圈出第一个 300，它出现在 20 ms。到 60 ms，最近五个数里有三个 300，排好序，正中间才轮到 300。此时平均值只有 `(200 × 2 + 300 × 3) / 5 = 260 mm`。

现在让灯在读数达到 280 mm 时亮。沿着三列各找一次，直接用最新读数，20 ms 就亮了。用中位数要等到 60 ms，用滑动平均要等到 80 ms，分别多等了 40 ms 和 60 ms。**选哪种滤波，要看你愿意等多久，又能容忍多少次误报。**

为什么五个读数只横跨 80 ms？第一个到第五个之间只有四段间隔。窗口中心比当前时刻早 40 ms。信号缓慢而匀速变化时，可以用这 40 ms 估计平均值的滞后。另一种办法是第 2 章的一阶平滑 `y += (x − y) × α`，α 越小，对新读数的反应越慢。

### 每次都多出几毫米怎么办

假设白卡放在直尺 100 mm 处，平均读到 105 mm。要不要以后每次都减去 5 mm？先把卡片移到 300 mm 处，这回平均读到 309 mm。减去 5 mm 还剩 304 mm，仍然偏大。用已知的距离对照传感器读数，找出两者的对应关系，这就是**标定**。

两点之间实际差 200 mm，传感器读数差 204 mm。若这段近似线性，可以先把 105 对齐到 100，再把多出来的那段按比例缩小。

> `修正距离 = 100 + (原始距离 − 105) × 200 / 204`

原始值 207 mm 时，修正后恰好为 200 mm。现在把白卡放到**没参与拟合**的 150 mm、250 mm 两处复查。若两端准确而中间仍明显偏离，就要查安装基准、反射条件和非线性。无效样本不参与拟合，工作范围之外也不能随便套用这条直线。

采样本身还可能把快变化看成慢变化。每秒采 100 次，90 Hz 的正弦信号在相邻样本之间前进 0.9 圈，恰好像反方向退了 0.1 圈，可能被看成 10 Hz。这叫混叠。已知信号带宽时，采样率要高于最高频率的两倍，并给前端抗混叠滤波留出余量。混叠发生以后，仅从这些样本做平均无法还原原信号。

<div id="knob-demo"></div>

手里只有两只电阻？可以先打开[带负载的分压器](lab.html?demo=loading)，把上、下两只电阻都改成 10 kΩ，电源改成 3.3 V，先不接额外负载。记下中点电压。再看上面的 ADC 实验，用最接近这个电压的位置读一次。拿到开发板后再回到本节做下面三次测量。

:::lab 动手实验 · 比较三种读数
先完成[第 9 章](ch9.html)和[第 11 章](ch11.html)。本例使用经典 ESP32 DevKitC V4、Arduino-ESP32 3.x。准备两只 10 kΩ 电阻，一支万用表和一张记录纸。

1. 断电，在面包板上接成 `3V3 → 第一只 10 kΩ → ● → 第二只 10 kΩ → GND`。圆点是两只电阻相接的地方，把这个点接到 GPIO34。确认接线后再通电。
2. 黑表笔插 COM，红表笔插 VΩ，万用表拨到直流电压档。黑表笔接 GND，红表笔先量 3V3，再量圆点。记下两个读数。第一项除以二，应该接近第二项。如果中点几乎是 0 V 或和 3V3 一样高，先断电查两只电阻是否插对了孔。
3. 把下面的程序单独保存为 `adc_check.ino` 并上传，打开串口监视器，速率选 115200。连续记五行，把原始码和校准后的毫伏数分两列抄。旁边再留一列，记下这段时间万用表在圆点量到的电压。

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

哪一列可以直接和万用表比？先统一单位。假如表上是 1.64 V，换成毫伏就是 1640 mV。若某行的 `calibrated` 是 1652 mV，这次相差 `1652 − 1640 = 12 mV`。这两个数是演算示例，不能拿来当验收标准。

`raw` 是格子的编号，没有毫伏这个单位，即使电压刚好是供电的一半，也未必读到 2048。程序里的两个函数分别采了一次样，不能把同一行当成同一个样本的两个写法。参阅 [Arduino-ESP32 ADC API](https://docs.espressif.com/projects/arduino-esp32/en/latest/api/adc.html)。

假设万用表一直显示 1640 mV。下面两组是假想的串口记录，先选出你觉得「更准」的一组。

| 第 1 到第 5 次读数，单位 mV | 最大值减最小值 | 平均值减去表上读数 |
|---|---|---|
| 1651、1653、1652、1651、1653 | 2 mV | +12 mV |
| 1635、1644、1637、1645、1639 | 10 mV | 0 mV |

如果问「哪组更稳」，第一组的变化范围小。如果问「这五次的平均值哪组更接近电表」，第二组胜出。电表也有误差，仅凭这五个数，还没法给整块板的测量精度下结论。现在用自己的五行记录再算一遍，别忘了同时记下万用表有没有跳字。

如果万用表读数合理，程序却一直报 0 或满码，先断电查圆点到 GPIO34 的连线。若读数很稳，却始终比万用表高出一截，多取几次平均也消不掉这份偏差。
:::

## 8.3 怎样让程序发出的命令变成动作

想象把开头那根指针装在一只舵机的转轴上。程序算出了该指向哪里，负责让指针真的转过去的舵机，就是这里的**执行器**。在纸上把控制线和供电线分开画。控制线告诉舵机转到哪里，供电线提供转动所需的能量。

要是指针被挡住，电机用力却转不动，这种情况叫**堵转**。这时电流可能比正常转动时大得多。下表只列常见量级，设计电源时要查手上型号的工作、启动和堵转条件。稍后我们只在网页里试一次堵转。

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

在纸上画一排重复的方波。挑相邻的两个上升沿，它们之间的距离叫**周期**。从第一个上升沿走到紧接着的下降沿，这一段高电平持续的时间叫**脉宽**。脉宽除以周期，得到**占空比**。保持周期不变，只改高电平的宽度，就是这里用的脉冲宽度调制，简称 PWM。

看下图时，先找横轴的单位。三条波形都只画了一个周期的前 5 ms，后面还有 15 ms 没画出来。用图上看得见的长度做分母，算出来的占空比会是实际值的四倍。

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

主控发出「回到中间」的脉冲，怎么知道指针到了没有？回看 8.1 节的图，沿着下方箭头找一找，谁能看到实际位置？谁又会根据它改变下一次动作？

主控只发目标角度，没读回实际角度，在这一层就是**开环**。普通位置舵机里面却常有一只电位器，轴一转，电压跟着变。内部电路根据这个电压判断离目标还差多少，再调整电机的动作。把实际结果送回来叫**反馈**，用它继续调整就形成了**闭环**。

要是想让电机保持一定转速，就得先量出它转得有多快。假设轴上装了一只**编码器**，轴每转过一小段，它就发出一个脉冲。转一整圈，程序能数到 60 个脉冲。现在让程序计时 100 ms，数到 7 个脉冲。先算转了几圈，再换成每分钟几转。

1. 这次转了 `7 / 60` 圈。100 ms 就是 0.1 秒，一分钟有 `60 / 0.1 = 600` 段这么长的时间。
2. 按刚才这段时间的平均速度算，每分钟就是 `7 / 60 × 600 = 70` 转。若少数到一个脉冲，结果立刻变成 60 转/分。
3. 如果有一行日志写着「100 ms，92 转/分」，只按上面这个办法能算出来吗？这里每多一个脉冲，读数就跳 10 转/分。要得到 92，可以改用更长的测量时间，例如 0.5 秒数到 46 个脉冲。代价是要等更久才能收齐这批数据。

程序用目标转速减去测量值，得到**误差**。最简单的比例控制（P）把误差乘一个系数 Kp，得到输出命令。

积分项（I）累积过去的误差，微分项（D）关注误差变化的速度。实际调试先看测量是否可信、时间间隔是否稳定、输出是否碰到上限，再考虑增加控制项。若输出已经到了 100%，积分仍在往上累积，即使后来超过目标，输出也可能迟迟降不下来。要限制积分累积，另外设置独立的机械限位、过流保护和停机手段。

:::sw 把控制循环手算两拍
沿用上面每 0.5 秒数一次的例子。第一段数到 35 个脉冲，第二段数到 46 个。设目标为每分钟 100 转。每差 1 转/分，控制器就给 2 个百分点的输出。时间和增益都只供纸上演算。

| 控制器看到什么 | 算出的误差 | 这次给出的命令 |
|---|---|---|
| 第一拍测到 70 转/分 | `100 − 70 = 30` | `30 × 2% = 60%` |
| 第二拍测到 92 转/分 | `100 − 92 = 8` | `8 × 2% = 16%` |
| 如果第二拍收到的仍是旧值 70 | 仍按 30 来算 | 多维持一拍 60% |

再想一步。假设转速正好达到目标，误差为零，按上面的公式，命令也变成了零。可带着负载的电机要维持速度，往往还需要出力。单靠比例控制，转速就可能稳定在比目标略低的位置。

最后一行说明，测量值即使准确，来得太迟也可能让电机冲过目标。若测量无效或超时，进入预先设计的安全状态，别把无效值当成零转速。
:::

## 8.6 H 桥：让电机正反转

刚才提到堵转。打开[电机起动实验](lab.html?demo=motor)，按一次「+1 s」，记下 M1 的转速和电流。再到[扇叶受阻的例子](lab.html?demo=jam)里做同样的事。前一次电流约 47 mA，这次转速是零，电流反倒涨到了约 602 mA。**这两次比较只在网页里做，真实电机运转时不要触碰扇叶。**

回到第一次实验，在时间曲线里选「反电动势」。电机转起来也会像发电机一样产生电压，抵消一部分外加电压，这就是**反电动势**。轴被挡住时，这部分电压没了，绕组里的电流就会增大。回到扇叶受阻的例子，沿着[这张换孔表](lab.html#lab-7)把电容挪开，再走一秒，看看电流有没有降下来。

直流电机要正反转，需要把电机的两端电压「掉个头」。下图用四个开关组成 H 桥。先在中间找到电机，再从它的两端分别往上、往下找开关。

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

打开[四个开关的实验](lab.html?demo=bridge)。这次用电阻 R1 代替电机，专看电压和电流的方向。表笔保持不动，沿图找下面三条路。

1. 点「运行」。初始状态合上了 S1 和 S4。顺着 `正端 → S1 → R1 → S4 → 地` 走，电流从左往右穿过 R1。记下 V1 的正负号。
2. 先断开 S1、S4，再合上 S2、S3。现在的路是 `正端 → S2 → R1 → S3 → 地`。电流从右往左穿过 R1，V1 的正负号也变了。
3. **只在网页里试**。按[直通排查步骤](lab.html#lab-3)，找出 `正端 → S1 → S3 → 地` 这条路。它完全绕过了 R1，相当于把电源短接了，这就叫同侧直通。

R1 方便我们看清换向，却看不出电机断电后的情况。电机里绕着线圈，刚断开开关时，线圈里的电流还要继续流。回到[单向电机的续流实验](lab.html#lab-7)，看看开关断开后电流绕哪条路回到线圈。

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
