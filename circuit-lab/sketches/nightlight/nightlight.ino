void setup() {
  pinMode(13, OUTPUT);
}

void loop() {
  int light = analogRead(A0);
  if (light < 400) {   // dark
    digitalWrite(13, HIGH);
  } else {
    digitalWrite(13, LOW);
  }
}
