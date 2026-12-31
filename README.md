# 给软件工程师看的硬件入门小册子

[在线读](https://bichonworks.2winter.com/) · [翻目录](https://bichonworks.2winter.com/#toc) · [元件博物馆](https://bichonworks.2winter.com/museum) · [3D 电路实验室](https://bichonworks.2winter.com/lab) · [串口观察台](https://esp.2winter.com/) · [固件体检](https://esp.2winter.com/inspect) · [固件练习](https://esp.2winter.com/firmware) · [排障练习册](https://bichonworks.2winter.com/practice) · [随章实验](https://bichonworks.2winter.com/#labs) · [下载离线版](https://github.com/2winter-dev/hardware-for-software-engineers/releases/latest) · [更新日志](CHANGELOG.md)

冰箱门还剩一条缝的时候，里面的灯到底灭了没有？在[前言](https://bichonworks.2winter.com/preface)里，我们把冰箱门上的开关装进了一只木盒。慢慢合上盖子，隔着透明侧板，就能看清灯是在哪一刻灭的。

如果你也想亲手做点东西，却连第一根线该插在哪儿都拿不准，欢迎来比熊工坊。手边没有工具，在浏览器里也能接亮第一盏灯。

<a href="https://bichonworks.2winter.com/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/home-night.png">
    <img src="docs/screenshots/home.png" alt="比熊工坊的书籍封面和器材路线与六部分目录">
  </picture>
</a>

## 从手边的东西开始

[首页](https://bichonworks.2winter.com/#routes)有三条路。还没买器材，先在屏幕上点盏灯。只有一块 ESP32，跟着照片认出板子，上传第一个程序。已经有一包零件，就拿出一件，到[元件博物馆](https://bichonworks.2winter.com/museum)里对照着找。

有两只旋钮，一只转到头就停，另一只一直转也没事。[把它们放在一起看看](https://bichonworks.2winter.com/museum?compare=potentiometer,encoder#catalogue)，先猜猜哪只适合调亮度，哪只适合翻菜单。想知道自己认对没有，往下看，拿起万用表就能试。

[![旋转电位器和增量式旋转编码器并排放在一起，下面是识别和选型方法](docs/screenshots/museum.png)](https://bichonworks.2winter.com/museum?compare=potentiometer,encoder#catalogue)

[元件博物馆](https://bichonworks.2winter.com/museum#catalogue)里有 68 件元件、模块和工具。可以按型号或用途找，点开实拍看大图，拖动模型找引脚。也可以点「看图认件」，每次认五件，认错的单独再练。模型用来认外形，实际接线要看自己那款的引脚图。能在 3D 电路实验室里接线的八件展品另有直接入口。

图中两张照片分别来自 [Evan-Amos](https://commons.wikimedia.org/wiki/File:Electronic-Component-Potentiometer.jpg)（公有领域）和 [SparkFun Electronics](https://commons.wikimedia.org/wiki/File:Rotary_Encoder_-_Illuminated_%28RGB%29_%2833888650838%29.jpg)（[CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)）。

想做点用得上的东西？试试把木盒里的灯装进[床头柜的抽屉](https://bichonworks.2winter.com/projects#drawer-lamp)。抽屉明明关紧了，灯怎么还亮着？把开关往前挪两毫米再试。等你找到了合适的位置，跟着[第 25 章](https://bichonworks.2winter.com/ch25)给它画一块小电路板。

还可以去[仪器实验室](https://bichonworks.2winter.com/instruments)学看波形，或在[拆解室](https://bichonworks.2winter.com/teardowns)看看无线鼠标底下的光是怎么照到桌面上的。想自己选难度，可以从[十件作品](https://bichonworks.2winter.com/projects)里挑一件。

想知道板子画对了没有？在[断电的裸板上](https://bichonworks.2winter.com/ch25#board-test)点两个焊盘，把虚拟表笔放上去。先测 A 板，再换 B 和 C。哪块板上的灯会一直亮，哪块怎么按也亮不了？

## 断了网，小钟还能陪你跨年吗？

打开[桌面时钟](https://bichonworks.2winter.com/clock)，离午夜只剩七秒。断开模拟器里的 Wi-Fi，按两次「+5 秒」，看看日期变了没有。再让小钟断电重来。温度还能量，时间为什么变成了一排横线？

[![带比熊图案的桌面时钟，屏幕显示 23:59:53，温度 23.6 摄氏度](docs/screenshots/clock.png)](https://bichonworks.2winter.com/clock#clock-lab)

桌上有 ESP32 和一块 128 × 32 的 I²C 小屏幕，就能跟着[实拍认线](https://bichonworks.2winter.com/clock#clock-pins)，[下载程序](https://bichonworks.2winter.com/clock#get-clock)，做一只自己的小钟。温湿度模块可以等屏幕走起来以后再加。

## 第一次接线，可以先不买板子

打开[跟着接第一盏灯](https://bichonworks.2winter.com/lab?demo=guide)。从左上角的红线开始，按顺序点两个蓝圈。接好第一根跳线，接下来该拿哪件、两只脚该往哪儿放，板子上都会标出来。手机上不方便点小孔，可以按「填入孔号」，看清位置再按「放置」。

[![电阻刚刚装好。现在把红灯的两只脚插进标了 1 和 2 的孔，让它跨过面包板中间的沟](docs/screenshots/guide.png)](https://bichonworks.2winter.com/lab?demo=guide)

接到红灯这一步，试着先点 2 再点 1。看完提示，交换两只脚，继续接。灯亮以后再断开开关，仔细看一眼电源的电压和电流。灯灭了，哪一个数还在？

看见「压降」这样的生词，点章首的「查词」，或者直接查[这 82 个常用词](https://bichonworks.2winter.com/appendix-a#appendix-a-6)。每章都有一道小题，点开选项就能看理由。可以先试[第 1 章的读表题](https://bichonworks.2winter.com/ch1#quick-check)。

## 开发板发来的数字是什么意思？

有时刚打开串口窗口，屏幕上已经是 `cycle=7` 了。前面六次去哪儿了？打开[串口观察台](https://esp.2winter.com/#11-1)，试试「晚打开几秒」和「中途重启」，点一行就能看到解释。11 组示例都能直接回放。手里有板子，也可以粘贴自己的日志，或在桌面版 Chrome、Edge 里接收串口输出。使用真机前请先看[接线与复位提醒](esp/README.md)。

[![比熊工坊串口观察台，左边逐行显示点灯计数，右边按程序画出电平变化](docs/screenshots/esp.png)](https://esp.2winter.com/)

连续三次心跳，前两次隔了 440 毫秒，后两次隔了 560 毫秒，平均正好半秒。你会让它通过吗？打开[选段排查](https://esp.2winter.com/?review=1#18-2)，点「定位异常」，看看是哪两次偏离了预期。你可以把选中的几行交给编程助手，也可以下载复查包，用 Python 自己核对。

[![从心跳曲线的两个橙点定位超出允许范围的间隔](docs/screenshots/esp-trace.png)](https://esp.2winter.com/?review=1#18-2)

标题下方的「连接开发板」可以[直接打开真机日志](https://esp.2winter.com/#11-usb)。想知道程序存在哪里？到[芯片与分区](https://esp.2winter.com/device)点一下 `app0` 和 `app1`，试着解释为什么同一块板子能放两份程序。看示例、导入分区表都不用接板子。

手头有测距板，可以跟着[第 13 章](https://bichonworks.2winter.com/ch13)把白卡放在 150、300、150 毫米三个位置。每次[采集五条记录](https://esp.2winter.com/?tool=sample#13)，把卡放回原处时，读数也跟着回来了吗？遇到超时也先留着。没有板子，直接回放示例就能练。

在采集区找到「对照两轮测量」，点「试一组对照」。A 的中位数正好落在尺子的 150 mm，B 却总在 155 mm 左右。看看下面的图，你愿意把哪一轮的结果叫作「更稳定」？

[![白卡放在同一位置时，A 和 B 的读数跨度分别为 464 毫米和 2 毫米](docs/screenshots/esp-rounds.png)](https://esp.2winter.com/?tool=sample#13)

## 一排 .bin 文件，先看哪一个？

打开[固件体检](https://esp.2winter.com/inspect?budget=288#13)，试试只给程序留 288 KiB。点灯和心跳都放得下，测距程序还差四个扇区。你也可以打开自己编译的经典 ESP32 应用和分区表，在浏览器里核对文件结构和空间。

[![选择心跳程序的第一段，查看文件内偏移、闪存位置和运行时的内存地址](docs/screenshots/esp-inspect.png)](https://esp.2winter.com/inspect#18)

## 旧备份里还留着这份程序吗？

假设你找到了上个月编译的程序，手上还有一份开发板的完整备份。先别急着把程序刷回去。打开[在备份里找程序](https://esp.2winter.com/inspect?match=1#18)，试试「两边都放」。两个分区里的内容都对得上，你能看出当时跑的是哪一份吗？

再点「只改 app1 里的一个字节」，看看能不能从分区起点算出它的位置。三份示例都可以直接试，换成自己的文件也只在浏览器里核对。

[![在模拟备份里找到 app1 中不同的那个字节，距离分区起点 32 字节](docs/screenshots/esp-match.png)](https://esp.2winter.com/inspect?match=1#18)

## 两块板子都报 hb-v1，怎么分清？

试试[运行版本核对](https://esp.2winter.com/inspect?run=1#18)。先换程序，再换分区，看看哪一行变了。想让自己的板子报告构建摘要和分区起点，可以跟着[第 18 章](https://bichonworks.2winter.com/ch18#ch18-8)做一次 BuildProbe 练习。

[![摘要相同，报告的分区起点与所选分区不同](docs/screenshots/esp-run.png)](https://esp.2winter.com/inspect?run=1#18)

## 烧录到一半，线松了怎么办？

试试[固件练习](https://esp.2winter.com/firmware)。点「模拟烧录」，看看四段里哪一段没写全，再恢复备份。模拟板用的是随书程序实际编译出的文件，不用接开发板。想试自己的程序，可以下载源码，在 Arduino IDE 里打开。

[![四段固件和模拟断线练习](docs/screenshots/firmware.png)](https://esp.2winter.com/firmware)

换成[只写错一个字节的练习](https://esp.2winter.com/firmware?fault=corrupt#18)，点「模拟烧录」。沿着橙色格子一路放大，看看能不能找到那个字节。再点「对照烧录前」，怎么一下子多出这么多橙色？[第 18 章](https://bichonworks.2winter.com/ch18#ch18-6)会带你把这两次比较分开看。

[![烧录后对照预期结果，在闪存差异图中放大到单个字节](docs/screenshots/esp-flash-map.png)](https://esp.2winter.com/firmware?fault=corrupt#18)

## 灯亮着，表上怎么还有个负号？

打开[第一道排障题](https://bichonworks.2winter.com/practice#case-1)。先看看红笔放在哪儿，再看黑笔读到多少伏。动手交换两支表笔之前，猜猜灯会不会变暗。

[![排障练习中的两支表笔，红笔一端为 1.925 V，黑笔一端为 3.299 V](docs/screenshots/practice.png)](https://bichonworks.2winter.com/practice#case-1)

在[接好线的实验台](https://bichonworks.2winter.com/lab?demo=probes)上试一次。电压从 −1.374 V 变成 +1.374 V，电流还在 6.244 mA。也可以试试[给分压器接上负载](https://bichonworks.2winter.com/lab?demo=loading)，或查查[电源设了 3.3 V，怎么只输出约 1 V](https://bichonworks.2winter.com/lab?demo=cc)。这些是模拟读数，桌上的元件会有差异。

全书每章都有一道这样的题。看完记录，点开选项就能核对理由。答错过的题会留在「复习错题」里，直到下次一遍答对。想带到工作台边，在[练习册](https://bichonworks.2winter.com/practice)里点「打印全册」，沿虚线把答案折到背面。

## 开关断了，铜线里的电子还在动吗？

打开[第 1 章的三维电路](https://bichonworks.2winter.com/ch1#charge-journey)，合上开关。灯亮了。现在点「剥开铜线」，再点「进入晶格」。你会看见一群蓝点在动。

试着断开开关。先盯住一个点，再看看这一群点还会不会一起往左挪。

[![合上开关的 LED 电路，上方铜线里的电子平均向左漂移](docs/screenshots/charge.png)](https://bichonworks.2winter.com/ch1#charge-journey)

试完再去看[这盏灯里流过多大电流](https://bichonworks.2winter.com/ch1#lab)。先保存一组读数，把 220 Ω 换成 1 kΩ，看看电流小了多少。等你拿到实物，就能用万用表检查自己算得准不准。

## 把万用表接上，电压会变吗？

打开[3D 电路实验室](https://bichonworks.2winter.com/lab)，按「运行」。红表笔碰着灯的长脚，黑表笔碰着短脚。电源设的是 5 V，为什么表上只有 1.98 V？试着把两支表笔移到电阻两端，看看能不能找回剩下的 3 V。

[![3D 面包板上的红灯已经亮起，万用表显示 1.983 V，右边是电源的总电流曲线](docs/screenshots/workshop.png)](https://bichonworks.2winter.com/lab)

再打开[两只电阻分压](https://bichonworks.2winter.com/lab?demo=divider)。两只电阻都是 1 MΩ，按说应该平分 5 V，表上却只有 2.38 V。记下读数，拆下 V1，重新运行。看 R2 的压降变了多少。原来表笔接上去，电路里也多了一条路。

想自己搭就从[空板](https://bichonworks.2winter.com/lab?demo=empty)开始。照着[孔位表](https://bichonworks.2winter.com/lab#lab-2)搭好，导出接线，下一次还能接着改。想练习排错，试试[找短路线](https://bichonworks.2winter.com/lab?demo=short)或[让 H 桥换向](https://bichonworks.2winter.com/lab?demo=bridge)。故障只在网页里试。

## 切断电源，什么还在动？

打开[电机起动实验](https://bichonworks.2winter.com/lab?demo=motor)，点一次「+1 s」。记下转速，点「切断输出」，再走一秒。电源上的电流已经是零了，扇叶怎么还没停？

[![电机起动一秒后转速约 4400 rpm，蓝线是转速，橙线是支路电流](docs/screenshots/motor.png)](https://bichonworks.2winter.com/lab?demo=motor)

再试试[扇叶旁边多了一只电容](https://bichonworks.2winter.com/lab?demo=jam)的接法。按同样的步骤，电机这回转不起来，电流却大了十几倍。照着[换孔表](https://bichonworks.2winter.com/lab#lab-7)把电容挪开一列，再运行一次。接线关系没变，电机却能转了。

- 想看电压怎么慢慢降下来？[给电容充放电](https://bichonworks.2winter.com/lab?demo=rc)，看着表笔，试试只断开充电开关。
- 想知道超功率会怎样？[观察电阻发热和烧断](https://bichonworks.2winter.com/lab?demo=burn)，再换只额定功率更大的电阻。点「暂停」可以拖动曲线查读数，也能导出 CSV。

实验室按[教学参数](https://bichonworks.2winter.com/lab#lab-6)估算温升和失效，用简化的外形检查碰撞。实际器件能承受多大电流、能否安全安装，还得查规格书、核对尺寸和实测。

## 电路图里的一个点，在桌上长什么样？

打开[第 2 章的实际使用图](https://bichonworks.2winter.com/ch2#scene-series)。两只电阻的引脚明明没有碰到，为什么算串联？点照片上的 **2**，看看它们插在面包板的哪两个孔里。再往下翻，一条 RGB 灯带里就能同时找到串联和并联。

全书 9 组图都能在「抽象图」「形象图」「实际使用图」之间切换。想自己找一次，可以先隐藏标记。

[![第 2 章的实际使用图，点编号 2 找到两只电阻的分压点](docs/screenshots/series.png)](https://bichonworks.2winter.com/ch2#scene-series)

截图中的照片来自 [Toluaj 的面包板](https://commons.wikimedia.org/wiki/File:Breadboard_and_resistors.jpg)和 [Tyler Cooper 的 RGB 灯带](https://learn.adafruit.com/assets/2681)，均按 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) 共享。书中在照片上叠加了可隐藏的编号。

## 第一次动手，先搭一盏灯

[第 9 章](https://bichonworks.2winter.com/ch9)有一张采购单。先看第一轮用到的东西，不用一次买齐。全书有 **114 张实拍照片**，看不清表上的字、舵机插头或元件色环，可以点开大图。

[![面包板的三维剖视图，能看清每个孔下方的金属夹](docs/screenshots/breadboard.png)](https://bichonworks.2winter.com/ch9#lab)

试着找一下 `a4`、`a5` 和 `e4`。哪两个孔靠得最近？哪两个孔下面是同一片金属？在[面包板实验](https://bichonworks.2winter.com/ch9#lab)里看完，再拿断电的空板，用万用表的通断档验证一次。

> [!IMPORTANT]
> 书里只动手做低压直流实验。第一次通电前先看[上电检查](https://bichonworks.2winter.com/ch10#ch10-3)。换线、改插孔、测电阻或通断之前，关掉输出，断开所有电源和 USB，确认没有残余电压。照片里的板子和你手里的版本可能不同，接线要逐个核对引脚名。

灯亮了，再把它交给 [ESP32](https://bichonworks.2winter.com/ch11) 控制。之后试试[测距模块](https://bichonworks.2winter.com/ch13)和[舵机](https://bichonworks.2winter.com/ch14)，把两样东西连起来，做一根会跟着白卡动的指针。

[![桌面指针实验，比较同一串距离读数下两种程序的动作](docs/screenshots/pointer.png)](https://bichonworks.2winter.com/ch15#lab)

在[第 15 章](https://bichonworks.2winter.com/ch15#lab)依次点 **300 → 221 → 199 → 221 → 250**。同样是 221 毫米，为什么指针第一次没动，第二次却停在了另一个位置？答案就在下面两行记录里。

你也可以拿[这份日志](https://bichonworks.2winter.com/ch15#ch15-5)练习排错。六条读数里，有一条给舵机发错了指令。先用纸笔圈出可疑的一行，再跑一遍随书的 Python 检查程序，看看它会停在哪里。

## 四个可以单独做的项目

### [从一颗舵机到双足机器人 Microduck](https://bichonworks.2winter.com/ch20)

你和小鸭子面对面站好。它的左膝，在你的左手边还是右手边？先在[三维图](https://bichonworks.2winter.com/ch20#duck-lab)上点 **23**，再转到背面找一遍。试着断开 22 和 23 之间的信号线，看看脚踝还能不能回答主控。

[![Microduck 教学模型，金色标出左膝，下方可以挑一段线模拟断线](docs/screenshots/microduck.png)](https://bichonworks.2winter.com/ch20#duck-lab)

- **还没买器材**，找十五张纸片，把左右膝的编号换一换。用[随书脚本](projects/microduck/)看看，为什么号码一个不少，程序却能发现装错了。
- **准备装一台**，从[飞特平脚版的物料单](https://bichonworks.2winter.com/ch20#ch20-3)开始。跟着照片认零件、查线序、给单颗舵机编号，再[装一只左脚](https://bichonworks.2winter.com/ch20#ch20-7)。每次收工前，在[工位记录](https://bichonworks.2winter.com/ch20#duck-log)里记下还没查清的事。记录只留在当前浏览器，可以单独导出 TXT。

装配资料来自 [Microduck 社区复刻项目](https://github.com/fanhao375/microduck-replica)和[机械仓库](https://github.com/fanhao375/microduck-replica-cad)。随书模型用来认位置和排查断线，不能检查真实尺寸、碰撞和受力。网页和名册脚本都不会控制机器人。

### [做一枚可编程电子会牌](https://bichonworks.2winter.com/ch19#badge-lab)

去参加下一次技术聚会，你会在工牌上写什么？先把「小白」换成自己的昵称。按一下右边的 **B**，写上你最近在做的项目。再按一下 **A**，看看刚才写的名字还在不在。

[![第 19 章的电子会牌编辑器，修改昵称和配色，用 A、B 键切换页面](docs/screenshots/badge.png)](https://bichonworks.2winter.com/ch19#badge-lab)

网页能把两张中文图片和程序打成一个 ZIP。手头有 Adafruit PyBadge 标准版，就跟着[实拍拆解](https://bichonworks.2winter.com/ch19#scene-badge)找出主控和按键，再按[配套教程](projects/conference-badge/)用 USB 上板，核对换页日志。没有板子，也能在电脑上检查图片，试试[AI Passport 怎样用一根信号线区分三个按键](https://bichonworks.2winter.com/ch19#badge-adc)。

### [比熊工坊宠物定位器](https://bichonworks.2winter.com/ch17#tracker-lab)

把时间拖到第 20 秒，记下告警状态。再把第 4 个位置从 112 米改到 105 米。只差 7 米，为什么这次没报警？

[![围栏回放，查看距离、定位误差、采样时间和告警](docs/screenshots/tracker.png)](https://bichonworks.2winter.com/ch17#tracker-lab)

翻到[项目目录](projects/pet-tracker/)，还能用两个终端模拟收发位置，试试断网重发、室内蓝牙信号判断和告警去重。这个桌面原型用的是虚构路线，扬声器开关只输出日志。真实定位、手机推送和佩戴测试都还没有做，请别给宠物戴上它。

### [和 Agent 结对开发固件](https://bichonworks.2winter.com/ch18)

给编程助手一份故意丢了一行的串口记录，看看它能不能找出问题。接着让它帮你改程序、检查差异、编译，再一起核对板型、版本和端口。[配套脚本](projects/agent-lab/)只生成待复核的上传命令，最后一步由你决定并执行。

下载仓库或解压离线包，在根目录打开终端。有 Python 3.9 或更新版本，就能试这三条命令。

```bash
python3 projects/pet-tracker/tracker.py replay
python3 projects/pet-tracker/remote_demo.py --speaker
python3 projects/agent-lab/bench.py demo
```

第一条回放路线，第二条模拟断网和扬声器控制，第三条会依次显示 `PASS` 和 `REJECT`。最后这个拒绝正是我们想看到的，有一帧数据丢了。

## 读到一半，去哪儿找答案？

- 查[公式和单位](https://bichonworks.2winter.com/appendix-a)、[引脚和协议](https://bichonworks.2winter.com/appendix-b)、[练习答案](https://bichonworks.2winter.com/appendix-c)，或打印一张[工位记录单](https://bichonworks.2winter.com/appendix-d#appendix-d-11)。
- 按 `/`、`Ctrl + K` 或 `⌘ + K` 搜索。点 `Aa` 调字号、底色和动效。三维实验可以拖着转，浏览器不支持 WebGL 2 时可以看平面图，Microduck 也能直接用接线表练习。
- 选中文字划线，再点划线写笔记。进度、收藏和笔记存在当前浏览器里。换电脑前，打开「标注与收藏」导出 JSON。到新电脑上导入，核对条数再合并。排障进度只存在当前浏览器里，Microduck 工位记录可以另存成 TXT。
- 下载[离线包](https://github.com/2winter-dev/hardware-for-software-engineers/releases/latest)，完整解压后打开 `index.html`。26 章、4 个附录和照片都能离线看，26 道排障题、24 个随章实验、元件博物馆、仪器实验室、拆解室和 3D 电路实验室也能离线用。`examples/` 里有随章草图、串口回显和第 15 章的排错练习。独立项目在 `projects/`，新增的草图和 KiCad 板图在 [projects/studio/](projects/studio/)。

第 19 章参考 CircuitPython 11.0.1 和 10.2.1 的接口。前面的 ESP32 实操用的是经典 ESP32-DevKitC V4（ESP32-WROOM-32 系列）、Pololu #2490 测距板和 FS90 位置舵机。[编译记录](https://github.com/2winter-dev/hardware-for-software-engineers/actions/workflows/firmware.yml)使用 Arduino-ESP32 3.3.5 和 Pololu VL53L0X 1.3.1。书里的接线、烧写和动作还没有经过实机验证。

## 想一起写这本书

读到一句拗口的话、发现图上少了一根线，或者照着做却卡在某一步，都可以点章节右上角的「勘误与补充」。它会把章节地址带进 GitHub 表单。也可以直接[报错](https://github.com/2winter-dev/hardware-for-software-engineers/issues/new?template=errata.yml&labels=errata)、[建议修正](https://github.com/2winter-dev/hardware-for-software-engineers/issues/new?template=correction.yml&labels=correction)或[补个例子](https://github.com/2winter-dev/hardware-for-software-engineers/issues/new?template=addition.yml&labels=addition)。

第一次参与开源项目，可以跟着[第 16 章](https://bichonworks.2winter.com/ch16)走一遍。想自己改两段文字，在本地这样预览。

```bash
git clone https://github.com/2winter-dev/hardware-for-software-engineers.git
cd hardware-for-software-engineers
python3 build.py
python3 -m http.server 8000 --bind 127.0.0.1 -d dist
```

打开[本地首页](http://127.0.0.1:8000/)。日常改书稿只用 Python 标准库。运行 `python3 release.py` 会检查链接、生成 `dist/` 和 `site/`，再把离线 ZIP 放进 `../output/`。模型打包、测试和自动部署的说明见[贡献指南](CONTRIBUTING.md)。

## 作者与许可

**Winter、BBCat（WorkBuddy）与 Codex（OpenAI）共同创作。** Winter 把握方向，BBCat 编写初稿，Codex 参与修订、图解、互动实验和项目开发。

正文和原创插图按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 共享。实拍照片的署名、原图和许可在图注及[随章照片清单](assets/photos/credits.json)、[元件与拆解照片清单](assets/atlas/credits.json)里。其中三张 Microduck 社区照片仅限非商业使用。程序和会牌模板采用 [MIT](LICENSE)，详见[分项许可](LICENSE.md)。

比熊工坊第 001 号作品 · v0.22.0。封面与编排致敬 O'Reilly 动物书系列。本书与 O'Reilly Media 无关联，亦未获其授权或背书。
