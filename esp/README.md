# 比熊工坊 · ESP32 串口观察台

[在线打开](https://esp.2winter.com/) · [点灯计数](https://esp.2winter.com/#11) · [白卡测距](https://esp.2winter.com/#13) · [心跳验收](https://esp.2winter.com/#18)

![串口观察台](../docs/screenshots/esp.png)

## 先试试

选择[平均数的陷阱](https://esp.2winter.com/#18-2)，点三次「单步」。从 500 到 940，再到 1500，前后两段间隔分别是 440 和 560 毫秒。两段都超出了本章要求的 475～525 毫秒。换成「正常心跳」看看第二帧的时间。

观察台里有 11 组随书示例。读者可以逐行回放、粘贴自己的日志，也可以在支持 Web Serial 的浏览器里接收真实开发板的输出。所有分析都在浏览器本地完成。日志不写入浏览器存储，只有明暗主题偏好会保存。

## 先拿这四个问题试试

- [白卡移远再移回来，能量出原来的距离吗？](https://esp.2winter.com/?tool=sample#13) 依次采三组。第一组有一次 612 mm，中位数却只有 150 mm。第二组有两行没法用，能分清报错和越界吗？
- [看到 found 0x29 就算扫完了吗？](https://esp.2winter.com/?tool=scan#13) 切到「扫描中断」。网页只核对第 7 章的输出，不向总线发送命令。等到 count 再核对地址和总数。
- [指针为什么在报错后又偏过去了？](https://esp.2winter.com/?tool=pointer#13) 把第 5 行换成 `IDLE raw=221 target_us=1500`，点「逐行检查」。指令合乎规则，仍要看一眼真实指针。实际记录要从待机开始，截掉前文会影响判断。
- [我发了一句 PING，谁在回答？](https://esp.2winter.com/?tool=terminal#11) 给网页模拟板发送 PING，应该收到 PONG。用 ECHO 42 再试一次。即使连了串口，消息默认仍然只发给模拟板。

## 记下三组距离

把来源改成「我自己的五行记录」，粘贴下面的文字，再点采集。五行应得到三条有效读数，中位数 150 mm。越界和报错都占一行。手算用的 `OK 152` 也能当作毫米读数。单独写 `ERROR` 不足以判断错误原因，导出给助手时会作为未识别的内容隐藏。

```text
OK mm=152
ERROR timeout or I2C
OK mm=149
OUT mm=1260
OK mm=150
```

按[第 13 章](https://bichonworks.2winter.com/ch13#ch13-4)准备好测距板后，切到「连接测距板采集」。确认有连续测距输出，白卡依次停在 150、300、150 mm 刻度。每次放稳后点击一次，取接下来的五条完整记录。断线时可以下载不完整的记录，重新连接后请先取消这一组。遇到初始化标记时整组不算中位数，避免把重启前后两轮混到一起。

模拟、粘贴和真机各有一张表。点「下载记录」保存 JSON。文件含原文、有效条数、中位数、偏差和跨度。最终比较回到 150 mm 时和第一次差了多少。转发前先检查原文里有没有隐私。

### 两轮测量，哪一次更稳定？

在[白卡采集](https://esp.2winter.com/?tool=sample#13)下方找到「对照两轮测量」，点「试一组对照」。先看第一次放在 150 mm 的读数。A 有一次跳到了 612 mm，五个数的跨度达 464 mm，中位数却正好等于 150 mm。B 的跨度只有 2 mm，中位数却比尺上的刻度多了 5 mm。看一眼中位数能发现那次跳动吗？

1. 想复查自己的数据，先在 A 里点「放入当前采集」，或者点「打开 JSON 到 A」选上次下载的白卡记录。A 保留放入那一刻的副本。上方切换来源、撤回、继续采集都不会改动它。
2. 再把调整后的记录放进 B。只改一项条件，例如白卡的角度。先确认同一位置的有效条数，再比较偏差和跨度。展开原文核对中断、越界和未采用的行。来源仅是文件里的标注，不能证明来自哪一块板。
3. 「下载对照表（CSV）」适合用表格复查。没收满的组也会留下记录，不计入统计。表内仅保留加了「日志」前缀的显示文本。请另存原始 JSON，下次可直接打开。

支持 v0.20 起的白卡 JSON，每份最多 128 KiB。只从原始行重算，忽略文件中已有的统计值。文件在当前网页里读取，不会上传或写回采集表。关闭页面前请保存需要的原始记录，分享前先查看是否含私人信息。

## 接线与复位提醒

真机接收仍在试验阶段，只适用于已写入对应章节程序的自有实验板。模拟串口测试无法代替硬件验证。接线、断电方法请看[第 11 章](https://bichonworks.2winter.com/ch11#ch11-5)和[第 13 章](https://bichonworks.2winter.com/ch13#ch13-2)。

1. 先断电，断开电机、舵机等执行器和外部电源，只留实验板和本章需要的灯或测距模块。[打开串口可能触发部分开发板复位](https://docs.espressif.com/projects/esptool/en/latest/esp32/advanced-topics/boot-mode-selection.html)，原程序可能重新运行。
2. 用 USB 数据线连接板子，关闭其他串口窗口。在桌面 Chrome 或 Edge 打开观察台，选对章节，点「连接开发板」，核对提示后手动选择串口。速率默认 115200，可以按 `Serial.begin` 的设置修改。真机日志默认只接收文本。另一个入口「芯片与分区」会主动复位，使用前请看下文。
3. 点「冻结显示」查看某一行。此时后台仍在接收，先下载要留的这一段。停止接收后显示最新记录，并释放串口。切换章节只更换分析规则，粘贴原文和串口窗口分开保留。离开页面或开始新连接前，请先下载原文。
4. 粘贴时使用不带电脑时间戳的日志。一次最多 100 行，每行最多 1024 个字符，合计最多 65536 个字符。真机滚动窗口保留最近 100 行完整消息。复制只取筛选后的纯文本，下载保留窗口内的原文和控制字符，换行统一为 LF。请先检查是否包含隐私信息，再分享。正式验收请按[第 18 章](https://bichonworks.2winter.com/ch18#ch18-3)保留完整记录。

## 和实验板说句话

只想看日志的读者可以跳过这一节。真机交互尚待上板验证，串口收到文本后会做什么取决于正在运行的程序。不要给运行未知程序或连接了执行器的板子发命令。

1. 先看[练习源码](public/SerialEcho.ino)。程序只回答 `PING` 和 `ECHO 文本`，不控制引脚。按[第 11 章](https://bichonworks.2winter.com/ch11#ch11-5)的方法，用 IDE 把它上传到可覆盖、无外设、只接 USB 的自有经典 ESP32 实验板。随书点灯、测距和心跳程序不会回答 PING。
2. 关闭 IDE 的串口窗口，回到观察台。连接串口，速率保持 115200，等到 `READY echo`。若错过了开机提示，确认板上程序和接线后，可以按一次 EN 再看。此时看日志原文，不用按点灯程序的计数判断。
3. 在「串口对话」里切到「我的实验板」，填入 PING，选 LF。核对端口和内容，勾选后点「发送这一行到开发板」。每次只能发送 1～64 个可打印 ASCII 字符和行尾。改变内容或行尾后要重新确认。换设备时默认回到模拟板。
4. 「已向串口写入」说明网页完成了这次写入。要在上方接收窗口看到 PONG，才说明收到了回答。页面不会自动发送或重试。速率和写入接口可参考 [SerialPort.open](https://developer.mozilla.org/en-US/docs/Web/API/SerialPort/open) 和 [SerialPort.writable](https://developer.mozilla.org/en-US/docs/Web/API/SerialPort/writable)。

## 选几行仔细看

试试[重启](https://esp.2winter.com/?review=1#11-2)、[测距超时](https://esp.2winter.com/?review=1#13-3)或[心跳忽快忽慢](https://esp.2winter.com/?review=1#18-2)。在「选段排查」拖过曲线，或输入起止行号。「定位异常」会依次停在有问题的行，并尽量带上前后各两行。用到了更早的计数或心跳时，选段还会往前延伸到那一行。曲线显示整个窗口，统计和复查包只取选段。要比较相邻两帧，请把前一帧也选进去。

真机接收时，先点「冻结显示」，再点日志下方的「下载」，保存当时的原文。选段只会固定下方的曲线和整理过的数据。上面的筛选框只影响日志列表和列表的复制按钮。「回到当前记录」会放弃选段，回到日志窗口正在显示的内容。

在第 18 章的「粘贴日志」或「真机日志」里，按你打算写入的版本选择 hb-v1 或 hb-v2。切换预期版本会重新检查当前日志，并清除已选的片段和预览。回到示例或换章后恢复 hb-v1。

点「预览给 Agent 的记录」先检查数字和行号。陌生文本会换成 `hidden`，非预期的心跳版本换成 `other`。不要在日志中放入密码、坐标或其他敏感信息。网页不会自动联系助手。点「下载复查包」可保存提问、选段数据、Python 脚本和许可，操作见[第 18 章](https://bichonworks.2winter.com/ch18#ch18-3)。

## 固件体检

[先看随书示例](https://esp.2winter.com/inspect#11)，再试试[把空间缩小](https://esp.2winter.com/inspect?budget=288#13)。色条显示按扇区计算的占用量。选回随书分区时，可以切换 `app0` 和 `app1`，对照文件中的位置与假设放入该分区后的闪存位置。

打开本地文件时先选单独的应用镜像，再选同一次编译的分区表。更换应用或分区表时，旧的空间结论会清掉。工具按乐鑫的[镜像格式](https://docs.espressif.com/projects/esptool/en/latest/esp32/advanced-topics/firmware-image-format.html)、[应用描述](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/system/app_image_format.html)和[分区表](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-guides/partition-tables.html)核对结构、段长度、校验字节和可选的 SHA-256 摘要。标记常量见 [esp_app_format.h](https://github.com/espressif/esp-idf/blob/v5.5/components/bootloader_support/include/esp_app_format.h) 和 [esp_app_desc.h](https://github.com/espressif/esp-idf/blob/v5.5/components/esp_app_format/include/esp_app_desc.h)。

范围限于经典 ESP32、未签名的标准应用文件、最大 16 MiB、带应用描述。配对计算要求带校验和的 3072 或 4096 字节分区表，应用起点按 64 KiB 对齐，容量按 4 KiB 对齐。页面不验证实物板型、来源、两份文件的配套关系或能否启动，单独体检文件不访问串口。

## 从旧备份里找一份应用

打开[模拟备份](https://esp.2winter.com/inspect?match=1#18)，从「只放进 app1」换到「两边都放」。两份内容都对得上，光凭这份备份，仍然无法判断当时运行的是哪一份。再选「只改 app1 里的一个字节」，从 `0x150000` 往后数 32 字节，看看和网页给的位置是否一致。

有自己的文件时，点「打开我的应用 .bin」，选当时单独编译的应用文件，再点「打开整片备份」。比较时会从备份的 `0x8000` 读取并校验[分区表](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-guides/partition-tables.html)，逐个核对 factory、OTA 和 test 应用分区。上方空间练习里选中的分区不会影响结果。

- 适用于经典 ESP32 的 1、2、4、8 或 16 MiB 原始备份，按明文存放的应用比较。文件布局相符不能证明备份的来源。
- 从每个分区起点比较和应用文件等长的一段。彩条显示比较范围，剩余空间不参与。装不下时跳过该分区。
- 只显示差异数量和位置。备份可能含有密码，留在自己的电脑上就好。切换应用会清除比对结果，网页不会连接板子或上传文件。

## 板子跑的是哪一版？

[运行版本核对](https://esp.2winter.com/inspect?run=1#18)默认使用模拟记录。三份随书示例保持原有输出。导入自己的应用文件后，可粘贴 `RUN` 记录或主动选择串口。应用描述中的 `app_elf_sha256` 与程序报告的 ELF 摘要比较，运行分区起点与当前选中的分区比较。缺少分区表时只核对摘要。报告由程序自行提供，不能据此验证设备身份、闪存内容或运行表现。

串口实验使用 115200 波特，只接收数据。用户同意后打开端口，读到第一行以 RUN 开头的记录，或等待 15 秒后停止。也能手动停止。粘贴多条记录时，摘要或位置矛盾会提示重新采集。实机流程见 [BuildProbe](../projects/agent-lab/README.md#buildprobe)。

修改 `projects/agent-lab/BuildProbe/BuildProbe.ino` 后同步 `esp/public/BuildProbe.ino`。CI 核对下载文件、编译示例，并用 `verify-probe.mjs` 比对解析结果与这次生成的 ELF 文件。

## 芯片与分区

打开[芯片与分区](https://esp.2winter.com/device)。可以只看 4 MiB 教学布局，也可以打开 Arduino 编译导出的 `.partitions.bin`，点分区名查看用途。文件只在当前页面解析。默认表地址为 `0x8000`，接受 3072 或 4096 字节。地址范围、重叠和校验值不符合要求时会报错。参见[乐鑫分区表说明](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-guides/partition-tables.html)。

**真机读取和备份仍在试验中，尚未用实体板验证。** 目前只面向自己的经典 ESP32 实验板，使用默认分区表地址，支持 1～16 MiB 闪存。先断电，拆下所有外接负载，只留 USB 数据线。关闭其他串口窗口。读取会中断运行、复位板子，在 RAM 中运行乐鑫的临时读取程序，结束时尝试复位并释放串口。若未恢复，等串口释放后按 EN。请勿用于生产设备或受保护设备。

默认只读芯片资料和分区表。整片备份需要单独勾选，且分区表要有有效校验和。每次分块读取，全部完成后才显示保存按钮。取消选串口或读取失败时，上次的布局和备份仍在。覆盖一份真机备份之前，请确认文件已经保存在电脑上。备份里可能含密码和密钥，请勿分享或附在 Issue 里。备份不包含芯片的所有硬件状态，网页不提供恢复或烧录。

## 模拟烧录和备份核对

[固件练习](https://esp.2winter.com/firmware)使用三个随书程序的实际编译结果。初始镜像取另一个练习的文件，未分配字节填 0xFF。点击模拟烧录时复制 4 MiB，按 4096 字节边界擦除各段覆盖的扇区，写入对应文件，再逐段读回核对 SHA-256。可以模拟写入中断或一个字节发生变化。恢复后核对整片摘要和每个字节。页面不执行固件，也没有真实写入功能。

[芯片与分区](https://esp.2winter.com/device)可打开原始备份，核对摘要或比较两份文件。按第一份的分区给差异扇区分组，整份文件均参与比较。固件练习中的「用我的备份核对这四段内容」则只对比布局相符的 4 MiB 文件里四个指定范围。同一源码重新编译、板子运行后写入启动记录等都可能让字节不同。两种比较都不上传文件。

### 看懂闪存差异图

打开[单字节练习](https://esp.2winter.com/firmware?fault=corrupt#18)，点「模拟烧录」。默认对照完整写入后的预期结果。它从原备份出发，把四个文件放在指定位置，把各自末尾不足一扇区的部分设为 `0xFF`，保留没动过的区域。切到「对照烧录前」能看到新旧两份内容有多少不同。换程序时，差异多很正常。

图上每页 128 个扇区。先选一个扇区，再从放大图里点一组 64 字节，就能看到每个字节是否有差异。也可以用方向键移动、在扇区图上按 Page Up 和 Page Down 翻页，或输入十六进制地址跳转。图上不会展示原始字节值。

从「芯片与分区」打开自己的两份整片备份时，同一套图按第一份的分区命名。如分区表所在扇区发生变化，请先分别核对两份布局。差异位置不能单独证明某份文件损坏。

### 更新三份随书固件

1. 在 GitHub Actions 的 Compile ESP32 examples 查看对应提交。工作流从同一次编译中提取 flash_args、四个文件和合并镜像，检查地址、大小和内容，再生成 esp-lessons 产物。只在可信的主分支选择已通过检查的运行。
2. 在仓库根目录执行 `gh run download 运行编号 -n esp-lessons -D ../output/esp-lessons-运行编号`。把运行编号、提交以及编译日志中的三个 JSON 摘要写入 [build.json](build.json)。
3. 运行 `python3 -B esp/publish_lessons.py ../output/esp-lessons-运行编号`，核对源码与书稿一致。运行 `node esp/test.mjs` 后提交生成的模块。编译工具版本或分区方案改变时先复审解析规则和许可。已发布版本固定使用审阅过的构建，不会随每次 CI 编译自动替换。

## 本地开发

在仓库根目录运行下面的命令，打开[本地站点](http://127.0.0.1:8723/)。无需安装前端依赖。

```sh
node esp/test.mjs
python3 -B esp/check_capture.py
python3 -m http.server 8723 --bind 127.0.0.1 -d esp/public
```

`public/lessons.mjs` 包含样本与判断规则，`study.mjs` 管逐行解释和练习，`plot.mjs` 管图表，`serial.mjs` 管串口和控制字符。深链接格式为 `#章节号-样本下标`，下标从 0 开始。新增示例请追加到列表末尾，避免旧链接失效。

`trace.mjs` 负责筛选可导出的字段和统计，`scope.mjs` 负责图表和选段。修改 `projects/agent-lab/recheck.py` 或许可后运行 `python3 -B esp/sync_checker.py` 更新内嵌脚本，提交前执行 `python3 -B esp/sync_checker.py --check`。

观察台由独立的 Cloudflare Worker `bichonworks-esp` 发布。构建根目录为 `/esp`，测试命令 `node test.mjs`，部署命令 `npx wrangler deploy`。部署目录只有 `public/`。修改时先运行测试，检查样例、无串口环境、停止接收、断开和重新连接，再确认书中的三个链接。

`public/bench.mjs` 管日志类型、三组测距和第 7、15 章的检查规则。`bench-ui.mjs` 管界面和逐行确认的串口对话。`test-bench.mjs` 随 `node esp/test.mjs` 自动运行。已安装 Playwright CLI 的开发者可在仓库根目录执行浏览器回归。每次开启独立上下文，串口由测试模拟，不访问硬件。

```sh
playwright-cli open http://127.0.0.1:8723/
playwright-cli run-code "$(cat esp/test-console.js)"
playwright-cli close
```

## 开发阶段

- **第一阶段，读懂日志。** 提供示例、逐行分析、图表、练习和实验性的真机接收。
- **第二阶段，认识板子。** 分区图、文件导入和实验性读取与备份已上线。下一步用 ESP32-DevKitC V4 验证复位、掉线恢复、备份内容和 IDE 重新接管。
- **第三阶段，随书固件。** 已完成编译、模拟烧录、读回与恢复。在指定板型上验证备份、写入、故障恢复和运行结果后再开放。网页目前不提供真机烧录。
- **第四阶段，和 Agent 复查。** 选段、异常定位、提问预览和离线复算已上线。
- **第五阶段，定位闪存差异。** 支持比较两份本地备份，或对照模拟烧录前、读回和预期结果，逐级查看到字节。
- **第六阶段，检查编译产物。** 支持单独应用镜像和分区表的本地检查，加入容量对比和地址练习。
- **第七阶段，核对运行版本。** 支持模拟记录、粘贴日志和实验性的单行串口接收。
- **第八阶段，从备份查找应用。** 支持三种模拟备份和本地文件，按各分区起点核对应用内容。

- **第九阶段，留住每次观察。** 支持跨章节保留记录、提示可能的日志类型、三组各五行测距和下载。取消选串口仍能查看上次的备份。
- **第十阶段，判断第一处异常。** 在浏览器里检查 I²C 扫描是否完整、测距程序的初始化状态、指针报错后的第一条指令。
- **第十一阶段，串口对话。** 自选速率、模拟问答和逐行授权发送。真机部分仍需实验板验收。
- **第十二阶段，实体板验证。** [独立本地工具](../projects/agent-lab/)仍在实验中。写入、读回、恢复和运行结果需要在实物上分别核对，网页未开放真机烧录。
- **第十三阶段，和 Agent 协作。** [本地实验项目](../projects/agent-lab/)练习审查差异、编译、授权和运行验收。网页不会自动调用 Agent 操作开发板。

## 许可

串口控制序列处理改编自 [ESPConnect v1.1.26 的 SerialMonitorTab.vue](https://github.com/thelastoutpostworkshop/ESPConnect/blob/v1.1.26/src/components/SerialMonitorTab.vue)，版权归 The Last Outpost Workshop 所有，保留[上游 MIT 声明](public/ESPConnect.txt)。观察台的界面、接收流程和章节分析由比熊工坊独立实现。原创程序按 [MIT](../LICENSE) 共享。文字和插画沿用[手册的 CC BY-SA 4.0 许可](../LICENSE.md)，作者为 Winter、BBCat（WorkBuddy）与 Codex（OpenAI）。

设备页使用 [@espressif/esptool-js 0.8.3](https://www.npmjs.com/package/@espressif/esptool-js/v/0.8.3) 发布包里的 bundle.js 和 lib/md5.js，未修改内容，改用 .mjs 扩展名。乐鑫工具仅在用户选择设备后加载，分区表校验模块随设备页加载。见[许可和第三方声明](public/vendor/NOTICE.txt)。

随书固件的源码、工具链版本、许可和上游链接见[编译依赖说明](public/firmware-notices.txt)。
