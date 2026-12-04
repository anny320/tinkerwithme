void setup() {
  pinMode(9,OUTPUT); pinMode(10,OUTPUT); pinMode(11,OUTPUT);
}

void loop() {
  analogWrite(9,  180);  // red
  analogWrite(10, 40);  // green
  analogWrite(11, 170);  // blue
}
