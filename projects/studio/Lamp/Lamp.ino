// Classic ESP32, Arduino-ESP32 3.x. Button -> GND, red LED through 330 ohms.
#include "Input.h"
constexpr int KEY = 23, LIGHT = 18, POT = 34;
Button button;
bool breathing = true, ready = false;
uint8_t limitDuty = 0;
uint32_t sampled = 0, rendered = 0, logged = 0, origin = 0;

void setup() {
  Serial.begin(115200);
  pinMode(KEY, INPUT_PULLUP);
  analogReadResolution(12);
  ready = ledcAttach(LIGHT, 5000, 8);
  if (!ready) Serial.println("ERROR ledcAttach");
}

void loop() {
  if (!ready) return;
  const uint32_t now = millis();
  if (button.press(now, digitalRead(KEY) == LOW)) {
    breathing = !breathing;
    origin = now;
    Serial.println(breathing ? "PRESS breathe" : "PRESS steady");
  }
  if (due(now, sampled, 100)) {
    sampled = now;
    limitDuty = uint8_t(analogRead(POT) >> 4);
  }
  if (due(now, origin, 2000)) origin += ((now - origin) / 2000) * 2000;
  if (due(now, rendered, 10)) {
    rendered = now;
    uint8_t level = duty(now - origin, limitDuty, breathing);
    if (!ledcWrite(LIGHT, level)) {
      ready = false;
      Serial.println("ERROR ledcWrite");
      return;
    }
    if (due(now, logged, 250)) {
      logged = now;
      Serial.printf("t=%lu mode=%s max=%u duty=%u\n", (unsigned long)now,
                    breathing ? "breathe" : "steady", unsigned(limitDuty), unsigned(level));
    }
  }
}
