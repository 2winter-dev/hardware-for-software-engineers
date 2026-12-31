// 128x32 I2C SSD1306, with a dedicated reset line on GPIO19.
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include "Menu.h"

constexpr int KEY = 23, LIGHT = 18, POT = 34, RESET_PIN = 19;
Adafruit_SSD1306 screen(128, 32, &Wire, RESET_PIN);
Button key;
Menu menu;
bool displayOK = false;
uint32_t lastFrame = 0;

void setup() {
  Serial.begin(115200);
  pinMode(KEY, INPUT_PULLUP);
  pinMode(LIGHT, OUTPUT);
  digitalWrite(LIGHT, LOW);
  analogReadResolution(12);
  if (!Wire.begin(21, 22, 100000) ||
      !screen.begin(SSD1306_SWITCHCAPVCC, 0x3C, true, false)) {
    Serial.println("ERROR bus or buffer");
    return;
  }
  Wire.beginTransmission(0x3C);
  if (Wire.endTransmission() != 0) {
    Serial.println("ERROR address 0x3C");
    return;
  }
  screen.clearDisplay();
  screen.setTextColor(SSD1306_WHITE);
  screen.setTextSize(2);
  displayOK = true;
}

void loop() {
  if (!displayOK) return;
  const uint32_t now = millis();
  const bool press = key.press(now, digitalRead(KEY) == LOW);
  menu.step(now, analogRead(POT), press, press ? uint8_t(random(1,7)) : 0);
  digitalWrite(LIGHT, menu.done ? HIGH : LOW);
  if (!press && !due(now, lastFrame, 100)) return;
  lastFrame = now;
  screen.clearDisplay();
  screen.setCursor(0, 0);
  if (menu.done) screen.print("Done!\nOK: reset");
  else if (menu.running) {
    screen.print("Left: ");
    screen.println(menu.remaining(now));
    screen.print("OK: stop");
  } else if (menu.dice) {
    screen.print("Dice: ");
    if (menu.value) screen.println(menu.value);
    else screen.println("-");
    screen.print("OK: roll");
  } else screen.print("Timer 10s\nOK: start");
  screen.display();
  if (press) Serial.printf("PRESS running=%d done=%d dice=%d value=%u\n",
                           menu.running, menu.done, menu.dice, unsigned(menu.value));
}
