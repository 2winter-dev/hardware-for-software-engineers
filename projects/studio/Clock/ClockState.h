#pragma once
#include <stdint.h>
#include <stdio.h>
#include "Reading.h"

namespace desk {
constexpr int64_t maxSyncAgeMs = 90LL * 60 * 1000;
constexpr int64_t maxReadingAgeMs = 12000;
enum class Phase { Waiting, Synced, Holding };

inline const char *label(Phase phase) {
  if (phase == Phase::Waiting) return "WAIT";
  return phase == Phase::Synced ? "SYNC" : "HOLD";
}

// All ages use uptime, independent of jumps in the wall clock.
struct Evidence {
  bool online = false, thisConnection = false;
  int64_t lastSync = -1;
  void network(bool up) {
    if (online != up) thisConnection = false;
    online = up;
  }
  void adjusted(int64_t ms) {
    lastSync = ms;
    thisConnection = online;
  }
  Phase at(int64_t ms) const {
    if (lastSync < 0) return Phase::Waiting;
    if (online && thisConnection && ms >= lastSync && ms - lastSync < maxSyncAgeMs)
      return Phase::Synced;
    return Phase::Holding;
  }
};

struct Sample {
  int64_t lastAttempt = -1;
  Reading room = {};
  uint32_t sequence = 0;
  bool valid = false;
  bool due(int64_t ms) const {
    return lastAttempt < 0 || ms - lastAttempt >= 5000;
  }
  void record(int64_t ms, const Reading *value) {
    ++sequence;
    lastAttempt = ms;
    valid = value != nullptr;
    if (valid) room = *value;
  }
  void format(int64_t ms, char (&line)[22]) const {
    if (valid && ms >= lastAttempt && ms - lastAttempt < maxReadingAgeMs) {
      snprintf(line, sizeof line, "%.1f C  %.1f %%RH", room.celsius, room.humidity);
    } else {
      snprintf(line, sizeof line, "NO DATA");
    }
  }
};
}
