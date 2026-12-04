int IN1=2, IN2=3, ENA=9;

void setup() {
  pinMode(IN1,OUTPUT); pinMode(IN2,OUTPUT); pinMode(ENA,OUTPUT);
}

void loop() {
  analogWrite(ENA, 200);
  digitalWrite(IN1,HIGH); digitalWrite(IN2,LOW);  // forward
  delay(1500);
  digitalWrite(IN1,LOW);  digitalWrite(IN2,HIGH); // reverse
  delay(1500);
}
