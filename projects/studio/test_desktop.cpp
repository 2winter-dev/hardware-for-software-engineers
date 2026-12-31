// Host tests exercise the same logic as the sketches, not the physical peripherals.
#include "Panel/Menu.h"
#include "Weather/Reading.h"
#include <cassert>
#include <cmath>
int main() {
  Button b;
  assert(!b.press(100, true));
  assert(!b.press(104, false));
  assert(!b.press(109, true));
  assert(!b.press(128, true));
  assert(b.press(129, true));
  assert(!b.press(180, true));
  assert(!b.press(181, false));
  assert(!b.press(201, false));
  assert(!b.press(210, true));
  assert(b.press(230, true));
  assert(due(0x14, 0xFFFFFFF0, 36));
  assert(!due(0x14, 0xFFFFFFF0, 37));
  assert(duty(500, 200, true) == 100);
  assert(duty(1500, 200, true) == 100);
  assert(duty(2000, 128, true) == 0);
  assert(duty(1000, 128, true) == 128);
  assert(duty(0, 255, false) == 255);
  Menu m;
  m.step(0, 2200, false, 0);
  assert(!m.dice);
  m.step(1, 2201, true, 6);
  assert(m.dice && m.value == 6);
  m.step(2, 1900, false, 0);
  assert(m.dice);
  m.step(3, 1899, true, 1);
  assert(!m.dice && m.remaining(3) == 10);
  m.step(10002, 3000, false, 0);
  assert(m.remaining(10002) == 1);
  m.step(10003, 3000, false, 0);
  assert(m.done && !m.running);
  m.step(10004, 3000, true, 1);
  assert(!m.done);
  m.step(10005, 100, true, 2);
  m.step(10006, 100, true, 2);
  assert(!m.done && !m.running);
  const uint8_t ref[] = {0xBE, 0xEF};
  assert(shtCRC(ref) == 0x92);  // Sensirion reference vector
  uint8_t frame[] = {0x66, 0x66, 0, 0x80, 0x00, 0};
  frame[2] = shtCRC(frame);
  frame[5] = shtCRC(frame + 3);
  Reading r{};
  assert(decodeSHT(frame, r));
  assert(std::abs(r.celsius - 25.0f) < 0.01f && std::abs(r.humidity - 50.0f) < 0.01f);
  for (unsigned i=0; i<6; ++i) {
    frame[i] ^= 1;
    assert(!decodeSHT(frame, r));
    frame[i] ^= 1;
  }
}
