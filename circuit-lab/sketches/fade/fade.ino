void setup() {
  pinMode(9, OUTPUT);
}

void loop() {
  for (int b = 0; b <= 255; b++) {
    analogWrite(9, b);
    delay(4);
  }
  for (int b = 255; b >= 0; b--) {
    analogWrite(9, b);
    delay(4);
  }
}
