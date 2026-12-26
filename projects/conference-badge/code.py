# SPDX-FileCopyrightText: 2026 Winter and contributors
# SPDX-License-Identifier: MIT
"""Adafruit PyBadge #4200, CircuitPython 11.0.1 / 10.2.1. Copy both BMPs first."""
import time

import board
import displayio
import keypad


# A、B 是移位寄存器读出的按键编号，不能拿来当 GPIO 编号。
A = 1
B = 0
files = {A: "/name.bmp", B: "/project.bmp"}


def make_page(path):
    # 先把两张图都打开，读不到文件时，串口会告诉你卡在哪一张。
    print("OPEN", path)
    image = displayio.OnDiskBitmap(path)
    if (image.width, image.height) != (160, 128):
        raise ValueError("Expected 160 x 128 pixels in " + path)
    page = displayio.Group()
    page.append(displayio.TileGrid(image, pixel_shader=image.pixel_shader))
    return page


pages = {A: make_page(files[A]), B: make_page(files[B])}
buttons = keypad.ShiftRegisterKeys(
    clock=board.BUTTON_CLOCK,
    data=board.BUTTON_OUT,
    latch=board.BUTTON_LATCH,
    key_count=8,
    value_when_pressed=True,
    interval=0.1,
)

active = A
board.DISPLAY.root_group = pages[active]
print("PAGE", files[active])

event = keypad.Event()
while True:
    # 队列为空时，event 里可能还留着上次的值。只有读到新事件才处理。
    if not buttons.events.get_into(event):
        time.sleep(0.01)
        continue
    key = event.key_number
    if event.pressed and key in pages and key != active:
        active = key
        board.DISPLAY.root_group = pages[active]
        print("PAGE", files[active])
