# 给软件工程师看的硬件入门小册子

**Hardware for Software Engineers** · 比熊工坊 Bichon Works · 开源版 v0.3.1

[在线阅读](https://bichonworks.2winter.com/) · [章节目录](https://bichonworks.2winter.com/#toc) · [互动实验](https://bichonworks.2winter.com/#labs) · [下载离线版](https://github.com/2winter-dev/hardware-for-software-engineers/releases/latest) · [参与修订](CONTRIBUTING.md)

串口每秒都打印一次 `HIGH`，桌上的红灯却没亮。该继续翻日志，还是拿起万用表？如果只能量两个点，你会选哪里？

这本中文互动小书从一盏没亮的 LED 讲起，写给会编程、还没接过电路的读者。**16 章、9 个互动实验、4 个速查附录**，从读懂电路图到用 ESP32 搭一根会响应白卡距离的桌面指针。所有网页实验都可以直接在浏览器里做，手边没有开发板也能开始。

<a href="https://bichonworks.2winter.com/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/home-night.png">
    <img src="docs/screenshots/home.png" alt="比熊工坊的书籍首页，含比熊犬木刻插图、阅读入口和章节目录">
  </picture>
</a>

## 先试一个实验

打开[第 1 章的 LED 回路](https://bichonworks.2winter.com/ch1#lab)，保持默认的 3.3 V 和 220 Ω，点「保存当前值作对照」。把开关切到「断开」。电源电压变了吗？再看电流，能解释灯为什么灭了吗？

9 个实验都能保留一组读数，让你一次只改一个条件，对照前后的结果。

### [第 9 章 · 看见面包板里的金属夹](https://bichonworks.2winter.com/ch9#lab)

比较 `a4 ↔ e4` 和 `a4 ↔ a5`。哪两个孔离得更近？哪两个孔实际相通？切到「内部金属夹」，转动模型，沿着每一片金属找到答案。

[![面包板实验的三维视图，可查看插孔、内部连接和 LED 回路](docs/screenshots/breadboard.png)](https://bichonworks.2winter.com/ch9#lab)

### [第 15 章 · 给测距指针加一点记忆](https://bichonworks.2winter.com/ch15#lab)

依次点击 **300 → 221 → 199 → 221 → 250**，单位是毫米。两次读数都是 221，为什么双门槛版本第一次待机、第二次却指向「靠近」？对照下方两行状态记录，你会看到滞回怎样改变一段程序的行为。

[![测距指针实验，可移动白卡并比较单门槛和双门槛的响应](docs/screenshots/pointer.png)](https://bichonworks.2winter.com/ch15#lab)

两个 Three.js 模型都可以拖动旋转、切换俯视和复位。聚焦画布后还能用方向键旋转、加减键缩放、`Home` 复位。浏览器不支持 WebGL 2 时会显示平面图。

## 按手边的器材选一条路线

| 你想做什么 | 可以从这里开始 |
| --- | --- |
| 先在浏览器里学电路 | [前言](https://bichonworks.2winter.com/preface) → [欧姆定律](https://bichonworks.2winter.com/ch1#lab) → [RC 充电](https://bichonworks.2winter.com/ch2#lab) → [电池带载压降](https://bichonworks.2winter.com/ch3#lab) |
| 理解芯片眼里的 0 和 1 | [输入门限](https://bichonworks.2winter.com/ch5#lab) → [UART 逐位解码](https://bichonworks.2winter.com/ch7#lab) → [ADC 量化](https://bichonworks.2winter.com/ch8#lab) |
| 用 ESP32 点亮第一颗灯 | [上电检查](https://bichonworks.2winter.com/ch10) → [搭面包板回路](https://bichonworks.2winter.com/ch9#ch9-4) → [上传第一段程序](https://bichonworks.2winter.com/ch11) |
| 做一根桌面测距指针 | [调试陌生硬件](https://bichonworks.2winter.com/ch12) → [测距传感器](https://bichonworks.2winter.com/ch13) → [舵机脉宽](https://bichonworks.2winter.com/ch14#lab) → [指针联动](https://bichonworks.2winter.com/ch15#lab) |
| 读懂一个开源机器人项目 | [拆解 Microduck 的系统设计](https://bichonworks.2winter.com/ch15#ch15-5) → [写出别人能复现的项目说明](https://bichonworks.2winter.com/ch16) |
| 在工位上查资料 | [公式](https://bichonworks.2winter.com/appendix-a) · [引脚与协议](https://bichonworks.2winter.com/appendix-b) · [练习答案](https://bichonworks.2winter.com/appendix-c) · [上电前的十问](https://bichonworks.2winter.com/appendix-d#appendix-d-9) · [可打印记录单](https://bichonworks.2winter.com/appendix-d#appendix-d-11) |

> [!IMPORTANT]
> 网页实验使用简化模型。实物操作仅限书中的低压直流实验，先读[实验边界](https://bichonworks.2winter.com/preface)和[第一次上电](https://bichonworks.2winter.com/ch10)。核对板型、引脚、供电和限流，改线前断开全部电源和 USB，确认没有残余电压。市电和大电流电池组只做原理分析。

实物主线使用 ESP32-DevKitC V4（ESP32-WROOM-32 系列）、Arduino-ESP32 3.x、Pololu #2490 测距模块和 FS90 位置舵机。第 13、15 章使用 Pololu VL53L0X 1.3.1。书中 8 份 Arduino 草图已做 C++ 模拟接口测试，**尚未使用 ESP32 工具链交叉编译或在实机上验证**。

## 离线阅读与笔记

从 [GitHub Releases](https://github.com/2winter-dev/hardware-for-software-engineers/releases/latest) 下载离线阅读包（ZIP），完整解压后打开 `index.html`。阅读、搜索、图解和实验都可离线使用。随书草图放在 `examples/` 目录，也能从对应章节的代码块下载。外部文档、GitHub 和开发工具下载需要联网。

- 按 `/`、`Ctrl + K` 或 `⌘ + K` 搜索正文、术语和代码。用方向键选结果，回车跳转。
- 点 `Aa` 调整字号、底色和动效。8 组对照图可以切换抽象图和形象图，点击插图可放大。
- 选中文字划线，再点划线写笔记。阅读进度、收藏和标注保存在当前浏览器，移动文件或清除浏览器数据前可从笔记面板导出 JSON。

部分浏览器会把直接打开的本地文件分开存储。要跨页共享笔记，可在解压后的 `index.html` 所在目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，然后访问 [本地首页](http://127.0.0.1:8000/)。

## 从源码运行

日常构建只需要 Python 3.9 及以上版本的标准库。仓库已包含打包好的三维实验脚本，改书稿无需安装 Node.js。

```bash
git clone https://github.com/2winter-dev/hardware-for-software-engineers.git
cd hardware-for-software-engineers
python3 build.py
python3 -m http.server 8000 --bind 127.0.0.1 -d dist
```

打开 [http://127.0.0.1:8000/](http://127.0.0.1:8000/) 预览。运行 `python3 release.py` 可重建并检查离线版 `dist/` 和线上版 `site/`，同时在 `../output/` 生成离线 ZIP。源码结构、三维模型构建与提交检查见[贡献指南](CONTRIBUTING.md)。

## 把你发现的问题带回来

从书中对应章节打开 GitHub 表单，页面会带上章节信息。也可以直接选择 [报告勘误](https://github.com/2winter-dev/hardware-for-software-engineers/issues/new?template=errata.yml&labels=errata)、[建议修正](https://github.com/2winter-dev/hardware-for-software-engineers/issues/new?template=correction.yml&labels=correction) 或 [补充内容](https://github.com/2winter-dev/hardware-for-software-engineers/issues/new?template=addition.yml&labels=addition)。

一句让你读了三次才懂的话、一张插错孔的图、一段和书中预期不同的串口日志，都值得记录。愿意直接动手改，可以[从这里开始](CONTRIBUTING.md)。已修订的内容见[版本与勘误记录](CHANGELOG.md)。

## 作者与许可

**Winter、BBCat（WorkBuddy）与 Codex（OpenAI）共同创作。** Winter 把握方向、监督全书，BBCat 编写初稿，Codex 参与修订、图解和互动实验设计。

正文与原创插图采用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)，阅读器与构建工具采用 [MIT](LICENSE)，Arduino 示例另附 [MIT 声明](assets/examples-MIT.txt)。字体、Three.js 和其他素材的授权见[分项许可说明](LICENSE.md)。

比熊工坊第 001 号作品。封面与编排致敬 O'Reilly 动物书系列，本书与 O'Reilly Media 无关联，亦未获其授权或背书。
