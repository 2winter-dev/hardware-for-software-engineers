// Bichon Works • serial dialogue exercise. USB serial only; no GPIO commands.
constexpr size_t MAX_LINE = 64;
char line[MAX_LINE + 1];
size_t used = 0;
bool invalid = false;
bool afterCR = false;

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("READY echo");
}

void loop() {
  while (Serial.available() > 0) {
    int b = Serial.read();
    if (b < 0) return;
    if (b == '\n') {
      line[used] = '\0';
      if (invalid) Serial.println("ERROR line");
      else if (strcmp(line, "PING") == 0) Serial.println("PONG");
      else if (used > 5 && strncmp(line, "ECHO ", 5) == 0) Serial.println(line + 5);
      else Serial.println("TRY PING or ECHO 42");
      used = 0;
      afterCR = invalid = false;
    } else if (afterCR) {
      invalid = true;
    } else if (b == '\r') {
      afterCR = true;
    } else if (b >= 32 && b <= 126 && used < MAX_LINE) {
      line[used++] = char(b);
    } else invalid = true;
  }
}
