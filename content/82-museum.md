<!--meta
updated: 2026-12-31
change: 新增 54 件展品和 33 张实拍。挑两件并排看，也可以先遮住名字，看看自己认得几件。
kind: studio
anchor: museum
title: 比熊元件博物馆
subtitle: 手里的零件叫什么？先看照片，再转过来找找它的脚。
seo_title: 68 件常用电子元件实物图鉴、3D 模型与识别练习
description: 用实拍、可旋转模型和测量练习认识 68 件常用元件、模块与工具。搜索型号，比较两种器件的引脚、选型和排错方法，或看图认出手里的零件。
-->

两只旋钮放在桌上，一只转到头就停，另一只能一直转。点「并排比较」，看看它们的引脚，再想想哪只适合调台灯，哪只适合翻菜单。

<div id="atlas-index"></div>

## 先挑一件想做的东西

- **抽屉灯**　找到[电池盒](museum-holder.html)、[微动开关](museum-microswitch.html)、[电阻](museum-resistor.html)和[红灯](museum-led.html)。推上抽屉，压杆被按下。你要让灯熄灭，该接哪两脚？去[试装开关](projects.html#drawer-lamp)。
- **桌面温湿度计**　看看 [SHT31-D](museum-sht31.html) 和 [OLED](museum-oled.html) 上的 SDA 和 SCL。两块板能共用这两根线吗？在[第 24 章](ch24.html#ch24-5)里核对它们的地址。
- **测距指针**　先认出[测距板](museum-tof.html)和[位置舵机](museum-servo.html)。拿手中的零件跟下面的接线图对一次，找出供电、地和信号线，再去[第 15 章](ch15.html)让它们一起工作。

## 看着差不多，能直接换吗？

两块板上都写着 VL53L0X，芯片一样，排针顺序却可能不同。第 13 章用的是 [Pololu #2490](ch13.html#pin-tof)，要按这块板上的字接线。第 14 章用的[飞特 FS90](ch14.html#pin-servo)和 FS90R 只差一个字母，一只听指令转到某个角度，另一只会一直转。

照片和转台帮你认外形。接电前，把零件上的完整型号、正反面和手册里的脚位图对齐。遇到没把握的，先别通电。想再认几件，可以去[拆解室](teardowns.html)看看，遥控器和鼠标里各藏着什么样的小灯。
