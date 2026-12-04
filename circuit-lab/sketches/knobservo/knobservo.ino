#include <Servo.h>
Servo myServo;

void setup() {
  myServo.attach(9);
}

void loop() {
  int v = analogRead(A0);        // knob 0–1023
  int a = map(v, 0, 1023, 0, 180);
  myServo.write(a);
  delay(15);
}
