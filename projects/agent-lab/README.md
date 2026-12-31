# 和 Agent 结对检查 ESP32 心跳

[第 18 章](https://bichonworks.2winter.com/ch18)的配套练习。先把整个目录复制到自己的工作区，保持开发板断开。入门只需 Python 3.9 或更新版本，不用安装 Python 依赖。所有命令从本目录运行，Windows 可用 `py -3` 替换 `python3`。

## 检查观察台导出的选段

在[心跳示例](https://esp.2winter.com/?review=1#18-2)选第 1～3 行，点「预览给 Agent 的记录」和「下载复查包」。解压后进入新文件夹，运行 `python3 -I recheck.py`。也可以留在本项目目录，用 `python3 -I recheck.py /path/to/capture.json` 指定解压出的数据文件。

- `TASK.md` 是可以交给助手的提问。`capture.json` 只存选段的行号起点、来源、章节和整理过的记录。`hidden` 表示原文已遮去。
- 第 18 章的新版复查包用 `expectedBuild` 记下预期版本。旧包默认按 `hb-v1` 解释。要检查第二版，请先在网页里选择 `hb-v2`，再导出新包。旧包里已经隐藏的版本名无法还原。
- `issues` 里的 2 和 3 是原行号。间隔分别为 440 和 560 ms。`incomplete` 表示样本不足，三帧还做不了十帧的验收。
- 退出码 0 表示选段未触发规则，1 表示有异常或样本不够，2 表示文件或参数有误。正式检查心跳原文时继续用下面的 `bench.py check`。

## 不插板也能做的事

```bash
python3 bench.py demo
python3 -m unittest -v
python3 bench.py sample > sample.txt
python3 bench.py check sample.txt --expect hb-v1
python3 bench.py sample --drop 3 > broken.txt
python3 bench.py check broken.txt --expect hb-v1
```

请使用未占用的文件名和 UTF-8 编码。正常样本应通过，最后一条会报告第 3 帧缺失、间隔达 1000 ms、总计只有 9 帧，按预期返回非零退出码。`demo` 本身会同时验证好坏样本，结果符合预期时退出码为 0。

每行是 `HB hb-v1 1 500`，依次表示标识、构建版本、序号、板上时间（毫秒）。第一条可以从任意序号开始。验收要求至少十条完整心跳，版本与独立指定的预期一致，序号每次加 1，间隔在 475 至 525 ms 之间。计数和时间按 32 位无符号数回绕。这里只检查日志内容，不能证明日志来自哪一块实物板。

## 第一次结对任务

只向 Agent 提供这个练习目录。在只读模式下先请它解释 `Heartbeat/Heartbeat.ino` 和 `bench.py` 分别生成什么证据。第二轮提出下面的任务，再决定是否允许它在练习副本中编辑文件。

> 只修改 test_bench.py，加入一条测试。十行心跳中仅第六行是旧版本，其余都正确。确保检查器报告 line 6 的版本错误。先展示差异，不安装依赖，不探测串口，不操作设备。

## 可选的交叉编译

目标为 ESP32-DevKitC V4（WROOM-32 系列），FQBN 为 `esp32:esp32:esp32`。先核对 [Arduino CLI](https://docs.arduino.cc/arduino-cli/installation/) 和 [Arduino-ESP32 3.3.5](https://github.com/espressif/arduino-esp32/releases/tag/3.3.5)。在已配置该版本的平台上运行以下命令。不需要接板。

```bash
arduino-cli version
arduino-cli core list
python3 bench.py build
```

只有 `build` 调用外部程序。它先核对已安装的核心版本，再执行编译，生成 `output/hb-v1/` 及 `manifest.json`。遇到同名目录就停止。改草图里的 `BUILD_ID` 之前，把整个练习目录连同 `output/hb-v1/` 复制一份。要回退时，进入那份旧目录再运行 `plan`，它会核对当时的源码、清单和所有 .bin 文件。不要在有未审查构建钩子的环境中执行编译。

## 先在电脑上演练一次升级

先想想，程序已经写进去了，为什么心跳还会不合格？运行下面四条命令。不需要板子、串口、Arduino CLI 或额外的 Python 包。

```sh
python3 station.py
python3 station.py demo --fault interrupted
python3 station.py demo --fault mismatch
python3 station.py demo --fault heartbeat
```

第一条和 `python3 station.py demo` 相同。它在内存里放一块 4 MiB 模拟板，先留下 hb-v1 的备份，再模拟把 hb-v2 写入 app0。软件会检查整个读回结果，最后核对十帧模拟心跳。看到 `PASS`，说明这次演练符合预期。

| 尝试 | 先猜哪一步会失败 | 如何核对 |
|---|---|---|
| `interrupted` | 应用只写到一半 | 读回结果和预期不同。检查器给出第一处差异的位置 |
| `mismatch` | 从应用起始位置往后数 32 个字节，有一个字节不同 | `0x10000 + 0x20 = 0x10020`，检查器会显示 `0x010020` |
| `heartbeat` | 文件都对，但少了第 3 帧 | 读回检查通过，运行验收拒绝。用 `bench.py demo` 看少一帧还会引出哪两项变化 |

后三次都会在模拟板上恢复原来的字节，按 hb-v1 再看十帧。`RESTORED` 表示预设故障已被发现，模拟恢复也通过了。因此四条命令在按预期完成练习时都返回 0。练习用的两段数据不能启动，程序不会把它们保存成可写入设备的固件。

## 分开审查备份、应用和运行结果

这是第十二、十三阶段的**本地实验工具**。`station.py` 从不探测设备或串口，不调用 esptool，不执行实体写入、擦除、重试或恢复。下文的 `plan` 与 `restore-plan` 各自需要本人在交互式终端确认一次审查范围。它们不会授权助手操作设备，也不会生成一条可以复制执行的烧录命令。

实物工具链尚未上板验收。初次学习做到上面的内存演练即可。以下练习供已经有可信编译产物、备份和实验记录的读者复查。仅限本人专用的经典 ESP32-DevKitC V4、WROOM-32、4 MiB、随书默认布局。设备身份、实际启动分区、保护状态有任何一项不明确，就不要做实机操作。不要使用生产板或受保护设备。不要关闭保护来适配这套练习。

### 1. 把改动限制为一个版本号

用默认 `hb-v1` 先运行 `python3 bench.py build`。保留完整目录和原始版本。另存一份项目副本，连同刚才的 `output/hb-v1/` 一起复制过来。只在副本里把 `Heartbeat/Heartbeat.ino` 中的 `BUILD_ID` 改成 `hb-v2`。保留原有换行方式。检查差异后，用同一个工具链再次运行 `python3 bench.py build`。副本中应该同时有 `output/hb-v1/` 和 `output/hb-v2/` 两套独立产物。

可以请 Agent 先在项目副本里做这件小事。

> 只读核对这次改动。请列出修改的那一行、两套清单中的版本号和应用摘要，解释为什么要分别验收读回文件和心跳。没有编译产物就指出缺少什么。不要查看设备备份、扫描串口、上传或操作实物。

原始备份可能含有凭据，放在本人电脑的独立目录中，别发给助手或上传到仓库。下面用相对路径示意，实际使用时请改成自己的本地路径。

### 2. 先审查两次独立读取的完整备份

```sh
python3 station.py review --before before-a.bin --second before-b.bin
```

必须是同一块专用实验板、同一状态下两次独立读到的 4 MiB 文件。复制文件不算第二次读取。程序能拒绝同一个文件和内容有差异的备份，但无法证明它们来自哪块板。

本工具核对两版源码、清单、应用结构和尾部校验。分区表、引导程序和启动选择记录须与[随书审查过的构建](https://github.com/2winter-dev/hardware-for-software-engineers/actions/runs/52909974242)一致。旧应用必须从 `0x10000` 开始与 hb-v1 逐字节相同。新旧应用必须占用相同数量的 4 KiB 扇区，且不能超出 app0。任何一项不同都会停止，即使另一块板本来能正常运行。不要改写原有布局来让检查通过。

### 3. 分别演练本人确认和读回验收

```sh
python3 station.py plan --before before-a.bin --second before-b.bin --port COM7
python3 station.py verify --before before-a.bin --second before-b.bin --after after.bin --log new.txt
```

COM7 只是示例。用你独立核对过的端口名，检查备份、新旧应用和预计读回的摘要、扇区数量与范围，再按提示复述端口、版本与备份摘要前缀。看到 `REVIEW ONLY`，表示你确认了待审查的计划。没有设备被操作，也没有生成 `after.bin` 或 `new.txt`。缺少独立实测结果时就在这里停下。

`verify` 只用已取得的完整读回和原始运行日志。`after.bin` 应是写入后、程序重新启动前的整片读回。先核对 app0 计划范围之外没有任何改变，再核对应用与扇区余量，最后按 hb-v2 检查 `new.txt` 中至少十帧心跳。即使日志通过，仍要独立确认它对应这次操作的设备。

### 4. 恢复要另外审查

```sh
python3 station.py restore-plan --before before-a.bin --second before-b.bin --failed failed.bin --port COM7
python3 station.py verify-restore --before before-a.bin --second before-b.bin --after restored.bin --log old.txt
```

`failed.bin` 是失败后独立读取的完整文件。计划之外有变化，先停下查原因。恢复计划仅审查原 app0 范围，使用独立的 `RESTORE` 确认，不能沿用升级时的回答。`verify-restore` 要求已取得的恢复读回与原始备份完全相同，并按 hb-v1 独立检查日志。不要拿整片备份覆盖板子。

相关格式与约束见乐鑫的[读写范围与扇区擦除说明](https://docs.espressif.com/projects/esptool/en/latest/esp32/esptool/basic-commands.html)、[固件格式](https://docs.espressif.com/projects/esptool/en/latest/esp32/advanced-topics/firmware-image-format.html)和[分区表](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-guides/partition-tables.html)。本工具只核对教学场景限定的文件，不能验证来源和可信度。

## 原版 bench.py 的可选实物步骤

下面的 `bench.py plan` 只适用于独立的整套上传练习。上传范围可能包含引导程序和分区表，不能替代上面 `station.py` 的 app0 审查。两套流程不要混用。

先通读第 18.7 节。只用本人明确允许覆盖的实验板，保留可回退的旧版本和必要数据。断电移除所有外设，只接 USB。对照板上型号、USB 线和系统端口变化，确认唯一目标，关闭占用该端口的工具。

`python3 bench.py plan --port COM7` 中的 COM7 只是示例，必须换成自己核对的端口。脚本不打开端口，也没有上传子命令。只有交互式终端能完成两次确认。第一次复述端口，第二次确认允许覆盖的版本与目标。脚本会核对清单，只打印上传命令。不要让 Agent 代替确认或执行写入。硬件、环境或文件改变后，重新核对。

由本人决定是否在同一目录手动执行已经复核的命令。不要全片擦除或自动重试。上传后用串口监视器按 115200 波特采集新日志，不附加时间前缀。以 UTF-8 保存至少十行连续、完整的原始输出，再用 `python3 bench.py check capture.txt --expect hb-v1` 验收。若改了版本，请独立指定新版本。回退时也要核对旧版本清单、两次人工确认和重新采集日志。

随书测试覆盖模拟记录、时间回绕、版本错误、坏行、阈值、模拟编译参数与人工确认分支。测试不会连接设备。编译成功也不能替代真实写入和上板验证。

## BuildProbe

想知道某个旧程序是否还在备份里？如果手头有当时的应用文件和整片备份，可以先在[备份里找程序](https://esp.2winter.com/inspect?match=1#18)。不用上传程序，也不用连开发板。

打开[运行版本核对](https://esp.2winter.com/inspect?run=1#18)，以「原程序 · app0」为基准，再试另外三种情况。BuildProbe 是单独的实验，不能读取已被替换的旧程序。要保留原有应用时，停在文件检查，别上传。实物步骤尚未上板验证。

### 先保存一次完整构建

从本目录开始，使用前文的经典 ESP32 环境。给这次编译一个没用过的新目录。

```bash
arduino-cli compile --fqbn esp32:esp32:esp32 --output-dir output/probe-01 BuildProbe
```

在[固件体检](https://esp.2winter.com/inspect)里选 `output/probe-01/BuildProbe.ino.bin`，配对同目录的 `BuildProbe.ino.partitions.bin`。保留整个目录和源码。打开「核对运行版本」，看清文件名。若输出目录中有 `BuildProbe.ino.elf`，可先独立算一次 ELF 摘要。

```bash
python3 -c "import hashlib,pathlib; print(hashlib.sha256(pathlib.Path('output/probe-01/BuildProbe.ino.elf').read_bytes()).hexdigest())"
```

它应与「文件中的 ELF 摘要」相同。不要拿整个 .bin 文件的摘要来比。重新编译后要重新选择文件。

### 自有实验板上的可选步骤

1. 确认原程序可以覆盖、有恢复办法，保存旧程序和实验记录。断电，移除所有外接负载，只用 USB 数据线接这块板子。关闭其他串口窗口。
2. 用 `arduino-cli board list` 核对端口，拔插对照，确认是这块经典 ESP32。多块同型号的板子请先断开其他板子。再检查一次板型、端口、源码和保存的产物目录。没能确认就停下。
3. 下面是[Arduino CLI 上传命令](https://docs.arduino.cc/arduino-cli/commands-reference/arduino-cli_upload)的模板。它会覆盖程序。把 PORT_NAME 换成亲自核对过的端口后，由你决定是否手动执行。这里使用刚才的目录，不要套用仅适用于 Heartbeat 的 bench.py plan。

```bash
arduino-cli upload --fqbn esp32:esp32:esp32 --port PORT_NAME --input-dir output/probe-01 BuildProbe
```

4. 上传结束后，在「核对运行版本」点「连接开发板」，确认接线后选同一端口。打开串口可能触发复位。也可以用 IDE 串口监视器按 115200 波特采集，复制一整行到网页，关闭主机时间戳。完整格式为 `RUN elf=64个十六进制字符 slot=0x00010000`，地址按实际输出为准。
5. 摘要相同而位置不同时，先核对上方选中的应用分区。若摘要不同，先看端口、采集时间和构建目录。整行都没有时先检查程序是否实际打印 RUN。仅打印 HB 的心跳草图不会输出这行。

[应用描述](https://github.com/espressif/esp-idf/blob/v5.5/components/esp_app_format/include/esp_app_desc.h)和[运行分区](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/system/ota.html)都来自程序自己的报告。日志可以过期或被改写，这项练习不能证明设备身份。给自己的项目增加报告功能时，把循环里读取和打印的部分放入已有的初始化或定时逻辑，避免直接搬入两秒延时影响其他工作。
