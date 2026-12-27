<!--meta
updated: 2026-12-27
change: 加了一份能照着做的指针对照实验，演示怎样把一句「有时不对」写清楚。
part: IV
num: 16
title: 开源硬件社区实践
subtitle: 找到上游例程，复做一次测距，再交出第一份修订
lead: 朋友照着你的接线图搭了同一根指针，打开串口却只看到乱码。你们都用了 Pololu 的库、同一块板，连跳线颜色都一样。先别拆线。把两边程序里的 Serial.begin 找出来，看看括号中的数字是不是一样。
goals: 整理一份别人能照着做的实验记录 | 从项目主页找到同版本的官方例程 | 学会判断哪些资料可以分享 | 用 Issue 或 Pull Request 参与本书修订
seo_title: 开源硬件项目的复现、许可与社区协作
description: 怎样让别人复现你的测距指针？从 Microduck、Stack-chan 等四个项目学习记录板型、接线和固件版本，核对文件许可，写一条能重现故障的 Issue。
-->

## 16.1 换个人，能照着你的记录做出同样的指针吗？

在软件仓库里切回上一个提交，工作台上的跳线仍插在原来的位置。要把实验恢复到某个时刻，除了 Git 里的代码，还得知道当时装了什么、线怎么接、怎么判断它正常。

Table: 给第 15 章的测距指针写一份复现记录

| 项目 | 这次要记下的内容 | 省略后会怎样 |
|---|---|---|
| 硬件和物料清单（BOM） | 开发板丝印与修订号、Pololu #2490、FS90、供电与线材 | 多买一个字母 R，指针就可能一直转 |
| 连接关系 | 引脚对照表、独立 5 V 的正负极、共地点、断电接线照片 | 只有一张俯拍照，线头藏在板子底下 |
| 可重建环境 | 草图版本、Arduino IDE、板卡包、板型、库作者与版本 | 同名库可能根本没有同一个 API |
| 操作与退回 | 上传、上电顺序、串口速率、发送 G、如何停机和恢复前一版 | 刚上电时静止被误报成故障 |
| 验收证据 | 白卡路径、原始日志、指针动作、未测试条件 | 很难判断下一次修改有没有引入回归 |
| 来源与授权 | 原项目、改动、每类文件的许可和第三方说明 | 下一位读者不知道哪些部分可再发布 |

:::lab 留一个别人可以复查的版本
将接线表、草图和一小段串口输出放进同一目录。写下实际安装的版本号，别抄书里的示例值。找一张空白纸，合上书，只看这个目录把接线画出来。哪根线还得靠记忆补上，就把它写回说明。
:::

### 给朋友一个可以照着找的目录

建一个名为 pointer-v1 的文件夹。先把下面几项放进去。你自己再试一次，把明天会忘记的细节写在 README 里。

```text title="一份桌面项目的目录示例"
pointer-v1/
  README.md
  wiring.jpg
  distance_pointer/
    distance_pointer.ino
  trials/
    card-near-far.txt
```

README 的第一段先写「这个版本能做什么」。第二段列出准确型号和软件版本。第三段按顺序写上电、启动和收工动作。最后抄一段自己的串口输出，再加一句「我还没验证什么」。照片里把传感器的 VIN 拍清楚。日志里保留一次错误比删到只剩漂亮数字更有用。

