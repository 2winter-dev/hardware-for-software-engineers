// Classroom LAN only. Keep your Wi-Fi details in a local copy outside source control.
#include <WiFi.h>
#include <WebServer.h>
#include <Wire.h>
#include <time.h>
#include "Reading.h"

#if __has_include("RoomSecrets.h")
#include "RoomSecrets.h"
#else
#error "Place RoomSecrets.h beside Weather.ino (see Network.example.txt)"
#endif

WebServer server(80);
constexpr uint8_t SENSOR = 0x44;
bool busOK = false, joined = false, valid = false;
uint32_t sampled = 0, seqNumber = 0, lastConnect = 0;
Reading last = {};

bool readRoom() {
  if (!busOK) return false;
  Wire.beginTransmission(SENSOR);
  Wire.write(0x24);
  Wire.write(0x00);
  if (Wire.endTransmission() != 0) return false;
  delay(20);  // Single-shot, high repeatability, no clock stretching.
  if (Wire.requestFrom(SENSOR, size_t(6)) != 6) return false;
  uint8_t bytes[6];
  for (auto &b : bytes) b = Wire.read();
  return decodeSHT(bytes, last);
}

void reply() {
  char stamp[40] = "time not set";
  time_t t = time(nullptr);
  if (t > 1704067200) {
    struct tm tmNow;
    localtime_r(&t, &tmNow);
    strftime(stamp, sizeof(stamp), "%Y-%m-%d %H:%M:%S", &tmNow);
  }
  char report[256];
  if (valid && uint32_t(millis() - sampled) < 12000) {
    snprintf(report, sizeof report, "%s\n#%lu   %.1f C   %.1f %%RH", stamp,
             (unsigned long)seqNumber, last.celsius, last.humidity);
  } else {
    snprintf(report, sizeof report, "%s\n#%lu   NO DATA", stamp, (unsigned long)seqNumber);
  }
  server.sendHeader("Cache-Control", "no-store");
  server.send(200, "text/plain; charset=utf-8", report);
}

void home() {
  server.sendHeader("Cache-Control", "no-store");
  server.send(200, "text/html; charset=utf-8", R"HTML(<!doctype html><html lang="zh">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>窗边的小气象站</title>
<style>body{margin:12vw 6vw;color:#233455;background:#fbf9f4}pre{font:5vw/2 monospace;white-space:pre-wrap}</style>
<h2>窗边的小气象站</h2><pre id="out">正在读板上的记录…</pre>
<p>时钟由板子报告。NO DATA 表示这一轮没有可用读数。</p>
<script>
const out = document.getElementById('out');
async function poll(){
  const ctl=new AbortController(), guard=setTimeout(()=>ctl.abort(),3000);
  try{
    const r=await fetch('/now',{cache:'no-store',signal:ctl.signal});
    if(!r.ok) throw Error();
    out.textContent=await r.text();
  }catch(e){out.textContent='连接中断，等待新的记录…'}
  finally{clearTimeout(guard);setTimeout(poll,1000)}
}
poll()
</script></html>)HTML");
}

void setup() {
  Serial.begin(115200);
  busOK = Wire.begin(21, 22, 100000);
  if (!busOK) Serial.println("ERROR Wire.begin");
  server.on("/", HTTP_GET, home);
  server.on("/now", HTTP_GET, reply);
  WiFi.persistent(false);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(false);
  WiFi.begin(ROOM_SSID, ROOM_PASSWORD);
  lastConnect = millis();
  Serial.println("JOIN");
}

void loop() {
  uint32_t now = millis();
  if (!seqNumber || uint32_t(now - sampled) >= 5000) {
    valid = readRoom();
    sampled = millis();
    ++seqNumber;
    if (valid) Serial.printf("SAMPLE #%lu %.1f C %.1f %%RH\n",
                            (unsigned long)seqNumber, last.celsius, last.humidity);
    else Serial.printf("SAMPLE #%lu NO DATA\n", (unsigned long)seqNumber);
  }
  if (WiFi.status() == WL_CONNECTED && WiFi.localIP() != IPAddress(0,0,0,0)) {
    if (!joined) {
      joined = true;
      Serial.print("OPEN http://");
      Serial.println(WiFi.localIP());
      server.begin();
      configTime(8 * 3600, 0, "pool.ntp.org");
    }
    server.handleClient();
  } else {
    if (joined) {
      joined = false;
      server.stop();
      lastConnect = now;
      Serial.println("OFFLINE");
    }
    if (uint32_t(now - lastConnect) >= 15000) {
      lastConnect = now;
      Serial.println("RETRY");
      WiFi.reconnect();
    }
  }
  delay(2);
}
