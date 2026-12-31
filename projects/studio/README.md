# 比熊工坊桌面作品

第一次做，先从 [第 22 章的呼吸灯](https://bichonworks.2winter.com/ch22)开始。没有开发板也可以先看每一章的交互图，把周期和门槛改一改，观察结果，再做下面的纸上练习。

| 入口 | 准备什么 | 第一次做对时，会看见什么 |
|---|---|---|
| [21　自动感光小夜灯](https://bichonworks.2winter.com/ch21) | MCP6541 八脚直插版、光敏电阻等。电路见正文，不用上传程序 | 遮住光敏电阻，S 越过 T，红灯亮 |
| [22　呼吸灯](Lamp/) | 经典 ESP32、按键、LED、330 Ω 电阻和 10 kΩ 线性电位器 | 每次确认按下只切一次，常亮时仍然能调光 |
| [23　窗边气象站](Weather/) | 经典 ESP32、自己管理的 2.4 GHz 测试网，可加 SHT31-D | 手机上时间与序号前进。未接传感器时应显示 NO DATA |
| [24　计时器和骰子](Panel/) | 用第 22 章的电路，加一块 SSD1306 128 × 32 I²C 屏 | 计时到点灯亮，确认后熄灭，取消时不亮 |
| [23＋24　桌面时钟](Clock/) | 经典 ESP32、128 × 32 I²C OLED、测试网，选配 SHT31-D | 首次校时后，关掉测试热点，屏上出现 HOLD，秒数继续走 |
| [25　抽屉灯](Drawer/) | KiCad 和纸样。另看[实作课](https://bichonworks.2winter.com/ch25) | 练习板上的四组铜线各自相通，外接开关决定回路是否闭合 |
| [26　定时唤醒灯](Sleeper/) | 经典 ESP32，保留第 22 章的灯和限流电阻 | 唤醒日志中 count 逐次增加，完整断电后重新开始 |

## 怎样打开

每个目录是一份独立作品。先断电，按书里的清单搭好**本次**实验，不把不同章节的线路叠在一起。请在 Arduino IDE 中用文件夹内的同名 .ino 打开，保留其他头文件。经典 ESP32 Dev Module，Arduino-ESP32 3.3.5，串口 115200。按[第 11 章](https://bichonworks.2winter.com/ch11#ch11-5)分别核对板型、端口和上传结果，不要用别人的设备做练习。

- Weather 和 Clock 都要先在自己的副本中将 `Network.example.txt` 复制为 `RoomSecrets.h`。只编辑后者。使用独立测试网络，勿在公共网络或公网使用。请勿分享口令文件、含凭据的构建目录或二进制文件。
- Panel 和 Clock 还需要 Adafruit SSD1306 2.5.13、Adafruit GFX Library 1.11.11 和 Adafruit BusIO 1.17.0。
- Drawer 目录中的板文件按 KiCad 6 的板格式书写，供单独打开研究走线。没有对应的原理图和工厂生产资料，正文指导你从头画自己的版本。随书脚本已核对板上几何尺寸与网络路径。用 KiCad 10.0.3 在默认设置下复查这份文件，报告为 0 项违规、0 个未连接焊盘。没有套用工厂的加工规则，也没有打样，不能直接用于下单。

## 没有开发板也能做的检查

在本文件夹中打开终端。使用 Python 3.9 或更新版，Windows 也可用 `py -3` 替代 `python3`。

```sh
python3 Drawer/check_board.py
python3 budget.py 80 2 0.5 58 945
python3 -B -m unittest discover
```

第一条检查随书板的四条路径。第二条以 mA、秒、mA、秒、mAh 的顺序输入工作电流与时长、睡眠电流与时长、同一端的可用容量。第三条会运行桌面测试。若装有 `c++`，还会用程序里的头文件检查消抖、计时回绕、亮度计算、菜单切换和温湿度数据校验。桌面测试与编译均不能证明实物能正常运行。

想从网页过渡到独立小屏，先试[断网实验](https://bichonworks.2winter.com/clock#clock-lab)，再看[第 24.5 节](https://bichonworks.2winter.com/ch24#ch24-5)。手头只有 OLED 时，在 Clock.ino 里将 `READ_SHT31` 改为 `false`。有 C++11 编译器时，运行 `python3 -B Clock/check_clock.py`，可以在电脑上检查断网、重连、读数过期和校验失败的处理。

装有 KiCad 命令行工具时，可以在本目录执行 `kicad-cli pcb drc --output report.txt Drawer/Drawer.kicad_pcb`（请用未占用的报告文件名）。读一读报告末尾的忽略项，再按第 25 章删掉一段铜线，在副本上重跑，检查报告能不能找到那两个焊盘。

练习代码采用[仓库的 MIT 许可](https://github.com/2winter-dev/hardware-for-software-engineers/blob/main/LICENSE)。外部库分别按原项目的许可使用。
