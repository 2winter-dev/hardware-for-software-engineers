// Classic ESP32-DevKitC V4 (WROOM-32). USB serial only. No external wiring.
#include <Arduino.h>

constexpr char BUILD_ID[] = "hb-v1";
constexpr uint32_t PERIOD_MS = 500;
uint32_t previousMs = 0;
uint32_t sequence = 0;

void setup() {
  Serial.begin(115200);
  previousMs = millis();
}

void loop() {
  const uint32_t now = millis();
  if (uint32_t(now - previousMs) >= PERIOD_MS) {
    previousMs = now;
    ++sequence;
    Serial.printf("HB %s %lu %lu\n", BUILD_ID,
                  (unsigned long)sequence, (unsigned long)now);
  }
  delay(1);
}
