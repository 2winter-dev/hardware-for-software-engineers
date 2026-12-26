// ESP32-DevKitC V4, Arduino-ESP32 3.x. Send G after boot. Mock data only.
#include <Arduino.h>
struct Point {
  int t, x, y, acc;
  bool fix;
};
const Point route[] = {
  { 0,   0, 0, 5, true},
  { 5,  80, 0, 5, true},
  {10, 104, 0, 8, true},
  {15, 112, 0, 5, true},
  {20, 120, 0, 5, true},
  {25,  96, 0, 5, true},
  {60,  96, 0, 5, false},
  {65,  80, 0, 5, true}
};
const size_t pointCount = sizeof(route) / sizeof(route[0]);
size_t nextPoint = pointCount;
unsigned long startedAt = 0;

void setup() {
  Serial.begin(115200);
}

void loop() {
  if (Serial.available() && Serial.read() == 'G' && nextPoint == pointCount) {
    startedAt = millis();
    nextPoint = 0;
  }
  if (nextPoint < pointCount && millis() - startedAt >= route[nextPoint].t * 1000UL) {
    const Point& p = route[nextPoint++];
    Serial.printf("{\"seq\":%u,\"t\":%d,\"x\":%d,\"y\":%d,\"acc\":%d,\"fix\":%s}\n",
                  unsigned(nextPoint), p.t, p.x, p.y, p.acc, p.fix ? "true" : "false");
  }
  delay(5);
}
