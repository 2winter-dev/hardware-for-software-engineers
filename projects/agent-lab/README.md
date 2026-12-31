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

## 可选的实物步骤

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
