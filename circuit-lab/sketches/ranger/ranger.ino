int trigPin = 9, echoPin = 10, buzzer = 8;
long duration; int cm;

void setup() {
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
  pinMode(buzzer, OUTPUT);
}

void loop() {
  digitalWrite(trigPin, LOW);  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH); delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  duration = pulseIn(echoPin, HIGH);
  cm = duration / 58;                 // distance in cm
  if (cm < 20) tone(buzzer, 1000);
  else noTone(buzzer);
  delay(60);
}
