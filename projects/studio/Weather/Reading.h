#pragma once
#include <stdint.h>
struct Reading {
  float celsius;
  float humidity;
};

inline uint8_t shtCRC(const uint8_t *p) {
  uint8_t c = 0xFF;
  for (int i = 0; i != 2; ++i) {
    c ^= p[i];
    for (int bit = 0; bit != 8; ++bit) c = c & 0x80 ? (c << 1) ^ 0x31 : c << 1;
  }
  return c;
}

inline bool decodeSHT(const uint8_t *p, Reading &out) {
  if (shtCRC(p) != p[2] || shtCRC(p + 3) != p[5]) return false;
  out.celsius = -45.0f + 175.0f * ((p[0] << 8) | p[1]) / 65535.0f;
  out.humidity = 100.0f * ((p[3] << 8) | p[4]) / 65535.0f;
  return true;
}
