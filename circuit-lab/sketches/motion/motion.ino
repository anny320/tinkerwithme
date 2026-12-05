void setup() {
  pinMode(2, INPUT);
  pinMode(13, OUTPUT);
}

void loop() {
  if (digitalRead(2) == HIGH) {   // motion!
    digitalWrite(13, HIGH); tone(8, 880);
  } else {
    digitalWrite(13, LOW); noTone(8);
  }
}
