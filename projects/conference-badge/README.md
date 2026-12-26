# 做一块能翻页的电子会牌

有人问你叫什么，亮出「小白 · 比熊工坊」。对方好奇你在做什么，按 **B**，屏幕换成「宠物定位器 · 来聊聊电子围栏」。按 **A** 回到姓名页。

还没买板子？先去[第 19 章的会牌编辑器](https://bichonworks.2winter.com/ch19#badge-lab)改个昵称。两页都看一遍，下载并解压 `bichon-badge.zip`。只写你愿意公开展示的内容。屏幕上的字已经画进图片里，板子不用安装中文字体。

## 在电脑上看第一版

| 按键 | 初始画面 | 板子读到的编号 |
| --- | --- | --- |
| A（开机默认页） | ![姓名页](name.bmp) | 1 |
| B | ![项目页](project.bmp) | 0 |

浏览器如果不显示 BMP，可以在电脑上直接打开这两张图。把图片缩到原始大小，在一臂远的地方看，能一眼读出名字吗？先改掉那些得眯起眼睛才能读清的字。

下面的检查可选。用 Python 3.9 或更新版本，在本目录打开终端，Windows 上可以用 `py -3` 代替 `python3`。前两条检查随书示例，最后一条检查你刚解压的目录。请把引号里的路径换成自己的。

```sh
python3 check_badge.py
python3 -B -m unittest -v
python3 check_badge.py "下载目录/bichon-badge"
```

两张图分别通过格式检查、像素内容也不一样，会看到三行 `PASS`。试试在练习副本里把姓名页再复制一份，覆盖项目页。格式仍能通过，最后一行会报 `FAIL`。这就解释了一个看起来像按键失灵的问题。

检查器只认本实验的导出格式。每张图宽 160、高 128，24 位、不压缩，像素从最下面一行开始排列。每行占 480 字节，刚好是 4 的倍数。整张图加上文件头共 `54 + 480 × 128 = 61,494` 字节。检查通过后，仍要自己看字有没有被截掉、图片方向对不对。

## 用 USB 点亮实物

用一块你可以改写的 [Adafruit PyBadge 标准版 #4200](https://www.adafruit.com/product/4200) 和一根能传数据的 Micro USB 线。先在桌上做，断开外设和电池。这份程序只用 CircuitPython 的内置模块，按 11.0.1 和 10.2.1 核对过接口，无需另装库。普通电脑上的 Python 用来检查文件和跑测试，`code.py` 交给板子运行。

1. 接上 USB。若已有 `CIRCUITPY` 盘，先把里面的文件完整备份到电脑。打开盘里的 `boot_out.txt`，核对板型和版本，已装匹配的 CircuitPython 就跳到第 3 步。安装固件会覆盖原有程序，原来跑其他固件的板子要先备好可以恢复的版本。
2. 需要安装时，到 [PyBadge 下载页](https://circuitpython.org/board/pybadge/)取与板型对应的 CircuitPython UF2 固件。按[安装图解](https://learn.adafruit.com/adafruit-pybadge/installing-circuitpython)快速连按两下背面的 Reset。常见的引导盘叫 `BADGEBOOT`。若盘名不同，先核对盘里的 `INFO_UF2.TXT` 和[引导器说明](https://learn.adafruit.com/adafruit-pybadge/updating-the-bootloader)。把固件拖进确认过的引导盘，等它消失、`CIRCUITPY` 出现。
3. 在随书示例和刚才解压的文件里选一套。先复制 `name.bmp` 和 `project.bmp`，最后复制 `code.py`，三个文件都直接放进 `CIRCUITPY` 根目录。别连外层文件夹一起拖进去。文件一改变，板子就可能重新运行程序。
4. 等写入结束，按[官方保存说明](https://learn.adafruit.com/adafruit-pybadge/creating-and-editing-code)安全弹出或同步磁盘，再考虑拔线或复位。先看姓名页，接着依次按 **B、B、A**，每次按住约半秒再松手。预期依次看到项目页、原来的项目页、姓名页。

## 看看这三次按键发生了什么

打开 [USB 串口控制台](https://learn.adafruit.com/adafruit-pybadge/kattni-connecting-to-the-serial-console)，从姓名页开始按 **B、B、A**。这三次按键应该只多出两行记录。

```text
PAGE /project.bmp
PAGE /name.bmp
```

翻一下 [code.py](code.py)。开机时，`make_page()` 为两张图片各建一个显示组。`OnDiskBitmap` 在需要画图时从文件读取像素，页面切换只要把 `board.DISPLAY.root_group` 指向另一个组。两个文件都会在启动时打开，所以少了项目页，连姓名页也出不来。

按键通过移位寄存器接到主控。[官方按键表](https://learn.adafruit.com/pybadge-conference-badge-multi-language-unicode-fonts/pybadge-buttons)里 A 的编号是 1，B 是 0。`get_into(event)` 读到新事件时才返回真。松手也会产生事件，程序只理会按下的那一刻。第二次按 B 时，`key != active` 不成立，屏幕保持原样，也就少了一行日志。

想改一行代码试试？在练习副本里把 `active = A` 改成 `active = B`，再复制到板子上。先猜它开机会显示哪一页，接着按两次 A 验证。

| 卡在哪一步 | 先看这里 |
| --- | --- |
| 屏亮了，电脑上没有盘 | 换一根确认能传数据的线，检查是不是停在引导界面。 |
| 启动时报错 | 看最后一条 `OPEN` 指向哪个文件，检查文件名、扩展名和目录。尺寸不对就重新导出。 |
| 按了 B 没变化 | 先按 A，再按住 B 半秒。按键约每 100 毫秒扫描一次，太短的一次轻触可能漏掉。若日志已切页，先检查两张图有没有装成同一张。 |
| 在电脑上提示找不到 `board` | 电脑上运行的是 `check_badge.py`。把 `code.py` 放到板子上。 |

随书测试在电脑上模拟按键、图片和屏幕，运行实际的 `code.py`。还没有用实体 PyBadge 验证刷写、显示和按键时序。有关图片读取和事件队列的细节，可查 [displayio 文档](https://docs.circuitpython.org/en/latest/shared-bindings/displayio/index.html#displayio.OnDiskBitmap)和 [keypad 文档](https://docs.circuitpython.org/en/latest/shared-bindings/keypad/index.html#keypad.EventQueue.get_into)。

程序和示例会牌模板采用 MIT 许可。网页导出的 ZIP 附有 `LICENSE.txt`，分享时请一起保留。
