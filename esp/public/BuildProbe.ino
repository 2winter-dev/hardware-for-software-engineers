// Bichon Works, chapter 18. Classic ESP32 DevKitC V4, Arduino-ESP32 3.3.5.
// USB serial only. No extra wiring. Reports the running app, not the next boot slot.
#include <Arduino.h>
#include <esp_app_desc.h>
#include <esp_ota_ops.h>

void setup() {
  Serial.begin(115200);
}

void loop() {
  const esp_app_desc_t *app = esp_app_get_description();
  const esp_partition_t *running = esp_ota_get_running_partition();
  if (app && running) {
    Serial.print("RUN elf=");
    for (uint8_t value : app->app_elf_sha256) {
      Serial.printf("%02x", static_cast<unsigned>(value));
    }
    Serial.printf(" slot=0x%08lx\n", static_cast<unsigned long>(running->address));
  } else {
    Serial.println("RUN unavailable");
  }
  delay(2000);
}
