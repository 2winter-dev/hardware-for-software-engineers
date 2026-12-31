#pragma once
#include "Input.h"
class Menu {
 public:
  bool dice = false;
  bool running = false;
  bool done = false;
  uint8_t value = 0;
  uint32_t start = 0;
  uint32_t remaining(uint32_t now) const {
    const uint32_t elapsed = uint32_t(now - start);
    return running && elapsed < 10000 ? (10000 - elapsed + 999) / 1000 : 0;
  }
  void step(uint32_t now, int adc, bool press, uint8_t roll) {
    if (running) {
      if (press || due(now, start, 10000)) {
        done = !press;
        running = false;
      }
      return;
    }
    if (done) {
      if (press) done = false;
      return;
    }
    if (adc > 2200) dice = true;
    if (adc < 1900) dice = false;
    if (press) {
      if (dice) value = roll;
      else {
        running = true;
        start = now;
      }
    }
  }
};
