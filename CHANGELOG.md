# 更新日志

## v0.22.0 · 2026-12-31

- [元件博物馆](https://bichonworks.2winter.com/museum)从 14 件扩到 68 件，分成 9 类。新增 33 张实拍和 54 个可旋转模型。从[三脚拨动开关](https://bichonworks.2winter.com/museum-slide)到[称重传感器](https://bichonworks.2winter.com/museum-loadcell)，每件都能查到怎么选、怎么试和读数不对时先查哪里。
- [把两只旋钮放在一起](https://bichonworks.2winter.com/museum?compare=potentiometer,encoder#catalogue)，比较它们的外形、用途和测法。左右都能换，试试你自己的组合。点「看图认件」，每轮认五件，认错的可以再练。两种玩法都能离线用。
- [第 4 章](https://bichonworks.2winter.com/ch4#ch4-6)加了三组辨认练习。第 9、11、13、14 章也能边读边对照实物，排查接触不良、比较主控和传感器、给指针选电机。每件展品的「编辑展品」会打开对应的源文件。

## v0.21.0 · 2026-12-31

- [桌面时钟实作](https://bichonworks.2winter.com/clock)把第 23、24 章接在了一起。拿两张实拍找共用的信号线，给小钟断网、断电，观察时间和温湿度分别怎样恢复。附完整 ESP32 草图，可单独下载。
- [第 25 章](https://bichonworks.2winter.com/ch25#board-test)可以用两支表笔检查抽屉灯裸板。翻到背面找断点，再换一块板查哪两个焊盘意外相通。第 22～26 章和时钟页各有独立的项目下载包。
- [元件博物馆](https://bichonworks.2winter.com/museum)新增电位器、光敏电阻、铝电解电容、微动开关、继电器和 NPN 三极管，14 件展品可按名称、型号和用途查找。补入 OLED 焊接前后、SHT31-D、移动电源和 USB 表共五张实拍。
- 在[第 13 章](https://bichonworks.2winter.com/ch13#ch13-4)试两轮白卡对照。把之前保存的 JSON 放回[观察台](https://esp.2winter.com/?tool=sample#13)，从原文重新计算偏差、跨度和有效条数。可以导出 CSV，采到一半的记录和出错的行也会留下来。

## v0.20.0 · 2026-12-31

- 全书按六部分编排，保留原来的章号和链接。[首页](https://bichonworks.2winter.com/#routes)可以按手边的器材选路，也可以从[十件作品](https://bichonworks.2winter.com/projects)里挑一件。试试把前言里的灯装进床头柜，挪一挪开关，看能不能关严。
- 新增第 21～26 章。从[感光夜灯](https://bichonworks.2winter.com/ch21)到[一边呼吸一边听按钮的灯](https://bichonworks.2winter.com/ch22)，再用[手机看温湿度](https://bichonworks.2winter.com/ch23)、[给小屏幕做菜单](https://bichonworks.2winter.com/ch24)。最后给抽屉灯[画一块小板](https://bichonworks.2winter.com/ch25)，学会[估算续航和检查外壳](https://bichonworks.2winter.com/ch26)。每章都有互动实验和排障题。
- 在[元件博物馆](https://bichonworks.2winter.com/museum)里转动模型，认出手上的零件。去[仪器实验室](https://bichonworks.2winter.com/instruments)调探头、量程和采样率，到[拆解室](https://bichonworks.2winter.com/teardowns)跟着照片看六件日用品。新增 19 张实拍。第 13、14 章可点引脚对照接线，原厂同型号实拍另附链接。
- 补充前几章的电场、电能、电磁感应和时钟实验。扩充开发板、传感器与电机的选择和排错，给第 5、7、8 章加上提前动手时需要的指引。
- [ESP 观察台](https://esp.2winter.com/)取消串口选择时保留已打开的备份，切换章节时保留当前页面的日志。选错点灯与心跳实验会提醒，测距记录的简写和完整写法都能识别。可以[分三组采集白卡读数](https://esp.2winter.com/?tool=sample#13)，保留失败记录、看误差和曲线、导出结果。还可以检查 I²C 扫描、测距指针，或用回显练习串口收发。
- [第 18 章](https://bichonworks.2winter.com/ch18#ch18-10)加入写入中断、读回不符和心跳缺失的恢复练习。模拟在电脑上完成。实物板的写入、恢复和运行结果仍待上板验证，配套工具不会替读者执行烧录。

## v0.19.0 · 2026-12-31

- 重写了[前言](https://bichonworks.2winter.com/preface)。慢慢合上木盒的盖子，看看刚碰到按钮和把按钮按下去时，灯有什么变化。翻到[第 1 章](https://bichonworks.2winter.com/ch1)，再看看手电筒的开关。
- 逐章梳理了 20 章的讲解和练习。比如[第 3 章](https://bichonworks.2winter.com/ch3)把三次测量分成两组来比，先看接上负载后电池电压降了多少，再看导线和接头分去了多少电压。
- 对照演示修正了[宠物定位器](https://bichonworks.2winter.com/ch17)确认回家的时间，补充了[电子会牌](https://bichonworks.2winter.com/ch19)已经显示项目页时再按 B 的结果。
- 章首先读这一章要解决的问题。想知道最近改了哪里，点标题旁的更新日期就能跳到章末。

## v0.18.0 · 2026-12-31

- [在备份里找程序](https://esp.2winter.com/inspect?match=1#18)。拿一份应用文件逐个核对备份里的应用分区，看看哪些内容相同，第一处差异在哪里。第 18 章配了三种模拟备份，不用接板子。
- [心跳验收](https://esp.2winter.com/#18)可以按第二版 `hb-v2` 检查自己的日志。第 11、13、18 章补上重看开机问候、读懂测距错误、保存原始记录和回退到旧版本的步骤。
- 修正串口接收和图表里的几处误判，包括一包数据里有超长行、时间值超出范围、测距读数越界，以及混入带时间戳的 `RUN` 记录。
- 读取分区表时检查实际收到的字节数。清除备份、切换练习或离开页面后，迟到的文件读取结果不会再盖住当前画面。实物读取与备份仍待上板验证。

## v0.17.0 · 2026-12-31

- [运行版本核对](https://esp.2winter.com/inspect?run=1#18)把构建摘要和分区起点分开比较。可以试试换程序、换分区和只收到半行的情况。
- 第 18 章添加独立的 BuildProbe 草图和实操步骤。导入自己的应用文件后，能粘贴 RUN 记录，或手动选择串口接收一行。原有心跳练习保持不变。
- 自动编译检查增加了 ELF 摘要核对。串口接收仍待实体板验证。

## v0.16.0 · 2026-12-31

- 新增[固件体检](https://esp.2winter.com/inspect)。可以检查自己编译的经典 ESP32 应用文件，配对分区表，看看需要多少扇区。
- 第 11 章练习分辨应用、引导程序和分区表。第 13 章把可用空间缩到 288 KiB，算一算测距程序还差多少。
- 第 18 章增加镜像拆解图。选中同一段，切换应用分区，观察文件偏移、闪存位置和内存地址。

## v0.15.0 · 2026-12-31

- [固件练习](https://esp.2winter.com/firmware?fault=corrupt#18)增加闪存差异图。可以拿读回结果跟旧程序比，也可以跟预期结果比。点开扇区，能一路找到具体哪个字节不同。
- [芯片与分区](https://esp.2winter.com/device)支持用同一张图检查自己的两份整片备份。输入十六进制地址可直接跳转，图上只标记差异，不展示字节内容。
- 第 11 章带你对比模拟断线和正常写入，第 18 章练习从 4 MiB 里找出一个出错的字节。

## v0.14.0 · 2026-12-31

- [串口观察台](https://esp.2winter.com/?review=1#18-2)能拖选最近 100 行，按原行号定位异常。选段固定后，串口仍可继续接收。
- 第 11、13、18 章各加了一道选段练习。试着找出计数重新开始前的问候、算出两次有效测距的中位数，再看看平均半秒的心跳为什么没通过。
- 在[第 18 章](https://bichonworks.2winter.com/ch18#ch18-3)可以预览给编程助手的提问，下载复查包，在自己电脑上复算。网页不会把日志发给助手。

## v0.13.0 · 2026-12-31

- [固件练习](https://esp.2winter.com/firmware)用三份随书程序的编译结果，模拟正常写入、断线和一字节差异。第 11、13、18 章各有一道练习。网页不会写入真实开发板。
- [芯片与分区](https://esp.2winter.com/device)能在本地打开整片备份，保存 SHA-256 核对记录，对比两份文件里哪些扇区有变化。

## v0.12.0 · 2026-12-31

- [串口观察台](https://esp.2winter.com/)把连接按钮放到了标题下方。点[真机日志](https://esp.2winter.com/#11-usb)可直接看接线和选串口的步骤。
- [芯片与分区](https://esp.2winter.com/device)能打开示例和本地分区表。第 11 章多了一道找程序的练习。经典 ESP32 的真机读取与备份仍在试验中，尚未用实体板验证。
- 调整下拉箭头的间距，去掉焦点外框，减少了页面上的边线和投影。

## v0.11.0 · 2026-12-31

- [ESP32 串口观察台](https://esp.2winter.com/)上线。第 11、13、18 章有了 11 组可以逐行回放的记录。点一行看解释，或粘贴自己的日志。连接开发板接收消息的功能还在试验中。
- 试试[五次测量里夹着两次错误](https://esp.2winter.com/#13-3)和[平均间隔刚好半秒的心跳](https://esp.2winter.com/#18-2)。先猜猜哪条记录值得再查，再对照图上的数字。

## v0.10.1 · 2026-12-28

- [前言《门缝里的那点光》](https://bichonworks.2winter.com/preface)从一个小疑问说起。冰箱门还剩一条缝的时候，里面的灯灭了没有？试着慢慢合上图里的木盒，看看按钮和灯的变化。
- 想拿起表笔试试，可以直接看[第一次上电的两组读数](https://bichonworks.2winter.com/ch10#ch10-3)。随手记下测量结果的空表也搬到了这里。

## v0.10.0 · 2026-12-27

- [故障排查练习册](https://bichonworks.2winter.com/practice)有 20 道题，每章一道。挑两项记录说说自己的判断，再点开选项核对理由。答错过的题可以单独复习。[打印版](https://github.com/2winter-dev/hardware-for-software-engineers/releases/download/v0.10.0/bichonworks-practice-v0.10.0.pdf)一页一题，留了两行给你写判断和复测办法。
- 3D 实验室多了三组接好线的电路。试试[对调表笔](https://bichonworks.2winter.com/lab?demo=probes)、[给分压器接上负载](https://bichonworks.2winter.com/lab?demo=loading)，看看[电源什么时候会限流](https://bichonworks.2winter.com/lab?demo=cc)。
- 逐章补了图解、读数和复测步骤。从[两根导线各损失多少电压](https://bichonworks.2winter.com/ch3)到[第一次上电](https://bichonworks.2winter.com/ch10#ch10-3)，再到[左膝没回答、左踝却回话了](https://bichonworks.2winter.com/ch20#ch20-8)，试着指出哪一次观察改变了你的判断。
- 搜索可以输入「串口 乱码」，也能用 I2C 或 IIC 找到 I²C。换电脑时，在「标注与收藏」里导出 JSON，再到新电脑导入。合并前可以核对新增条数。同一处划线写了两份批注，两份都留下。

## v0.9.0 · 2026-12-27

- [Microduck 独立成了第 20 章](https://bichonworks.2winter.com/ch20)。对着社区装机照片和主板图认零件，核对飞特平脚版的物料、板号和接头。先给一颗舵机编号，再从左踝装起，学会分开检查零位、姿态和卸力。
- [转动三维模型](https://bichonworks.2winter.com/ch20#duck-lab)找左膝。选一段线，分别断开信号和供电，看看谁还会回答主控。用[十五张纸签和一张名册](https://bichonworks.2winter.com/ch20#ch20-6)找出一次左右膝互换。每节末尾都能记下观察，回到[工位记录](https://bichonworks.2winter.com/ch20#duck-log)可以导出 TXT。
- [第 12 章](https://bichonworks.2winter.com/ch12)到[第 16 章](https://bichonworks.2winter.com/ch16)补了拆包认脚、白卡往返复测、空载舵机检查和复现记录。试试[从六行日志里找出第一条错指令](https://bichonworks.2winter.com/ch15#ch15-5)。离线包附练习数据和检查程序。
- [附录 A](https://bichonworks.2winter.com/appendix-a#appendix-a-6)补了四个常用词，[附录 C](https://bichonworks.2winter.com/appendix-c#answer-20)可以核对超时预算。装配教程按社区资料编写，未在实机验证。三张 Microduck 社区照片按 CC BY-NC-SA 4.0 使用。

## v0.8.0 · 2026-12-27

- [从空板接亮第一盏灯](https://bichonworks.2winter.com/lab?demo=guide)。按蓝圈接线，看看一只脚插错会发生什么。同一片金属夹上的空孔可以换着用。七步走完，断开开关，比较电源电压和灯里的电流。
- 19 章都加了「查词」和「试答一题」。从[电阻两端的读数](https://bichonworks.2winter.com/ch1#quick-check)到会牌第二次按键，每个选项都能展开看理由。[附录 A](https://bichonworks.2winter.com/appendix-a#appendix-a-6)收进了 60 个常用词，点词名就能回原文。
- 重写了不少容易卡住的步骤。拿两支表笔[从电压算出电流](https://bichonworks.2winter.com/ch1#ch1-4)，沿着[一帧串口信号](https://bichonworks.2winter.com/ch7#ch7-2)逐位读数，再跟着[测距指针](https://bichonworks.2winter.com/ch15#lab)看同一个距离为什么会有两种动作。
- 做项目时，试着给[定位器](https://bichonworks.2winter.com/ch17#ch17-4)画误差范围，给[心跳日志](https://bichonworks.2winter.com/ch18#ch18-3)改一个时间，再查查[会牌的两张图片](https://bichonworks.2winter.com/ch19#ch19-4)到底哪里不同。都能先在电脑上试。

## v0.7.0 · 2026-12-27

- [给电容充电](https://bichonworks.2winter.com/lab?demo=rc)。按一次「+1 s」，再断开 S1、合上 S2。观察电流什么时候变成负数，试试只断开 S1 会怎么样。
- [看电阻升温和烧断](https://bichonworks.2winter.com/lab?demo=burn)。切断输出可以观察冷却，烧断后重新接通也不会恢复。失效时间只适用于本书的教学参数。
- [让电机转起来](https://bichonworks.2winter.com/lab?demo=motor)，再试[扇叶被电容挡住的接法](https://bichonworks.2winter.com/lab?demo=jam)。外壳重叠会阻止运行。扇叶受阻会让电机堵转，绕组随之发热。
- 实验室增加慢放、暂停、单步和两条时间曲线。暂停后可以拖动查看历史样本，或者把读数导出为 CSV。第 2、4、8 章和[实验教程](https://bichonworks.2winter.com/lab#lab-5)补上了操作步骤和计算方法。离线版也能用。

## v0.6.0 · 2026-12-27

- 新增[3D 电路实验室](https://bichonworks.2winter.com/lab)。从一盏灯开始，或在[空白面包板](https://bichonworks.2winter.com/lab?demo=empty)上自己接线。可以旋转、俯视、按孔号放元件，接错了也能撤销。想下次接着做，记得先导出接线。
- 用万用表测电压、电流和通断。在[分压实验](https://bichonworks.2winter.com/lab?demo=divider)里拆掉电压表，看看读数为什么会变。拖动电压滑块，还能看到电源从稳压切到限流的过程。
- 试试[找短路线](https://bichonworks.2winter.com/lab?demo=short)、[让 H 桥换向](https://bichonworks.2winter.com/lab?demo=bridge)和[反接稳压管](https://bichonworks.2winter.com/lab?demo=zener)。对照发光的回路、表笔读数和支路功率，分清哪些现象正常，哪些需要断电排查。
- 离线版也能用实验室。没有 WebGL 2 时可以切到平面图。这里只算低压直流稳态，[模型参数和局限](https://bichonworks.2winter.com/lab#lab-4)列在实验步骤后面。

## v0.5.0 · 2026-12-27

- 新增[第 19 章，做一枚可编程电子会牌](https://bichonworks.2winter.com/ch19)。在[会牌编辑器](https://bichonworks.2winter.com/ch19#badge-lab)里填上中文昵称，按 B 展示项目，再把两张图和 CircuitPython 程序一起下载。
- [看 PyBadge 的正反面](https://bichonworks.2winter.com/ch19#scene-badge)，跟着按键找主控、闪存和屏幕。试着把两张图换成同一张，学会用日志找出为什么按键后画面没变。全书现在有 53 张实拍。
- [试试 AI Passport 的三个按键](https://bichonworks.2winter.com/ch19#badge-adc)，比较 446 和 447 mV 的读数。再去[电子纸会牌](https://bichonworks.2winter.com/ch19#ch19-8)的源码里找出哪一行让画面刷新。
- 离线版也能导出会牌。配套项目含两张示例图、图片检查器和模拟按键测试。板端程序尚未在实物上验证。

## v0.4.1 · 2026-12-27

- 8 组对照图都加了「实际使用图」，新增 9 张场景实拍。点照片上的编号，就能找到和它对应的说明。隐藏标记后，可以自己认一遍。
- [第 2 章](https://bichonworks.2winter.com/ch2#scene-series)用面包板找出两只电阻的分压点，再用同一条 RGB 灯带看串联和并联。还有[电容充放电实验台](https://bichonworks.2winter.com/ch2#scene-rc)供你练习读参数。
- 从[第 4 章的小风扇](https://bichonworks.2winter.com/ch4#scene-mosfet)到[第 8 章的电机换向](https://bichonworks.2winter.com/ch8#scene-bridge)，看看程序发出的控制信号最后到哪里。照片和编号在离线版里也能用。

## v0.4.0 · 2026-12-27

- [第 1 章](https://bichonworks.2winter.com/ch1#charge-journey)可以从一盏灯一路放大到铜线里的电子。试着断开开关，看看什么停了，什么还在动。
- [元件](https://bichonworks.2winter.com/ch4)和[工具](https://bichonworks.2winter.com/ch9)有了实拍照片。全书收录 41 张不同的照片，点开能看清色环、表笔插孔和引脚标记。小比熊也会陪你检查几个容易出错的步骤。
- [第 9 至 16 章](https://bichonworks.2winter.com/ch9#ch9-1)补了采购、接线、测量、排错和验收步骤。跟着[第 16 章](https://bichonworks.2winter.com/ch16)读一段开源代码，再试着写一条别人能复现的 Issue。
- 新增[比熊工坊宠物定位器](https://bichonworks.2winter.com/ch17#tracker-lab)。在电脑上回放一段虚构路线，测试室内信号、断网重发、电子围栏和告警。
- 新增[和 Agent 结对开发固件](https://bichonworks.2winter.com/ch18)。试着让它找出一行丢失的串口记录，再学怎样检查编译结果和上传目标。
- 现在共有 18 章、11 个互动实验和 4 个附录。每篇开头都能看到修订日期和改动，两个新项目的代码也放进了离线包。

### 等待更新

更多种类的按键与连接器、ESP32-C3 和 S3 的换板实操、更多传感器的实测记录，以及定位器的卫星接收、远程推送和扬声器实机验证。


## v0.3.1 · 2026-12-27

- 修复夜间封面明暗反转的问题。比熊保留黑色眼睛、鼻子和木刻线条，白毛调成柔和的暖白色。其他主题与打印版沿用原画。

## v0.3 · 2026-12-26

- 全书 16 章，另附公式、引脚与协议、练习答案和工位速查表。每章末尾可展开解题过程，也能从附录 C 返回原题。
- 9 个互动实验支持保存读数作对照。第 9 章可观察面包板里的金属夹，第 15 章可对照单门槛和双门槛指针的切换记录。
- 离线包包含 8 份独立 Arduino 草图。第 13、14、15 章依次验证传感器、舵机和桌面测距指针。
- 阅读器支持全书搜索、划线、笔记和收藏。网站与离线版均提供按章节提交勘误、修正和补充的入口。

### 从 v0.2 继续阅读

阅读器把进度、主题、字号、动效、目录视图、收藏和标注保存在浏览器本机的 `hwbook.*` 键下。v0.2 的旧划线只记录字符位置。为了避免正文改写后标到错误的句子，阅读器保留笔记记录，旧位置不会自动套用到新文字上。

换浏览器、移动文件或清除浏览器存储前，请从笔记面板导出 JSON 留存。网站和离线文件的浏览器存储彼此独立。实验读数对照和工位核对状态只在当前页有效。

## 早期勘误记录

| 日期 | 位置 | 修改 | 贡献者 |
| --- | --- | --- | --- |
| 2026-12-24 | 封面图注、前言「为什么是比熊」 | 将「学硬件」更正为「学软件」，补充比熊与动物书传统、手册气质的联系，前言版本号由 v0.1 更新至 v0.2 | Winter |
| 2026-12-24 | 图 13-1、14-1、15-1 和首页 | 重画 I2C ToF 四线与上拉、舵机三线共地、Microduck 系统闭环示意图，修复首页从 `ch01.html` 指向 `ch1.html` 的链接 | BBCat |

遇到其他问题，可以从[对应章节](https://bichonworks.2winter.com/#toc)进入反馈表单，或查看[贡献指南](CONTRIBUTING.md)。
