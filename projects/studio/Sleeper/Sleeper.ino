// Classic ESP32. Use the chapter 22 red LED alone with its resistor.
#include <esp_sleep.h>
constexpr int LIGHT = 18;
constexpr uint64_t SLEEP_US = 58ULL * 1000000ULL;
RTC_DATA_ATTR uint32_t wakes = 0;

void setup() {
  pinMode(LIGHT, OUTPUT);
  digitalWrite(LIGHT, LOW);
  Serial.begin(115200);
  bool timer = esp_sleep_get_wakeup_cause() == ESP_SLEEP_WAKEUP_TIMER;
  if (!timer) wakes = 0;
  else ++wakes;
  Serial.printf("wake=%s count=%lu\n", timer ? "timer" : "other", (unsigned long)wakes);
  if (esp_sleep_enable_timer_wakeup(SLEEP_US) != ESP_OK) {
    Serial.println("ERROR timer; staying awake");
    return;
  }
  digitalWrite(LIGHT, HIGH);
  delay(2000);  // Deliberate visible marker; boot + serial time are extra.
  digitalWrite(LIGHT, LOW);
  Serial.println("sleep_s=58");
  Serial.flush();
  esp_deep_sleep_start();
}
void loop() { delay(1000); }
