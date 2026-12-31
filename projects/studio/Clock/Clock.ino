// Classic ESP32 DevKitC V4, SSD1306 128x32 I2C, optional SHT31-D.
// No web server. Use your own temporary test network.
#include <WiFi.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <atomic>
#include <time.h>
#include <esp_sntp.h>
#include <esp_timer.h>
#include "ClockState.h"
#if __has_include("RoomSecrets.h")
#include "RoomSecrets.h"
#else
#error "Copy Network.example.txt to RoomSecrets.h beside Clock.ino"
#endif

constexpr int RESET_PIN = 19; // -1 only when the module handles reset
constexpr uint8_t OLED_ADDR = 0x3C, SHT_ADDR = 0x44;
constexpr bool READ_SHT31 = true;
Adafruit_SSD1306 screen(128, 32, &Wire, RESET_PIN, 100000, 100000);
desk::Evidence clockInfo;
desk::Sample measurement;
std::atomic<bool> timeNotice{false};
bool readyToRun = false;
int64_t lastJoin = 0, lastFrame = -1000;

// The SNTP callback runs outside loop(). Only publish the event here.
void timeAdjusted(struct timeval *) {
  timeNotice.store(true);
}

int64_t uptimeMs() {
  return esp_timer_get_time() / 1000;
}

void checkNetwork() {
  const bool up = WiFi.status() == WL_CONNECTED && WiFi.localIP() != IPAddress(0,0,0,0);
  if (up != clockInfo.online) {
    clockInfo.network(up);
    timeNotice.store(false);
    if (up) {
      Serial.println("WIFI UP");
      configTime(8 * 3600, 0, "pool.ntp.org");
    } else {
      lastJoin = uptimeMs();
      Serial.println("WIFI DOWN");
    }
  }
  if (up && timeNotice.exchange(false)) {
    clockInfo.adjusted(uptimeMs());
    Serial.println("SNTP OK");
  }
  if (!up && uptimeMs() - lastJoin >= 15000) {
    lastJoin = uptimeMs();
    Serial.println("RETRY");
    WiFi.reconnect();
  }
}

bool readRoom(Reading &fresh) {
  if (!READ_SHT31) return false;
  Wire.beginTransmission(SHT_ADDR);
  Wire.write(0x24);
  Wire.write(0x00);
  if (Wire.endTransmission() != 0) {
    Serial.println("SENSOR I2C");
    return false;
  }
  delay(20);
  if (Wire.requestFrom(SHT_ADDR, size_t(6)) != 6) {
    Serial.println("SENSOR SHORT");
    return false;
  }
  uint8_t bytes[6];
  for (auto &b : bytes) b = Wire.read();
  if (decodeSHT(bytes, fresh)) return true;
  Serial.println("SENSOR CRC");
  return false;
}

void sampleRoom() {
  Reading fresh = {};
  const bool ok = readRoom(fresh);
  measurement.record(uptimeMs(), ok ? &fresh : nullptr);
  char line[22];
  measurement.format(uptimeMs(), line);
  Serial.printf("SAMPLE #%lu %s\n", (unsigned long)measurement.sequence, line);
}

void paintClock() {
  const int64_t ms = uptimeMs();
  const desk::Phase state = clockInfo.at(ms);
  static int previous = -1;
  if (previous != int(state)) {
    previous = int(state);
    Serial.printf("CLOCK %s\n", desk::label(state));
  }
  char date[16] = "----------", hour[12] = "--:--:--", room[22];
  if (state != desk::Phase::Waiting) {
    const time_t t = time(nullptr);
    struct tm calendar;
    if (localtime_r(&t, &calendar)) {
      strftime(date, sizeof date, "%Y-%m-%d", &calendar);
      strftime(hour, sizeof hour, "%H:%M:%S", &calendar);
    }
  }
  measurement.format(ms, room);
  screen.clearDisplay();
  screen.setTextSize(1);
  screen.setCursor(0, 0);
  screen.print(date);
  screen.print(clockInfo.online ? "  WIFI UP" : "  WIFI DOWN");
  screen.setTextSize(2);
  screen.setCursor(0, 8);
  screen.print(hour);
  screen.setTextSize(1);
  screen.setCursor(101, 12);
  screen.print(desk::label(state));
  screen.setCursor(0, 24);
  screen.print(room);
  screen.display();
}

void setup() {
  Serial.begin(115200);
  if (!Wire.begin(21, 22, 100000) ||
      !screen.begin(SSD1306_SWITCHCAPVCC, OLED_ADDR, true, false)) {
    Serial.println("ERROR bus or buffer");
    return;
  }
  Wire.beginTransmission(OLED_ADDR);
  if (Wire.endTransmission() != 0) {
    Serial.println("ERROR address 0x3C");
    return;
  }
  screen.setTextColor(SSD1306_WHITE);
  screen.setTextWrap(false);
  paintClock();
  sntp_set_time_sync_notification_cb(timeAdjusted);
  WiFi.persistent(false);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(false);
  WiFi.begin(ROOM_SSID, ROOM_PASSWORD);
  lastJoin = uptimeMs();
  Serial.println("JOIN");
  readyToRun = true;
}

void loop() {
  if (!readyToRun) { delay(100); return; }
  checkNetwork();
  if (measurement.due(uptimeMs())) sampleRoom();
  if (uptimeMs() - lastFrame >= 250) {
    lastFrame = uptimeMs();
    paintClock();
  }
  delay(2);
}
