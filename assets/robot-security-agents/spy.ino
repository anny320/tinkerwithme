/*  Spy Counter — People Counter
    TinkerWith_ · Robot Security Agents
    HC-SR04:  VCC -> 5V | TRIG -> D9 | ECHO -> D10 | GND -> GND
    Open the Serial Monitor (or Serial Plotter) to watch the count.
    No camera, so no faces are collected — just a number.
*/
const int TRIG = 9, ECHO = 10;
const int GAP = 60;        // cm: closer than this = a person in the doorway
int count = 0;
bool present = false;

long readCm() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10); digitalWrite(TRIG, LOW);
  long us = pulseIn(ECHO, HIGH, 30000);
  return (us == 0) ? 400 : us / 58;          // ~58 microseconds per cm
}

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  Serial.begin(9600);
  Serial.println("People counted: 0");
}

void loop() {
  long cm = readCm();
  if (!present && cm < GAP) {                 // someone just entered the beam
    present = true;
    count++;
    Serial.print("People counted: ");
    Serial.println(count);
  }
  if (present && cm >= GAP) present = false;   // they left the beam
  delay(60);
}
