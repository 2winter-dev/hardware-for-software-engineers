# 比熊工坊宠物定位器 · 桌面版

[第 17 章](https://bichonworks.2winter.com/ch17)的可执行示例。全程使用虚构坐标，自己电脑上跑。不要给宠物佩戴原型，不接外部电源、扬声器或电池。本项目没有真实卫星接收、蓝牙扫描、蜂窝上报或手机推送功能。

## 电脑回放

在本目录打开终端，使用 Python 3.9 或更新版本。Windows 可以用 `py -3` 替换 `python3`。

```sh
python3 tracker.py replay
python3 tracker.py ble
python3 -m unittest -v
```

`replay` 立即处理 `route.jsonl` 的八个点。预期第 20 秒 ALERT，第 60 秒 STALE 且仍在告警，第 65 秒 CLEAR。`ble` 对四组模拟 RSSI 窗口取中位数，结果是 NEAR、UNCERTAIN、FAR、UNKNOWN。

## 两个终端复测

1. A 执行 `python3 tracker.py serve`，监听 127.0.0.1 的 UDP 8765 端口。
2. B 执行 `python3 tracker.py send`，按采样时间发包，全程约 65 秒。第 25 至 60 秒的沉默是预期行为。
3. A 约在第 56 秒自行报告 STALE/SILENT，第 60 秒变成 STALE/LIVE。第 65 秒确认回家。按 Ctrl+C 停止 A。每轮都重启 A，单次只运行一个发送器。

接收器仅在内存保留最近的可信点。UDP 没有送达保证，这个演示也没有认证或加密。仅在本机运行，不要改成公网监听，不要输入实际位置。

## 用 ESP32 替换 B

备份板上原程序并断开外设，使用 USB 数据线连接经典 ESP32-DevKitC V4。按第 11 章用 Arduino-ESP32 3.x 上传 `PetReplay/PetReplay.ino`。关闭串口监视器。重启 A，在 B 执行以下命令。将最后一行替换为列表中的实际串口。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install pyserial==3.5
.venv/bin/python -m serial.tools.list_ports
.venv/bin/python tracker.py serial /dev/cu.SLAB_USBtoUART
```

Windows 请使用 `.venv\Scripts\python.exe` 和实际 COM 端口。桥接程序会以 115200 波特发大写 G，随后转发板上的合成数据。串口独占、USB 线或驱动有问题时，先单独用串口监视器发送 G，等待完整的 8 行。先关闭监视器，再运行桥接程序。

## 数据与测试

`seq` 从 1 开始，`t` 为从 0 开始的采样秒数，`x` 向东、`y` 向北，`acc` 为估计误差半径，三个长度量均为米。`fix` 是布尔值。估计误差超过 30 m 或定位无效的包不能刷新可信点。连续两次距离减去误差大于 100 m 才报警，距离加误差小于 90 m 时解除。上次可信点超过 30 秒就过期。

修改路线时，同步更新 JSONL、草图中的表和测试预期。测试覆盖规则、异常输入、脚本与草图表格一致性、回环 UDP 和模拟 RSSI。已跑过完整 65 秒本机网络回放，并用模拟 Arduino 接口比对过草图输出。[ESP32 交叉编译的结果](https://github.com/2winter-dev/hardware-for-software-engineers/actions/workflows/firmware.yml)按提交记录。尚未验证实机串口或定位硬件。

## 离线演练重发、失联和静音

第 17.8、17.9 节使用另一条合成轨迹和虚拟时钟，无需启动 UDP 接收器。发送器、队列、接收器和提醒逻辑全部放在一个 Python 进程里。没有真实网络请求、音频播放、设备操作或轨迹持久化。

```bash
python3 remote_demo.py
python3 remote_demo.py --resume 25
python3 remote_demo.py --speaker
python3 remote_demo.py --resume 25 --speaker
python3 -m unittest -v test_remote_demo
```

默认从第 1 秒断网到第 50 秒，5、10 秒采集的两包补传时均已过期。接收器第 31 秒显示 SILENT 与 STALE，第 55 秒收到第二个新越界点，发出一次 ALERT，第 65 秒 CLEAR。设 `--resume 25` 则两条积压位置都有效，首次提醒提前到第 25 秒。允许的恢复时间为 15 至 120 秒。用 35、36 和 41 观察超过 30 秒的判据。

每条记录都故意投递两遍。DUP_PACKET 是重复位置包，DUP_NOTICE 是重复通知。扬声器默认静音，保留视觉告警。加 `--speaker` 只会多打印开启、两秒后关闭的模拟控制日志，没有真实声音。
