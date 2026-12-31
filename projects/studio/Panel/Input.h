#pragma once
#include <stdint.h>

// Valid for checks made at least once per 32-bit tick wrap.
inline bool due(uint32_t now, uint32_t last, uint32_t interval) {
  return uint32_t(now - last) >= interval;
}

class Button {
  bool stable = false;
  bool candidate = false;
  uint32_t changedAt = 0;
 public:
  // Pass true for pressed. Emit one event on a confirmed down edge.
  bool press(uint32_t now, bool down) {
    if (down != candidate) {
      candidate = down;
      changedAt = now;
    }
    if (candidate == stable || !due(now, changedAt, 20)) return false;
    stable = candidate;
    return stable;
  }
};

inline uint8_t duty(uint32_t phase, uint8_t cap, bool breathe) {
  if (!breathe) return cap;
  phase %= 2000;
  const uint32_t strength = phase <= 1000 ? phase : 2000 - phase;
  return uint8_t(strength * cap / 1000);
}