没有开发板也可以交一份记录。打开[第 15 章实验](ch15.html#lab)，点重置，依次输入 300、221、199、221、250 mm。记下两次 221 的不同状态，写清浏览器、书的版本和操作顺序。在标题标明「网页模拟」。让朋友不看截图，单凭操作说明复做，再比较结果。

### 给同一张截图补上前因后果

假如你只收到一张图，上面写着「221 mm，指针偏转」。朋友问你，明明说好 200 mm 才动，这算不算程序写错了？先别猜。打开刚才的实验，选正常测量，每轮开始都点一次「重置实验」。这一次只换第二个数字。

| 轮次 | 依次点这三个数（mm） | 最后一次读数 | 双门槛版的最后一条命令 |
|---|---|---|---|
| 甲 | 300 → 250 → 221 | 221 mm | 1500 µs，待机 |
| 乙 | 300 → 199 → 221 | 221 mm | 1650 µs，偏转 |

现在遮住第二列。只看最后的 221，谁也猜不出应该是哪一种。把手移开，乙组先到过 199，指针先前就已经偏转，退到 221 还不足以让它归位。

试着把这两行存进 `trials/card-near-far.txt`。第一行先写清「网页模拟，双门槛 200 / 250 mm，每轮重置」。如果你看到的和表里不同，把实际结果另写一列，保留原来的预期。以后改了门槛，再送一次相同的输入，就能看出哪一步开始有区别。

## 16.2 读四个真实项目，各带走一个方法

### 先跟着作者自己的例程测一次距离

刚接触开源硬件，最容易走通的一条路，是从手里已经能工作的器件出发，找到它的驱动作者。我们用第 13 章那只传感器练一次。只接 ESP32 和 #2490，舵机与独立电源全部撤下。改线前照旧先断电，核对[四根线的位置](ch13.html#ch13-2)。

1. 打开 [Pololu #2490 的产品页](https://www.pololu.com/product/2490)，在资料区找 Arduino 库的链接。也可在 GitHub 搜 `VL53L0X user:pololu`。进到 [pololu/vl53l0x-arduino](https://github.com/pololu/vl53l0x-arduino) 后，先确认仓库所有者和你安装的库作者一致。留意型号中间是数字 0。
2. 从仓库的分支选择器切到 Tags，选 1.3.1，依次打开 examples、Continuous、Continuous.ino。也可直接看[该版本的上游例程](https://github.com/pololu/vl53l0x-arduino/blob/1.3.1/examples/Continuous/Continuous.ino)。找三处调用，分别写下串口速率、I2C 引脚从哪里来、测距间隔由谁决定。
3. 在 Arduino IDE 里确认已安装 Pololu 的 1.3.1，打开「文件 → 示例」，在用户安装的库中找 VL53L0X 下的 Continuous。对照网页源码，检查它用的是默认 Wire 引脚。打开你所选板型的引脚定义，只有默认 SDA、SCL 与实际接线的 21、22 一致，才按原样继续。另见[乐鑫 I2C 接口说明](https://docs.espressif.com/projects/arduino-esp32/en/latest/libraries/i2c.html)。
4. 先保存原来的草图，确认允许覆盖板上程序，再验证和上传。把串口监视器从本书的 115200 改到 **9600**，按一下 EN。上游例程直接打印毫米数。把白卡从 150 mm 移到 300 mm，再移回来，保存每一处的五行。超时行单独留着。
5. 若全是乱码，先看 Serial.begin。若出现初始化失败提示，用第 7 章扫描程序复查地址。若不断出现 TIMEOUT，回到[第 13 章排查供电、通信和光路](ch13.html#ch13-5)。做完重新上传自己的 tof_read.ino，**把监视器切回 115200**，在相同位置重复测试。

| 核对项 | Pololu 1.3.1 的 Continuous | 第 13 章的 tof_read.ino |
|---|---|---|
| 串口速率 | 9600 | 115200 |
| 总线设置 | 沿用板型默认引脚 | 明写 21、22 和 100 kHz |
| 连续测量 | 上一次结束就开始下一次 | 目标间隔 50 ms |
| 日志 | 毫米数，超时时附 TIMEOUT | READY 后记录 OK、OUT 或 ERROR |

现在可以解释开头那段乱码了。两份程序都能工作，但打开监视器时要跟着程序换速率。对照实验要看同一组白卡位置对应的读数走势。两边日志行数不同，本身不能证明谁丢了数据。

### 换成陌生项目，从哪里开始找

先用器件全名、主控型号和想做的动作搜索，例如 `ESP32 VL53L0X distance`。在结果里找有接线图、版本说明和最小示例的仓库。看 README 中的实物型号是否与你手里的一致，再翻 Releases、Issues 和许可文件。找一条最小的成功现象写在纸上。没有对应硬件时，先跟着项目读图，也是一项能做完的练习。下面四个项目，各自只追一个问题。

### Microduck · 先挑机械版本

翻开 [fanhao375 的 Microduck 复刻仓库](https://github.com/fanhao375/microduck-replica)，再打开它的 [CAD 和打印资料](https://github.com/fanhao375/microduck-replica-cad)。找到 HD-1910 与 XL330 的分支资料。两种舵机的配合件不同，先定舵机版本，再找配套打印文件、紧固件、供电和控制配置。试着追踪一个关节，从 BOM 行号一路找到对应的装配图。

### HachimoDock · 看懂固件和硬件的分工

[ai-maker-lab/HachimoDock](https://github.com/ai-maker-lab/HachimoDock) 是基于 ESP32-P4 的桌面互动装置。软件仓库里能找到固件和设备协议，PCB 与装配资料则从硬件项目入口进入。下载固件前，把手中底板型号和实际芯片修订号分别记下来。还可以找出仓库的第三方声明，看看其中采用的小米 MiLoCo 相关实现有哪些单独的许可条件。

### 小智 · 确认设备和服务的边界

[78/xiaozhi-esp32](https://github.com/78/xiaozhi-esp32) 提供了多种板型的语音交互固件。选一块支持的板，顺着音频采集、网络传输和扬声器播放画三段箭头。只看到 Wi-Fi 连接成功，能证明麦克风接对了吗？尝试用本地音频测试和网络连接日志分别回答。接入服务前先了解音频和设备数据发往哪里，避免录入私人谈话。

### Stack-chan · 先让屏幕响应，再加动作

[stack-chan/stack-chan](https://github.com/stack-chan/stack-chan) 把 M5Stack、表情和动作组合成桌面机器人。先核对支持的设备及固件，再读一个表情或动作示例。尝试在不接动力的条件下，仅用屏幕或日志表示「准备转头」。等事件顺序正确，再按对应硬件说明测试舵机。

项目会更新。把实际采用的 release 标签或提交号记进 README，配图也标明对应的硬件版本。估价时用自己的 BOM 加上转接板、打印、运费和备件，别把旧帖里的总价当成今天的采购清单。

## 16.3 分文件看许可

一个仓库里，固件可能由项目作者提供，字库来自另一家公司，电路图又来自上游设计。先读根目录的 LICENSE，再检查各目录声明、文件头与第三方清单。对没有明确授权的内容，公开可见本身不能证明你有再分发权。

Table: 再发布前的核对入口，点击名称查看条款

| 许可 | 重点核对 |
|---|---|
| [MIT](https://opensource.org/license/mit) | 复制或分发软件的重要部分时，保留版权和许可声明 |
| [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0) | 附许可文本，标明修改并保留相关声明。上游有 NOTICE 时按条款传递适用内容 |
| [GPLv3](https://opensource.org/license/gpl-3.0) | 私下修改和对外交付的义务有别。分发受其约束的修改版时遵守同许可要求。交付二进制时核对对应源码及适用的安装信息要求 |
| [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | 分享时恰当署名、链接许可、标明改动。发布改编作品时按相同或兼容许可共享 |
| [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) | 同样要署名、链接许可和标明修改，许可限于非商业用途，超出范围另取授权 |

举个贴近本书的例子。你把图 15-1 重画为自己的布线图，又在旁边放了一份改动过的示例程序。可以在图注写「改编自 Winter、BBCat（WorkBuddy）与 Codex（OpenAI）共同创作的《给软件工程师看的硬件入门小册子》图 15-1，已调整接线布局，按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 共享」，并补上可用的原作链接和版次。示例程序按本书的代码许可处理，保留对应声明。依赖库、产品商标和外部照片分别核对。

## 16.4 第一份贡献，可以是一条能复现的 Issue

「舵机有时不听话」很难复现。下面是一份**假想旧版程序**的报告。先给读者看观察到的事实，再提出猜想，维护者就能自己判断下一步查什么。

```text title="Issue 示例 · 白卡在 200 mm 附近时指针反复切换"
环境    ESP32 Dev Module，Arduino-ESP32 3.2.1，Pololu VL53L0X 1.3.1
硬件    DevKitC + #2490 + FS90，接线表和供电照片见附件
版本    实验版 v1，使用单一门槛 200 mm
步骤    白卡从 300 mm 移到 200 mm，保持不动 10 秒
预期    指针稳定在一个位置
观察    读数 199、201、198、202，命令依次为 1650、1500、1650、1500 µs
对照    断电拆下舵机再测，距离仍在门槛两侧变化
猜想    读数波动触发了频繁切换
建议    试用 200 / 250 mm 两道门槛，保留同一输入序列作回归测试
```

读这份记录时，注意「观察」和「猜想」之间还隔着一次对照。拿掉舵机，距离数字仍然来回跳，说明在这次测试里，没有舵机也会出现读数波动。它还不能告诉我们波动究竟是白卡在动、光线变了，还是传感器本身的噪声。接下来可以先固定白卡，再让两版程序处理同一串数字，单独比较它们发出的命令。

发出之前，先查已有 Issue 和贡献指南。附最小复现代码、具体版本、失败次数与样本总数。照片里的设备编号、日志中的密码、令牌和私人网络信息先遮掉。若要提交改动，只改这一个行为，把第 15 章的输入序列和前后结果一并贴上去。

:::tip 让下一位读者少猜一步
如果你发现自己照着文档做了三次，第四次才想起串口里要发大写 G，最有用的贡献可能只有一行。把「看到 READY 后，确认周围安全，再发大写 G」写到接线图和运行结果之间。
:::

### 在这本书里，先选择反馈类型

打开[本书仓库](https://github.com/2winter-dev/hardware-for-software-engineers)。在 [Issues](https://github.com/2winter-dev/hardware-for-software-engineers/issues) 搜 `is:issue 221`，把默认的 is:open 条件去掉，已关闭的讨论也一起看。若有人报告过相同现象，可以把你的复现条件补在原帖下面。

回到[第 15 章](ch15.html)，打开「勘误与补充」，也可以直接到[第 15 章页尾的三个入口](ch15.html#contribute)。选好类型，GitHub 会打开一张带有章节信息的草稿表单。到这里可以放心练习，**不用为了走一遍流程而发测试帖**。提交真实反馈前请确认已经登录，检查标题与页面地址，按表单说明补齐内容。

| 你的情况 | 选哪个入口 | 应该写清什么 |
|---|---|---|
| 发现图和表里的脚号对不上 | **报告勘误** | 原文位置、冲突点、核对依据 |
| 想把一句容易误读的话改得更准 | **建议修正** | 原句、替换后的句子、理由 |
| 希望多一组边界输入或一张对照图 | **补充内容** | 卡在哪一步、希望补什么、参考资料 |

举个练习。有人读懂了两次 221 mm 为什么不同，又想到一个问题，「卡片正好停在 200 mm 或 250 mm 呢？」先读完现有章节，若已有解释就不必重复发帖。以下是一份可以在本地笔记里练写的补充建议。

```text title="练习用 Issue 草稿"
标题    【补充内容】第 15 章，给两个临界值各加一条测试
页面    https://bichonworks.2winter.com/ch15#ch15-2
卡点    我明白 221 会保留状态，还想确认等于门槛时走哪个分支。
建议    从待机开始，依次输入 200、249、250 mm。
预期    进入靠近、保持靠近、回到待机。
依据    distance_pointer.ino 的 nextNear 函数。这里只核对代码，实物未测。
```

如果只是第一次练习，写完草稿就已经达到了目的。真正遇到问题时再按[创建 Issue 的操作说明](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-an-issue)提交，记下编号。愿意把改法也交上来，可以再提一份 Pull Request，简称 PR。维护者会在里面看到你改了哪些行。

### 只改一句话，用浏览器完成

1. 进入 [第 15 章的书稿](https://github.com/2winter-dev/hardware-for-software-engineers/blob/main/content/15-system.md)。点铅笔图标。没有直接写入权限时，GitHub 会引导你创建自己账号下的副本，也就是 Fork。也可以先在[仓库首页](https://github.com/2winter-dev/hardware-for-software-engineers)点 Fork，再点 Create fork，在自己的副本里编辑。
2. 搜「同样是 221 mm」，在相应解释后另起一段，试写「从待机开始，依次给出 200、249、250 mm。三个样本中，哪两个会触发状态切换？」只改这一处。仓库根目录已经能看见 content，路径前面不需要再加 book。
3. 点 Preview 看改动。GitHub 的预览只能帮你核对 Markdown，书里的互动模型还要用本地生成的阅读器检查。点 Commit changes 或 Propose changes，写简短标题，选新分支，例如 `docs/ch15-boundaries`。
4. 只练习就保留在自己账号的分支里。真的希望合并，再在 Compare & pull request 页面检查左边的目标是上游 2winter-dev 的 main，右边是自己的新分支。查看 Files changed，确认只出现预期的书稿差异，再写说明并提交。

界面文字可能因语言与权限略有不同。可以对照 GitHub 的[网页编辑文件](https://docs.github.com/en/repositories/working-with-files/managing-files/editing-files)和[从 Fork 发起 PR](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/creating-a-pull-request-from-a-fork)两份图解。

### 需要预览网页，用本地分支完成

这条路线和上面的网页编辑任选一条。如果已经用网页创建了同一分支，别再重复创建。以下从刚刚 [Fork 好](https://docs.github.com/en/get-started/quickstart/fork-a-repo)的副本开始，假设电脑已有 Git 和 Python 3.9 或更新版本。把 YOUR-NAME 换成你在 GitHub 上的用户名。

```bash title="在自己的副本里创建分支"
git clone https://github.com/YOUR-NAME/hardware-for-software-engineers.git
cd hardware-for-software-engineers
git remote -v
git switch -c docs/ch15-boundaries
```

读一下 origin 后面的地址，应指向你自己的副本。在编辑器打开 `content/15-system.md`，按上面的例子补入一段，保存。然后回到刚才的终端，运行下面两行。

```bash title="构建两种版本，在本机预览"
python3 release.py
python3 -m http.server 8000 --bind 127.0.0.1 -d dist
```

第一条会检查站内链接和练习锚点，生成离线版和线上版。检查失败就先看终端里指出的文件、链接或行号。第二条会一直运行，等浏览器访问。打开 `http://127.0.0.1:8000/ch15.html#ch15-2`，检查自己的新段落。找到下方实验，点重置，把距离滑块调到 200、249、250 mm。可先拖到附近，再选中滑块，用键盘方向键微调。从 300 mm 开始，依次向下到 200、向上到 249 和 250，别越过目标再折返。把三处显示的结果记下来。

回到终端按 Ctrl+C 结束预览。先看工作区有哪些文件改了，再把准备提交的那一份加入暂存区。

```bash title="核对改动，提交到本地分支"
git status --short
git diff -- content/15-system.md
git add content/15-system.md
git diff --cached
git commit -m "docs(ch15): 补充两处滞回边界的练习"
```

到这里改动还在本机。要把这次修改放到自己的 GitHub 副本，再运行 `git push -u origin docs/ch15-boundaries`。如果遇到登录提示，参看 [GitHub 远程仓库连接说明](https://docs.github.com/en/get-started/git-basics/about-remote-repositories)。不要把令牌写进命令、截图或 Issue。

### PR 发出以后

在自己的 Fork 页面点 Compare & pull request，核对目标和来源分支。想让维护者看懂改动，可以按下面的格式写。只填你确实检查过的内容。

```text title="PR 说明草稿"
改动位置    content/15-system.md，15.2 的滞回解释
为什么改    让读者能自己核对小于等于和大于等于两个条件。
怎样检查    从待机开始，依次经过 200、249、250 mm。
实际结果    逐项填写网页显示、构建结果和浏览器版本。
未验证      例如没有在实体传感器上测量。
关联讨论    有对应 Issue 时填它的真实编号。
```

提交后看 Checks 里哪一项通过、哪一项失败。维护者若请你换一个例子，继续在同一个分支修改、重测、提交并推送，原 PR 就会更新。回复时说明改在哪一行、怎样核对。合并后等网站更新，再从正式地址读一遍对应段落。具体文件位置和授权要求见[本书贡献指南](https://github.com/2winter-dev/hardware-for-software-engineers/blob/main/CONTRIBUTING.md)，也可参考 [GitHub 如何处理评审反馈](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/incorporating-feedback-in-your-pull-request)。

下一章要做一个桌面宠物定位器原型。把今天这张记录表带过去。先写清楚准备观察什么、怎么判断一次成功，再决定让哪些器件上桌。到了第 18 章，还可以把这份记录交给 Agent，看看它能帮你核查哪些地方。想试试拆解活动现场发的电子徽章，可以直接去[第 19 章看 AI Passport 的按键](ch19.html#ch19-7)，跟着电阻值找到处理按键的那几行代码。

## 本章小结

第一次接 LED 时，你要找一条闭合的电流路径。现在，面对一台有十五个关节的机器人，你也能先挑出一条供电路径、一条信号路径和一个有预期结果的动作。把这三样写清楚，下一位拿到板子的人，就有了一个可以动手验证的起点。

**练习 16-1**　你改进了第 15 章的测距指针，准备发布自己的版本。仓库至少应包含哪五样东西，各起什么作用？如果文档改编自一份 CC BY-SA 4.0 的接线图，发布时怎样署名、说明修改和共享改编结果？（参考答案见附录 C。）
