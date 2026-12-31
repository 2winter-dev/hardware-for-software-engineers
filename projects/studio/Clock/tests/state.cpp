#include <cassert>
#include <cstring>
#include "../ClockState.h"

int main() {
  using namespace desk;
  Evidence clock;
  assert(clock.at(0) == Phase::Waiting);
  clock.network(true);
  assert(clock.at(30000) == Phase::Waiting);
  clock.adjusted(31000);
  assert(clock.at(31000) == Phase::Synced);
  clock.network(false);
  assert(clock.at(33000) == Phase::Holding);
  clock.network(true);
  assert(clock.at(34000) == Phase::Holding);
  clock.adjusted(35000);
  assert(clock.at(35000 + maxSyncAgeMs - 1) == Phase::Synced);
  assert(clock.at(35000 + maxSyncAgeMs) == Phase::Holding);
  assert(clock.at(35000 + (1LL << 32)) == Phase::Holding);
  assert(Evidence().at(100) == Phase::Waiting);

  Sample sample;
  char line[22];
  sample.format(0, line);
  assert(!strcmp(line, "NO DATA"));
  assert(sample.due(0));
  Reading value = {23.6f, 48.2f};
  sample.record(100, &value);
  assert(sample.sequence == 1);
  assert(!sample.due(5099) && sample.due(5100));
  sample.format(12099, line);
  assert(!strcmp(line, "23.6 C  48.2 %RH"));
  sample.format(12100, line);
  assert(!strcmp(line, "NO DATA"));
  sample.record(15000, &value);
  sample.record(20000, nullptr);
  sample.format(20000, line);
  assert(sample.sequence == 3 && !strcmp(line, "NO DATA"));

  uint8_t packet[] = {0x66, 0x66, 0, 0x80, 0x00, 0};
  packet[2] = shtCRC(packet);
  packet[5] = shtCRC(packet + 3);
  assert(decodeSHT(packet, value));
  assert(value.celsius == 25.0f && value.humidity > 50 && value.humidity < 50.01f);
  for (int byte = 0; byte < 6; ++byte) {
    packet[byte] ^= 1;
    assert(!decodeSHT(packet, value));
    packet[byte] ^= 1;
  }
  puts("WAIT -> SYNC -> HOLD -> HOLD -> SYNC -> HOLD");
  puts("PASS: clock age, reconnect, power cycle, missing SHT31, expiry and CRC");
}
