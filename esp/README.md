# 比熊工坊 · ESP32 串口观察台

[在线打开](https://esp.2winter.com/) · [点灯计数](https://esp.2winter.com/#11) · [白卡测距](https://esp.2winter.com/#13) · [心跳验收](https://esp.2winter.com/#18)

![串口观察台](../docs/screenshots/esp.png)

## 先试试

选择[平均数的陷阱](https://esp.2winter.com/#18-2)，点三次「单步」。从 500 到 940，再到 1500，前后两段间隔分别是 440 和 560 毫秒。两段都超出了本章要求的 475～525 毫秒。换成「正常心跳」看看第二帧的时间。

观察台里有 11 组随书示例。读者可以逐行回放、粘贴自己的日志，也可以在支持 Web Serial 的浏览器里接收真实开发板的输出。所有分析都在浏览器本地完成。日志不写入浏览器存储，只有明暗主题偏好会保存。

## 接线与复位提醒

真机接收仍在试验阶段，只适用于已写入对应章节程序的自有实验板。模拟串口测试无法代替硬件验证。接线、断电方法请看[第 11 章](https://bichonworks.2winter.com/ch11#ch11-5)和[第 13 章](https://bichonworks.2winter.com/ch13#ch13-2)。

1. 先断电，断开电机、舵机等执行器和外部电源，只留实验板和本章需要的灯或测距模块。[打开串口可能触发部分开发板复位](https://docs.espressif.com/projects/esptool/en/latest/esp32/advanced-topics/boot-mode-selection.html)，原程序可能重新运行。
2. 用 USB 数据线连接板子，关闭其他串口窗口。在桌面 Chrome 或 Edge 打开观察台，选对章节，点「连接开发板」，核对提示后手动选择串口。速率固定为 115200。真机日志只接收文本，不发送命令。另一个入口「芯片与分区」会主动复位，使用前请看下文。
3. 点「冻结显示」查看某一行。此时后台仍在接收，先下载要留的这一段。停止接收后显示最新记录，并释放串口。切换实验前先保存。
4. 粘贴时使用不带电脑时间戳的日志。一次最多 100 行，每行最多 1024 个字符，合计最多 65536 个字符。真机滚动窗口保留最近 100 行完整消息。复制只取筛选后的纯文本，下载保留窗口内的原文和控制字符，换行统一为 LF。请先检查是否包含隐私信息，再分享。正式验收请按[第 18 章](https://bichonworks.2winter.com/ch18#ch18-3)保留完整记录。

## 芯片与分区

打开[芯片与分区](https://esp.2winter.com/device)。可以只看 4 MiB 教学布局，也可以打开 Arduino 编译导出的 `.partitions.bin`，点分区名查看用途。文件只在当前页面解析。默认表地址为 `0x8000`，接受 3072 或 4096 字节。地址范围、重叠和校验值不符合要求时会报错。参见[乐鑫分区表说明](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-guides/partition-tables.html)。

**真机读取和备份仍在试验中，尚未用实体板验证。** 目前只面向自己的经典 ESP32 实验板，使用默认分区表地址，支持 1～16 MiB 闪存。先断电，拆下所有外接负载，只留 USB 数据线。关闭其他串口窗口。读取会中断运行、复位板子，在 RAM 中运行乐鑫的临时读取程序，结束时尝试复位并释放串口。若未恢复，等串口释放后按 EN。请勿用于生产设备或受保护设备。

默认只读芯片资料和分区表。整片备份需要单独勾选，且分区表要有有效校验和。每次分块读取，全部完成后才显示保存按钮。备份里可能含密码和密钥，请勿分享或附在 Issue 里。备份不包含芯片的所有硬件状态，网页不提供恢复或烧录。

## 本地开发

在仓库根目录运行下面两条命令，打开[本地站点](http://127.0.0.1:8723/)。无需安装前端依赖。

```sh
node esp/test.mjs
python3 -m http.server 8723 --bind 127.0.0.1 -d esp/public
```

`public/lessons.mjs` 包含样本与判断规则，`study.mjs` 管逐行解释和练习，`plot.mjs` 管图表，`serial.mjs` 管串口和控制字符。深链接格式为 `#章节号-样本下标`，下标从 0 开始。新增示例请追加到列表末尾，避免旧链接失效。

观察台由独立的 Cloudflare Worker `bichonworks-esp` 发布。构建根目录为 `/esp`，测试命令 `node test.mjs`，部署命令 `npx wrangler deploy`。部署目录只有 `public/`。修改时先运行测试，检查样例、无串口环境、停止接收、断开和重新连接，再确认书中的三个链接。

## 开发阶段

- **第一阶段，读懂日志。** 提供示例、逐行分析、图表、练习和实验性的真机接收。
- **第二阶段，认识板子。** 分区图、文件导入和实验性读取与备份已上线。下一步用 ESP32-DevKitC V4 验证复位、掉线恢复、备份内容和 IDE 重新接管。
- **第三阶段，随书固件。** 用固定工具链编译示例，核对芯片、分区、文件摘要和写入地址。在指定板型上验证备份、写入、故障恢复和运行结果后再开放。网页目前不提供烧录。

## 许可

串口控制序列处理改编自 [ESPConnect v1.1.26 的 SerialMonitorTab.vue](https://github.com/thelastoutpostworkshop/ESPConnect/blob/v1.1.26/src/components/SerialMonitorTab.vue)，版权归 The Last Outpost Workshop 所有，保留[上游 MIT 声明](public/ESPConnect.txt)。观察台的界面、接收流程和章节分析由比熊工坊独立实现。原创程序按 [MIT](../LICENSE) 共享。文字和插画沿用[手册的 CC BY-SA 4.0 许可](../LICENSE.md)，作者为 Winter、BBCat（WorkBuddy）与 Codex（OpenAI）。

设备页使用 [@espressif/esptool-js 0.8.3](https://www.npmjs.com/package/@espressif/esptool-js/v/0.8.3) 发布包里的 bundle.js 和 lib/md5.js，未修改内容，改用 .mjs 扩展名。乐鑫工具仅在用户选择设备后加载，分区表校验模块随设备页加载。见[许可和第三方声明](public/vendor/NOTICE.txt)。
