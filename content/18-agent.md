<!--meta
updated: 2026-12-31
change: 用一字节差异练习读回校验，再对照两次闪存备份。
part: IV
num: 18
title: 和 Agent 结对开发固件
subtitle: 从第一次提问到核对板上运行的版本
lead: 你把发送间隔改成半秒，Agent 回复「修改完成，所有测试通过」。串口监视器上，一行新消息却迟迟不来。先别按复位键。问它一句「你最后一次亲眼看到的结果是什么？」
goals: 从零开始给编程 Agent 一个范围明确的任务 | 用模拟心跳和反例检查日志判定器 | 在没有开发板时交叉编译 ESP32 固件 | 人工复核上传对象，用串口记录验收并准备回退
seo_title: 和 Codex 结对开发 ESP32 固件，编译、审查与串口验证
description: 从一段可复制的提示词出发，用 Python 模拟缺帧，审查 ESP32 心跳程序，再用 Arduino CLI 编译，核对上传端口与板上运行版本。
-->

## 18.1 第一次把项目交给 Agent

**今天只想试十分钟？** 拿到下面的项目文件夹，直接看[一行心跳长什么样](#ch18-2)，再跑[电脑上的检查器](#ch18-3)。只要有 Python 3.9 或更新版本就够了。你会亲手让它报一次错，再找出少了哪一行。这一步不用安装编程助手，也不用连板子。

等你知道好日志和坏日志各长什么样，再回来请 Agent 加一个测试。手头有能改写的开发板、知道怎样恢复原来的程序，才继续看[写入前的核对](#ch18-7)。

编程 Agent 可以根据任务查看项目里的文件，提出修改，在获得相应权限后运行命令并读取结果。你可以把它当成一位隔着屏幕的结对伙伴。它能从草图里指出串口速率，却看不到你桌上那根 USB 线有没有接对。

先把开发板放在旁边，保持断开。打开[本章配套项目](https://github.com/2winter-dev/hardware-for-software-engineers/tree/main/projects/agent-lab)，下载仓库源码，或在离线包里找到 `projects/agent-lab`。把这个小文件夹单独复制到自己的练习目录，保留一份原件。确认里面有 `bench.py`、`test_bench.py`、`README.md` 和 `Heartbeat/Heartbeat.ino`。

### 已经有编辑器里的 Agent

在编辑器中选择「打开文件夹」，只打开这份练习副本。新建对话，选择能查看当前工程的模式。先把文件编辑设为只读，限制命令执行和网络访问。不要把整个主目录、个人配置文件、令牌或任何真实位置记录交给它。

### 还没有用过 Agent

下面以 Codex 命令行为例。用自己有权使用的账号，按照[官方安装页](https://developers.openai.com/codex/cli/)选择适合操作系统的安装方法。如果电脑已经有 Node.js 和 npm，也可以按 [Codex 官方仓库](https://github.com/openai/codex)中的安装说明，由本人在终端运行一次 `npm install -g @openai/codex`。这会安装全局命令，已安装时直接跳过。

在文件管理器中找到练习副本，右键选择在终端中打开。若不熟悉当前路径，先用终端列出文件，确认能看到上面的四项。

```bash
codex --version
codex --sandbox read-only --ask-for-approval on-request
```

首次使用时按提示选择可用的登录方式。返回终端，在输入框里粘贴下面这段话并发送。可以用 `/permissions` 查看当前权限。这个模式允许执行一部分只读操作，并非每条命令都会询问。若工具申请扩大权限，先读清具体操作和原因。参见 [Codex 权限说明](https://developers.openai.com/codex/agent-approvals-security/)。

```text
请只读当前目录里的 README.md、Heartbeat/Heartbeat.ino、bench.py 和 test_bench.py。
把自己当成第一次接手这个项目的工程师。先不要改文件，不运行项目代码。
列出串口每一列的含义、什么算失败、哪些结果必须上板才知道。
每条结论附文件名和函数名。不要查找串口、连接设备、安装依赖或上传程序。
```

一份可以继续讨论的回复应该指出，草图的 `loop()` 生成数据，Python 的 `sample()` 也能独立生成格式一样的数据。假如回答写着「ESP32 已正常工作」，让它指出读到了哪一块板、哪一段现场日志。此刻板子还在抽屉里。

:::tip 没有账号也能做完练习
先自己回答提示词里的问题，再运行下面的命令核对。已安装 Python 3.9 或更高版本就能做模拟和测试。只有编译阶段才需要安装 Arduino 工具链，只有最后的实物阶段才需要板子。
:::

## 18.2 设计一个能认出自己的程序

固件是写进开发板、由板上的芯片执行的程序。先给它一个简单任务，每隔约 500 ms，通过 USB 转串口向电脑发一行文本。我们称它为心跳，因为看到下一行，就知道程序又跑到了发送位置。

```text
HB hb-v1 1 500
HB hb-v1 2 1000
HB hb-v1 3 1500
```

第一列 `HB` 用来认消息类型，第二列 `hb-v1` 是本次构建标识，第三列是逐次加一的序号，末列是开发板调用 `millis()` 取得的毫秒数。上面是模拟记录。实物启动和初始化需要时间，所以第一条的末列不必恰好是 500。验收看相邻行的差。

<figure class="fig">
<svg viewBox="0 0 656 246" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="模拟路径由 Python 生成心跳。实物路径由固件编译、人工写入、开发板输出串口日志。两条路径共用一个日志检查器，只有实物记录可以验证板上行为。">
  <defs><marker id="hb-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#0c5563"/></marker></defs>
  <g fill="#f4f6fa" stroke="#93a2b6" stroke-width="1.4">
    <rect x="16" y="34" width="131" height="58" rx="6"/>
    <rect x="337" y="34" width="130" height="58" rx="6"/>
    <rect x="16" y="149" width="131" height="58" rx="6"/>
    <rect x="175" y="149" width="134" height="58" rx="6" fill="#fff3de"/>
    <rect x="337" y="149" width="130" height="58" rx="6"/>
    <rect x="514" y="83" width="126" height="76" rx="6" fill="#e7f3ef"/>
  </g>
  <g fill="none" stroke="#0c5563" stroke-width="2" marker-end="url(#hb-arr)">
    <path d="M147 63H336"/><path d="M147 178H174"/><path d="M309 178H336"/>
    <path d="M467 63H489V104H513"/><path d="M467 178H489V139H513"/>
  </g>
  <g text-anchor="middle">
    <text x="81" y="21" class="acc lb">模拟路径</text>
    <text x="81" y="58" class="lb big">Python</text><text x="81" y="78">sample()</text>
    <text x="241" y="52" class="mut">可以刻意漏掉一帧</text>
    <text x="402" y="58" class="lb big">模拟日志</text><text x="402" y="78">sample.txt</text>
    <text x="81" y="136" class="acc lb">实物路径</text>
    <text x="81" y="173" class="lb big">编译草图</text><text x="81" y="193">生成二进制文件</text>
    <text x="242" y="173" class="wrn lb big">人工确认</text><text x="242" y="193">核对板型和端口</text>
    <text x="402" y="173" class="lb big">ESP32 串口</text><text x="402" y="193">capture.txt</text>
    <text x="577" y="108" class="lb big">check()</text><text x="577" y="129">同一判据</text><text x="577" y="147">注明来源</text>
    <text x="326" y="235" class="lb">日志格式相同，能证明的事情不同</text>
  </g>
</svg>
<figcaption>模拟记录能证明检查器是否按规则工作。板子有没有执行新程序，要用目标板新采集的记录回答。</figcaption>
</figure>

先约定四项验收条件。连续抓到至少 10 行完整心跳，版本全部与本次预期一致，序号逐行加一，每个相邻间隔都在 475 至 525 ms 之间，端点也算通过。这个容差是本练习的工程选择，不能拿来保证精确定时或晶振精度。

## 18.3 先证明检查器会拒绝坏结果

:::tip 平均每半秒一条，够了吗？
打开[心跳验收](https://esp.2winter.com/#18-2)，点三次「单步」。看前三行最后的数字，先算第二帧比第一帧晚了多久，再算第三帧和第二帧之间的间隔。两段加起来正好一秒，为什么图上却有两个橙点？把示例切到「正常心跳」，看看是哪一行变了。这里检查的是板子打印的时间，和你点击的快慢无关。
:::

另开一个终端，仍在 `agent-lab` 副本里。Windows 可以把 `python3` 换成 `py -3`。第一条命令自己生成两组日志并检查，第二条运行独立测试。

```bash
python3 bench.py demo
python3 -m unittest -v
```

```text
SIMULATED drop=None PASS
SIMULATED drop=3 REJECT
  line 3: seq 2 -> 4
  line 3: interval 1000 ms
  need at least 10 frames, got 9
```

看到 `REJECT` 先别急着改程序。咱们恰好希望第二组被拒绝。这里把每一条完整的心跳消息叫作一帧。把两个样例的开头排在一起，看一眼表格的第三行。

| 文件行号 | 完整样例 | 缺一帧的样例 |
|---|---|---|
| 1 | `HB hb-v1 1 500` | `HB hb-v1 1 500` |
| 2 | `HB hb-v1 2 1000` | `HB hb-v1 2 1000` |
| 3 | `HB hb-v1 3 1500` | `HB hb-v1 4 2000` |
| 4 | `HB hb-v1 4 2000` | `HB hb-v1 5 2500` |

1. **先看序号。** 右边第三行写着 4，上一行是 2。检查器说 `line 3`，指的是读到文件第三行时发现缺口。文件里已经没有序号 3 了。
2. **再看时间。** 两行末尾相减，`2000 − 1000 = 1000 ms`。两次记录隔了一秒，刚好能放下两个半秒的周期。
3. **最后数总行数。** 原来有十行，拿走一行只剩九行。这就是为什么只删了一行，检查器却给了三条提示。

这里的缺口是我们故意制造的。换成实物，即使看到完全一样的日志，也还不知道板子少发了、线上的传输出了问题，还是电脑漏记了。

接下来用独立的检查命令试试。下面的重定向会写入当前目录，只在练习副本里使用尚未占用的文件名。若使用默认将文本重定向成 UTF-16 的旧版 PowerShell，请改用命令提示符，或手动以 UTF-8 保存输出。

```bash
python3 bench.py sample > sample.txt
python3 bench.py check sample.txt --expect hb-v1
python3 bench.py sample --drop 3 > broken.txt
python3 bench.py check broken.txt --expect hb-v1
```

最后一条应该返回非零退出码。把第一组日志拿去检查 `--expect hb-v2`，它也应该失败。测试者必须独立写出预期版本。若检查器先从日志里读取版本，然后用它检查自己，就算连错了板也能通过。

:::lab 序号都在，能不能还报错？
复制一份刚生成的 `sample.txt`，给副本起名 `late.txt`。只把第三行末尾的 `1500` 改成 `1600`，文件仍有十行。先猜会报几次，再运行 `python3 bench.py check late.txt --expect hb-v1`。

检查器允许相邻两行相隔 475 到 525 ms。第二行到第三行隔了 600 ms，第三行到第四行只隔了 400 ms。改一个时间戳，前后两个间隔都变了。把它改回 1500 再检查一次，应该重新通过。
:::

**如果缺的是第一帧呢？**

假设 Agent 读完上面的错误，给出一句总结「漏掉一帧就会有三条提示」。你可以请它先猜下面这组日志会报哪几条，再自己运行命令核对。继续用练习副本，确认 `start2.txt` 这个名字还没被占用。

```bash
python3 bench.py sample --drop 1 > start2.txt
python3 bench.py check start2.txt --expect hb-v1
```

这次 `REJECT` 下面只有一句 `need at least 10 frames, got 9`。打开 `start2.txt`，手指从第一个序号 2 一路划到 10。中间没有跳号，相邻两行也都隔了 500 ms。检查器拿不到第一行之前的记录，只能看出总数少了。

现在给这份**模拟日志**另起一行，接在末尾。

```text
HB hb-v1 11 5500
```

保存，再跑上面的第二条命令，别重新生成文件。现在从 2 到 11 刚好十帧，检查结果变成了 `PASS`。换成实物，假如你打开串口监视器时第一帧已经发完，记录也可能从 2 开始。只看手里的这十行，能分辨第一帧是没发出来，还是没赶上录吗？

让 Agent 把结论缩到记录能支持的范围，例如「模拟日志的第 2 到第 11 帧连续，版本和间隔符合约定，开头发生了什么还不知道」。以后抓真实串口日志时，保留原件。想多看几帧就延长采集时间。

## 18.4 只请 Agent 加一条测试

先让它提出改动，再决定是否接受。如果希望一直保持只读，可以请它给出补丁，自己在编辑器中应用。若使用允许编辑的模式，只对这份练习副本开放写入。提示词能表达要求，不能代替权限控制和实际审查。

```text
请先只写一条单元测试，检查 10 行日志中第 6 行混入旧版本 hb-v0 时能否被拒绝。
保留前后其余 9 行的版本、时间和序号，测试应断言错误包含 line 6。
只改 test_bench.py。给我看差异与运行命令，不访问设备或网络。
```

为什么要让旧版本只出现一次？现有测试已经覆盖全部行版本都错的情况。如果有人为了提速，只检查第一行的版本，那条测试仍会通过。新测试应当能找出这个漏洞。你可以在 `FrameTests` 内对照下面的写法。

```python
def test_one_old_frame(self):
    rows = list(bench.sample("hb-v1"))
    rows[5] = rows[5].replace("hb-v1", "hb-v0")
    errors = bench.check(rows, "hb-v1")
    self.assertTrue(any("line 6: expected build" in e for e in errors))
```

运行测试后，在练习副本里临时把 `if build_id != expect:` 改成 `if index == 1 and build_id != expect:`。新用例应该变红。立即恢复原判断，保留新增的测试，再跑一次。这次你实际验证了它能抓住哪一种退化。

:::sw 下一轮再改固件
先把这次改动停在测试文件里，保留固件里的 `hb-v1`，这样下面的命令就能原样运行。等第一版走通，再请 Agent 只改 `Heartbeat/Heartbeat.ino` 里的构建标识，把 `hb-v1` 换成 `hb-v2`。周期、波特率、日志格式和检查条件全部保留。
:::

## 18.5 审查固件，先找副作用

打开 `Heartbeat/Heartbeat.ino`。在结对时，比起让 Agent 把整个程序复述一遍，更有用的是让它圈出会影响开发板和主机的语句。

```cpp
const uint32_t now = millis();
if (uint32_t(now - previousMs) >= PERIOD_MS) {
  previousMs = now;
  ++sequence;
  Serial.printf("HB %s %lu %lu\n", BUILD_ID,
                (unsigned long)sequence, (unsigned long)now);
}
```

这里的 `now` 是 32 位无符号数，数到上限会回到 0。假设上次时间是 4294967046，这次是 250，按 32 位无符号数做差恰好是 500。若改成比较 `now >= previousMs + PERIOD_MS`，右侧求和可能先回绕，触发时机就错了。可对照 [Arduino 对 millis 的说明](https://docs.arduino.cc/language-reference/en/functions/time/millis/)。

`previousMs = now` 还有另一个效果。假如程序被别的工作拖住了一秒，它醒来后只报一次当前时间，不会把漏掉的两行同时补发。此时你可能看到序号只加 1，时间却多了 1000 ms。这与第 18.3 节「序号跳了 2」是两种不同的证据。

Table: 审查时要能亲自指出的地方

| 检查对象 | 本项目的预期 | 看见什么要停下 |
|---|---|---|
| 板上接口 | `Serial.begin(115200)`，只走 USB 转串口 | 新增了 GPIO 输出、无线连接或外设驱动 |
| 时间 | 默认 500 ms，比较无符号差值 | 为让测试通过，擅自放宽 25 ms 容差 |
| 版本 | 标识与要编译的版本对应 | 改了行为却沿用旧标识，或只改了模拟器 |
| 主机脚本 | 读取文本，在显式 build 时调用编译工具 | 扫描串口、隐式上传、自动擦除或把日志发给外部服务 |
| 依赖 | Python 标准库和已核对的板卡包 | 新增来历不明的安装脚本或未解释的编译前钩子 |

如果你用的是 Git 工作副本，在终端运行 `git diff -- Heartbeat/Heartbeat.ino bench.py test_bench.py`。如果是下载的副本，就用编辑器的文件比较功能与原件逐个对照。任何上传操作前，都应能说清每一项改动会影响哪里。

## 18.6 没有开发板也能编译

**交叉编译**是让电脑生成给另一种芯片执行的机器码。到这一步仍然不需要插开发板。目标是经典 ESP32-DevKitC V4，模组为 WROOM-32 系列。这里采用通用 ESP32 Dev Module 配置，完整板型标识 FQBN 为 `esp32:esp32:esp32`。ESP32-C3、S3 或其他板型不能因名字相似就套用这条配置。

先按 [Arduino CLI 安装指南](https://docs.arduino.cc/arduino-cli/installation/)装好命令行工具，在练习目录运行以下两条只读命令。

```bash
arduino-cli version
arduino-cli core list
```

在输出中查找平台 `esp32:esp32` 的已安装版本。本章锁定 [Arduino-ESP32 3.3.5](https://github.com/espressif/arduino-esp32/releases/tag/3.3.5)。已有这个版本就跳过安装。如果其他项目依赖不同版本，先用独立的开发环境，避免为了试读本章切换已有项目的工具链。

新环境需要联网下载索引和板卡包。核对[乐鑫的稳定版索引](https://docs.espressif.com/projects/arduino-esp32/en/latest/installing.html)，由你本人在终端运行下面的安装命令。

```bash
arduino-cli core update-index --additional-urls https://espressif.github.io/arduino-esp32/package_esp32_index.json
arduino-cli core install esp32:esp32@3.3.5 --additional-urls https://espressif.github.io/arduino-esp32/package_esp32_index.json
arduino-cli core list
```

确认版本号出现在已安装列，不能只看最新可用版本。然后运行 `python3 bench.py build`。这个动作会检查板卡包版本，新建 `output/hb-v1/`，调用与下一行等效的编译命令。下面只用于核对参数，**不要重复执行**。

```bash
arduino-cli compile --fqbn esp32:esp32:esp32 --output-dir output/hb-v1 Heartbeat
```

在 [Arduino CLI 编译参数表](https://docs.arduino.cc/arduino-cli/commands-reference/arduino-cli_compile)中可以逐项查到这些选项。这里既没有指定串口，也没有打开上传选项。编译成功后检查目录，找到 `Heartbeat.ino.bin`、其他配套二进制文件和 `manifest.json`。清单里有板型、平台版本、源码和各个二进制文件的 SHA-256 摘要。它可以帮你发现文件在编译后被换过，不能证明一份来历不明的程序值得信任。

### 四个文件都传完了，怎么知道板子收对了？

打开[心跳固件练习](https://esp.2winter.com/firmware#18)，选择「写入后有一个字节变化」。这次模拟没有断线。四段都写完后，程序把相同地址上的字节读回来，逐段计算摘要，再跟编译出的文件比。找找哪一段不符，点「恢复备份」再试一次正常写入。

这里有三个不同的问题。文件有没有传完？读回的内容和手里的文件是否一致？复位后跑起来的是哪一版？前两个问题都答对了，第三个还要看板子打印的 `hb-v1` 和后续心跳。若自己重新编译过，先跟自己那次构建的文件比，别把编译环境的差异当成烧录失败。

手头有两份自己的整片备份时，打开[芯片与分区](https://esp.2winter.com/device)，载入第一份，再点「与另一份备份对比」。如果只在 `nvs` 看到差异，先想想两次备份之间有没有保存过设置。一个扇区有变化，可能只改了一个字节。备份可能含有密码，给 Agent 排查时只提供分区名、位置和差异计数。

:::pit 第一次编译失败，第二次却提示目录已存在
脚本故意不往旧目录里倒入新文件。先读第一次失败的错误，把整个失败目录移到别处留证，确认问题修好后再编译。如果上一次是成功的可用版本，就保留它和对应源码副本，给下一次修改换一个新标识。
:::

给 Agent 的编译任务可以这样写。使用只读模式时先让它给出计划，自己执行。若已授权在独立练习目录中运行编译，也先检查脚本和工具链。

```text
目标是经典 ESP32，FQBN esp32:esp32:esp32，核心版本 3.3.5。
只审查 bench.py build 将执行的编译步骤。不要运行安装、串口、上传或擦除命令。
我会提供实际编译输出。请找出最早的有效错误，附源文件、行号和最小修复。
区分已生成的文件和你预计会看到的文件。不要删除旧构建目录。
```

## 18.7 写入之前，把两块同名的板分清楚

到这里可以结束无板练习。你已经能验证日志检查器，也知道怎样检查目标固件是否能编译。下面需要一块**明确允许覆盖原有程序的自有实验板**。

:::warn 烧写会改变板上内容
保留可恢复的已知良好版本、对应源码和板型参数，备份必要数据。如果手上的板有重要程序而你不知道怎样恢复，停在编译阶段。不要通过擦除、解锁或改动启动安全配置来解决上传问题。
:::

1. 断电移除外接电源、跳线和全部外设，尤其是第 14 章的舵机。只留一块目标板，通过可靠的 USB 数据线供电。核对[乐鑫板型和供电说明](https://docs.espressif.com/projects/esp-idf/en/v4.4/esp32/get-started/get-started-devkitc.html)。
2. 本人对照 Arduino IDE 或系统端口列表，记录这块板拔下时消失、重新插入时出现的端口。若同时出现多个陌生端口，先停下辨认。关闭串口监视器和其他可能占用端口的程序。
3. 重新读清单，确认文件来自刚才的构建，板型、版本和物理接线都没有变动。下面以 Windows 的 `COM7` 为例，换成你自己核对过的端口。在 macOS 上常见 `/dev/cu.` 开头的名称，Linux 可见 `/dev/ttyUSB0` 或 `/dev/ttyACM0`。

```bash
python3 bench.py plan --port COM7
```

第一次确认，请对着屏幕和实物重新输入完整的端口名。第二次确认，在确认愿意覆盖当前程序、已有回退办法之后，按提示手动键入包含版本和端口的确认短语。输入不一致就取消。**不要让 Agent 替你回答，也不要把确认词通过管道传进去。**

脚本只会打印一条待审查的 `arduino-cli upload` 命令，自己不会打开端口或写入。命令中的 `--fqbn` 应与编译一致，`--port` 必须明确指向那一块板，`--input-dir` 对应刚才的产物目录。对照 [Arduino CLI 上传说明](https://docs.arduino.cc/arduino-cli/commands-reference/arduino-cli_upload)逐项检查。

只有在这些条件仍成立时，你才在同一练习目录的终端里亲自执行刚打印的命令。若中途改过源码、换过线、插拔过板或换过工具链，废弃这条命令，重新核对。上传结束后保存退出码、关键输出和清单，**不做自动重试**。

## 18.8 把验收任务交还给读者

打开刚才那个端口的串口监视器，设成 115200 波特，关闭额外的主机时间戳。打开串口可能让开发板重启。等启动文字结束，从第一条完整心跳起，原样保存至少 10 条连续记录到 UTF-8 纯文本 `capture.txt`。第一行的序号不必是 1。出现杂行或错误要保留原始记录，不能挑出十条好看的拼成一份报告。

```bash
python3 bench.py check capture.txt --expect hb-v1
```

`PASS` 说明这份文件满足约定。现在追问一句，这个文件从哪里来？如果有人把 `sample.txt` 另存为 `capture.txt`，程序同样会通过。你需要把板上丝印、端口、采集时间、构建记录和原始日志放在同一份实验记录里，才能回答「我验证了哪一块板」。

:::lab 第二版的盲测
保存第一版源码和产物。只把固件标识改成 hb-v2。先用 `--expect hb-v2` 检查旧的 hb-v1 日志，应该失败。重新编译第二版，独立完成两次人工确认和上传，另存新日志，按 hb-v2 验收。没有板子时可以用两版 `sample` 文件练习同一流程，在记录中明确标为模拟，不填写上传成功。
:::

## 18.9 看见失败，决定停在哪一层

Table: 把最早一条异常交给 Agent 复查

| 现象 | 下一件可以独立核实的事 | 暂时不能下的结论 |
|---|---|---|
| 找不到 arduino-cli | 在当前终端检查版本和安装路径 | 板子坏了 |
| Python 模拟通过但 C++ 编译失败 | 看第一条编译器错误，核对核心版本与文件名 | 模拟已证明固件正确 |
| 端口忙或无法打开 | 检查哪个程序占用了已确认端口 | 应该换到另一个陌生端口 |
| 上传完成仍显示 hb-v1 | 复查目标板、旧日志缓存、上传目录和编译标识 | 再烧一遍一定能解决 |
| 时间差 1000 ms，序号只加 1 | 核对循环是否有阻塞工作，观察启动信息 | 必然是 USB 掉包 |
| 序号经常从 1 重来 | 查复位信息、线缆、供电和监视器重连 | 只要扩大容差就会稳定 |

回退也会写入开发板。先停止实验，保留失败的产物和日志，打开之前留存的良好版本副本，核对源码、清单、板卡包与板型。用旧版本的 `plan` 重新确认当前端口，按第 18.7 节人工执行上传。重新采集日志，按旧标识验收。若没有可核对的旧版本，保持断电，记录问题，不做猜测性写入。

一份有用的结对记录可以只有下面几行。空白处只填亲自取得的结果，没做的写「未执行」。向别人展示前遮去私人目录、设备序列号、凭据和无关日志。

```text
目标与变更    hb-v1 → hb-v2，仅修改版本标识
模拟证据      正常样本____   缺帧样本____   单元测试____
编译证据      CLI 版本____   平台版本____   FQBN____   产物清单____
写入证据      本人核对的板和端口____   上传结果____
实物证据      新采集日志____   预期版本____   实际检查结果____
回退准备      已知良好版本____   回退实测____
```

## 本章小结

同一句「测试通过」，可能只表示 Python 接受了十行模拟数据，也可能表示你在自己桌上的板子上看到了新版本连续运行。把这两种证据写在不同的格子里，Agent 才能接着你真正做到的那一步往下走。

本章配套检查器做过模拟样本、单元测试和电脑上的模拟 Arduino 接口验证。真实开发板的上传与串口验收仍需在现场完成，不能用编译结果替代。

**练习 18-1**　相邻两行是 `HB hb-v1 2 1000` 与 `HB hb-v1 4 2000`。能否证明固件停顿一秒？若刚上传的是 hb-v2，下一步该做什么？（参考答案见附录 C。）
