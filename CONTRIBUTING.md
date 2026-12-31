# 参与修订

遇到一处讲不通的解释，记下你读到哪一步、原本以为会怎样、后来观察到了什么。能让下一位读者少猜一步，就是有用的贡献。

## 选择一种参与方式

先在[已有 Issue](https://github.com/2winter-dev/hardware-for-software-engineers/issues) 里搜索章节名、器件型号或报错。遇到相同问题，可以直接在原话题下补充证据。

| 入口 | 适合哪种情况 | 最有帮助的内容 |
| --- | --- | --- |
| [报告勘误](https://github.com/2winter-dev/hardware-for-software-engineers/issues/new?template=errata.yml&labels=errata) | 发现错字、断链、公式错误、接线图与正文冲突，或实验结果异常 | 页面、小节或图表编号、原文、观察到的问题 |
| [建议修正](https://github.com/2winter-dev/hardware-for-software-engineers/issues/new?template=correction.yml&labels=correction) | 已有具体改法，想先请读者或维护者核对 | 修改前后对照、原因、手册页码或实测记录 |
| [补充内容](https://github.com/2winter-dev/hardware-for-software-engineers/issues/new?template=addition.yml&labels=addition) | 缺少一个推导步骤、对照图、练习、实验或板型说明 | 哪一步卡住了、希望加在哪里、建议用什么例子说明 |
| [直接改书稿](content/) | 已经知道怎样修改，并希望提交补丁 | 在 GitHub 中打开对应 Markdown 文件，点编辑，按提示创建分支并发起 Pull Request |

**从[在线版](https://bichonworks.2winter.com/)对应章节进入更快。** 选择反馈类型后，GitHub 会打开带有章节信息的表单。检查内容后再提交。离线版读者请补充下载的版本号。

## 让一条报告可以复现

[第 16 章](https://bichonworks.2winter.com/ch16#ch16-4)有一份完整示例。报告第 15 章测距指针的问题时，可以这样写。

> 使用 v0.10.0 网页版。在第 15 章重置实验，保持测量状态为「正常」，按顺序点击 300、221、199、221、250。双门槛版在第一次 221 时应待机，第二次 221 时应保持靠近。我实际看到的状态是……。附浏览器版本和两次读数的截图。

- **网页问题**请提供访问地址、操作顺序、浏览器和屏幕尺寸。说明是在网站、解压文件还是本地服务里复现，涉及图例时也请注明主题和动效设置。
- **硬件问题**请列出板型与修订号、库和工具链版本、接线、输入、预期结果与实际读数。注明哪些来自手册、哪些是模拟或实测。涉及数值变化时附上资料版本和核对日期。
- **涉及接线或安全的问题**请在标题中标明风险，提供原文位置和依据。无需为了复现危险现象再次通电。
- **公开之前**请遮掉照片中的设备编号、串口日志里的密码、令牌和私人网络信息。

## 找到对应的源文件

本指南里的命令都从仓库根目录执行。只修改与此次问题相关的源文件。

| 想改什么 | 文件 |
| --- | --- |
| 前言、章节、图注、表格、内联 SVG 和 Arduino 草图 | [content/](content/) 下的编号 Markdown 文件，例如 [第 9 章](content/09-workbench.md) |
| 公式、引脚、练习答案、工位速查表 | [附录 A](content/90-appendix-a.md)、[B](content/91-appendix-b.md)、[C](content/92-appendix-c.md)、[D](content/93-appendix-d.md) |
| 目录、导航、章节编排、Markdown 解析和图表编号 | [build.py](build.py) |
| 排障练习、示意图、进度和错题复习 | [题目](content/81-practice.md)、[practice.py](template/practice.py)、[practice.js](template/practice.js)、[practice.css](template/practice.css) |
| 阅读器、全书搜索、收藏和笔记 | [template/book.html](template/book.html)、[book.css](template/book.css)、[book.js](template/book.js)、[笔记合并](template/backup.js) |
| 独立项目下载包及裸板引脚 | [template/kits.py](template/kits.py)，按文件名列出项目材料。请勿添加网络口令或本机构建产物。 |
| 桌面时钟与实拍认线 | [时钟课文](content/86-clock.md)、[Clock 草图](projects/studio/Clock/)、[模拟器](template/clock.js)及[裸板练习](template/board.js) |
| 实物照片、许可和章节图注 | [照片清单](assets/photos/credits.json)和 [template/photos.py](template/photos.py) |
| 电子模型、定位器回放和比熊提示 | [template/experiments.js](template/experiments.js)、[template/features.py](template/features.py) 和 [models/charge.js](models/charge.js) |
| 配套项目和测试 | [定位器](projects/pet-tracker/)、[Agent](projects/agent-lab/)、[电子会牌](projects/conference-badge/)、[Microduck](projects/microduck/) |
| 会牌编辑器、文件导出与分压按键 | [badge.js](template/badge.js)、[badge_export.js](template/badge_export.js)、[badge_adc.js](template/badge_adc.js)，样式在 badge.css 和 badge_adc.css |
| 实验参数、计算、二维图与读数对照 | [template/labs.js](template/labs.js) |
| 3D 电路实验室的接线、求解、操作和教程 | [接灯引导](models/lesson.mjs)、[kit.mjs](models/kit.mjs)、[dc.mjs](models/dc.mjs)、[workshop.js](models/workshop.js)、[教程](content/80-lab.md) |
| 充放电、温升和电机，装配检查与时间曲线 | [transient.mjs](models/transient.mjs)、[clearance.mjs](models/clearance.mjs)、[timeline.js](models/timeline.js) |
| 实验室的场景、元件、平面图和样式 | [bench3d.js](models/bench3d.js)、[bench-parts.js](models/bench-parts.js)、[panel2d.js](models/panel2d.js)、[workshop.css](template/workshop.css) |
| 三维面包板、测距指针和相机控制 | [models/](models/) |
| 分部插画、图标、封面电路 | [template/parts.py](template/parts.py)、[icons.svg](template/icons.svg)、[plate.svg](template/plate.svg) |
| 字体、封面、分享图与已打包的三维资源 | [assets/](assets/) |
| 网页元数据、线上链接、站点地图、分享卡片 | [template/site.py](template/site.py)、[template/share.html](template/share.html) |
| 离线包、草图提取及两版页面的构建检查 | [release.py](release.py) |

`dist/` 和 `site/` 都由构建器生成，下次运行时可能被覆盖。不要在这两个目录里修改书稿或提交生成的页面。

## 本地预览和检查

1. Fork 仓库，克隆自己的副本，进入仓库根目录。用 `git switch -c fix/ch9-led-resistor` 创建一个分支。
2. 修改源文件。预览文字、接线图或阅读器时，只需要 Python 3.9 或更新版本。

   ```bash
   python3 build.py
   python3 -m http.server 8000 --bind 127.0.0.1 -d dist
   ```

3. 在浏览器打开[本地首页](http://127.0.0.1:8000/) 或[第 9 章实验](http://127.0.0.1:8000/ch9.html#lab)。改动图示时检查窄屏、夜间主题、放大和关闭动效后的效果。按 `Ctrl + C` 结束预览。
4. 运行 `python3 release.py`，检查链接、锚点、练习与答案、实验入口和网页元数据。脚本同时重建 `dist/`、`site/`，在仓库的上一级目录下创建 `output/` 并写入离线 ZIP。
5. 检查改动范围并提交。标题可用 `fix(ch9): 修正 LED 回路标注`。向上游 `main` 发起 Pull Request，说明改动位置、原先的问题、依据、验证步骤及未验证的部分。有关联 Issue 时写上编号，改动交互或排版时附前后截图。

Pull Request 由 [GitHub Actions](https://github.com/2winter-dev/hardware-for-software-engineers/actions/workflows/check.yml) 检查阅读器脚本、两版书稿、站内链接和反馈入口。请勿在提交中加入访问令牌或本地配置。

合并到 `main` 后，Cloudflare Workers Builds 从仓库根目录运行 `python3 release.py`，检查通过后运行 `npx wrangler deploy`，将 `site/` 发布到[阅读站](https://bichonworks.2winter.com/)。仓库不跟踪生成的页面。HTTP 跳转服务位于 `http-redirect/`，与书稿分开维护。离线版按版本发布到 [Releases](https://github.com/2winter-dev/hardware-for-software-engineers/releases)。

### 修改电子会牌

在 [第 19 章](http://127.0.0.1:8000/ch19.html#badge-lab)修改两页中文，按 B、B、A，看第二次 B 是否保持画面。下载 ZIP，解压后用 `python3 projects/conference-badge/check_badge.py "解压目录"` 核对两张图片。重做默认样图时先点「恢复示例」，只把导出的两张 BMP 放回项目目录。编辑器打包的程序直接取自项目里的 `code.py`。

用 `node tests/badge_export.cjs` 检查导出文件和像素方向，用 `python3 -B -m unittest discover -s projects/conference-badge` 检查按键、换页和文件格式。另在分压图上点 446 和 447 mV，候选键应从「下」变成「确定」。

### 修改 Microduck

[第 20 章](http://127.0.0.1:8000/ch20.html#duck-lab)用 [joints.json](projects/microduck/joints.json) 对齐网页和离线表。修改前请确认机型、板卡版次、上游链接和查证日期。关节外形在 [duck.js](models/duck.js)，总线和供电路径在 [duck-map.mjs](models/duck-map.mjs)，交互和本地记录分别在 [duck-lab.js](models/duck-lab.js) 和 [duck-notes.js](models/duck-notes.js)。请勿提交带个人记录的表格。

运行 `node tests/duck.mjs` 和 `python3 -B -m unittest discover -s projects/microduck`。按下节重建脚本后，在模型里断开 34 到 32 的信号线，应只有 32、33 应答。改断正电源线，主控应无法扫描。检查无 WebGL 模式下的表格、空白 CSV、工位记录保存和 TXT 下载。实机反馈请注明你实际验证过的步骤。

### 修改三维模型

普通书稿修改可以跳过这一步。修改 [models/](models/) 下的源码后，用 Node.js 和 npm 按锁定版本重新打包，再执行完整构建。

```bash
cd models
npm ci
npm run build
cd ..
python3 release.py
```

请一并提交模型源码和对应的构建产物。随章实验用 `assets/models.min.js`，独立实验室用 `assets/workshop.min.js`，Microduck 用 `assets/duck.min.js`。三个文件开头都要保留 Three.js 的许可。第 1 章要分别看断开和闭合状态，检查四档放大和电流方向。再打开第 9、15 章，检查拖动、键盘操作、俯视、复位和切换平面图，并核对模型动作与实验读数是否一致。

修改[章首查词与随手题](template/learning.py)时，点一下术语，确认能回到对应小节。新题请给三个选项都写理由，特别是读者选错后，可以回到哪一个读数上检查。

修改实验模型后，运行 `node tests/dc.mjs`、`node tests/kit.mjs`、`node tests/lesson.mjs`、`node tests/transient.mjs` 和 `node tests/clearance.mjs`。在电容实验里单步充电一秒，再放电一秒。检查电机和电容中心相距两列、三列和四列的情况，依次应为外壳重叠、扇叶受阻和正常转动。新增器件请写明参数来源、近似方法和适用范围，补一组能手算的电路和一组容易接错的电路。打开[本地实验室](http://127.0.0.1:8000/lab.html)，验证换孔、测阻、切换视图和导出再导入。跳线短路示例在 100 mA 限流下应显示约 15 mV。报告异常时可以附上导出的接线 JSON、操作步骤和预期读数。

### 检查线上版路径

`python3 release.py` 生成 `site/` 后，可以用 Wrangler 4 运行 `wrangler dev --local`，按终端给出的地址打开预览。对照一下 `/ch9#lab` 和离线版的 `ch9.html#lab` 是否指向同一实验。

`wrangler.jsonc` 中的自定义域名用于生成网页规范网址、分享卡片、结构化数据和站点地图。书名、作者或章节数变化后，按 [分享卡片模板](template/share.html) 顶部说明更新 `assets/share.png`。发布后的复检脚本 [verify_live.py](verify_live.py) 需要 curl 7.71 或更新版本，用于将本地 `site/` 与公开站点逐页比较。

### 检查排障题和笔记迁移

用 [第 1 题](http://127.0.0.1:8000/practice.html#case-1)作样例。题号要和章节号相同。标题下依次写题干、三条记录、三个选项和回读链接，四部分用空行隔开。用 `[x]` 标出唯一正确项，每个选项都要讲清理由。修改电路时请核对示意图和模拟读数。答错一次再选对，刷新后进入「复习错题」，这一回一次答对后题目应从待复习列表消失。

改过笔记格式，请运行 `node tests/notes.cjs`。在独立浏览器窗口里导入一份测试备份两次，第二次不应增加副本。不要提交个人笔记。

## 写一章书稿

先看[第 13 章原稿](content/13-sensors.md)。每个文件以一段元数据注释开头。下面是该格式的示例。

```markdown
<!--meta
part: IV
part_cn: 四
part_title: 从零件到系统
part_intro: 从传感器的读数出发，搭出一根能随距离转动的指针。
num: 13
title: 传感器：让硬件「看见」
seo_title: ESP32 与 VL53L0X 测距传感器实战
description: 用 ESP32 读取传感器距离，对照直尺和串口数据排查偏差、抖动和超时。
subtitle: 用一把尺子检验 VL53L0X 的毫米读数
lead: 串口打印了 203 mm。怎样知道它量到的是手里的白卡？
goals: 读取距离 | 识别异常值 | 用尺子复核读数
-->
```

- 同一部分的第一章写全 `part_cn`、`part_title` 和 `part_intro`，其余章节保留相同的 `part`。构建器会生成分部扉页。每章用唯一的 `num` 生成 `chN.html`。
- `title` 是正文标题。`seo_title` 和 `description` 概括这页解决的具体问题，避免和其他章节重复。多个学习目标用 `|` 分隔。
- 前言使用 `kind: preface`。附录使用 `kind: appendix`、`letter: A` 和 `anchor: appendix-a` 等字段。
- 在章末以 `**练习 N-1**` 开始练习，并在附录 C 里以相同的题号写一段答案。构建器会把解题过程放回原章，并生成双向链接。
- 用相对文件名编写内部链接，例如 `[面包板实验](ch9.html#lab)`。线上路径由构建器转换。
- 每个可单独下载的 Arduino 草图用完整的 `setup()` 与 `loop()`，并在 cpp 围栏上写 `title="distance_pointer.ino"`。扩展名前的名称只用英文字母、数字和下划线。
- 改过的章节请在开头更新 `updated` 和 `change`。日期写成 YYYY-MM-DD，说明改动带给读者的帮助。首页更新日志从 [CHANGELOG.md](CHANGELOG.md) 生成。
- 实际使用图的标题、提示和编号位置写在 [template/scenes.py](template/scenes.py)，坐标按原图宽高的百分比填。请核实电路关系，特别说明照片中与示例不同的供电和型号。
- 照片请附文件名、作者、原图页和许可链接。核对具体型号，和本章实验用料不一致时请写清楚。
- 新增普通互动实验时同步更新 `build.py` 里的 `LABS` 和 `template/labs.js`。把模型的适用条件和简化假设写给读者。

### 书稿支持的格式

| 内容 | 写法 |
| --- | --- |
| 小节 | `##`、`###`，自动生成锚点 |
| 正文 | 段落、粗体、斜体、行内代码、链接、列表、引用、围栏代码块 |
| 表格 | Markdown 表格，在上一行写 `Table: 表题` |
| 提示块 | `:::note` 说明、`:::tip` 提示、`:::warn` 警告、`:::sw` 软件工程师视角、`:::pit` 踩坑、`:::lab` 动手实验。最后单独一行写 `:::` |
| 图与图注 | 使用 `<figure class="fig">` 包裹内联 SVG 和 `<figcaption>` |
| 对照图 | 为 `figure.fig.fig-pair-fig` 填写稳定的 `id="scene-名称"`。在 `div.pair` 里依次放抽象图、形象图和 `<!--scene:series,strip-->` 这样的实拍标记，具体例子见第 2 章 |

图注和表题的编号按章自动生成。增删图表后，请核对正文中引用的编号。修改 SVG 时注意保留 `viewBox`、动画类和标签样式，例如 `.lb`、`.mut`、`.acc`、`.wrn`、`.mono`、`.big`、`.sml` 和 `.tiny`。

## 署名和授权

请仅提交有权分享的文字、图示、代码和照片，并注明引用来源。贡献按相应文件的[分项许可](LICENSE.md)发布。正文以中文为主，技术名词保留英文，中英文之间留空格。修订记录保存在[版本与勘误记录](CHANGELOG.md)。
