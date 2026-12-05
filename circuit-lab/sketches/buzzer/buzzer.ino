int melody[] = {262, 294, 330, 349, 392, 440, 494, 523};

void setup() {
  pinMode(8, OUTPUT);
}

void loop() {
  for (int i = 0; i < 8; i++) {
    tone(8, melody[i]);
    delay(240);
    noTone(8);
    delay(40);
  }
}
