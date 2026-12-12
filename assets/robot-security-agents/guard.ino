/*  Guard the Treasure — Motion Alarm
    TinkerWith_ · Robot Security Agents
    PIR OUT -> D2 | Buzzer + -> D8 | Red LED + -> D13 (through 220 ohm)
    PIR VCC -> 5V, Buzzer - / LED - / PIR GND -> GND
*/
const int PIR    = 2;   // motion sensor output
const int BUZZER = 8;   // alarm buzzer
const int LED    = 13;  // warning light

void setup() {
  pinMode(PIR, INPUT);
  pinMode(BUZZER, OUTPUT);
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
  Serial.println("Arming... keep still for 30-60s while the PIR settles.");
}

void loop() {
  if (digitalRead(PIR) == HIGH) {        // motion!
    Serial.println("INTRUDER!");
    for (int i = 0; i < 5; i++) {        // flash + beep 5 times
      digitalWrite(LED, HIGH);
      tone(BUZZER, 1200);
      delay(150);
      digitalWrite(LED, LOW);
      noTone(BUZZER);
      delay(150);
    }
  } else {
    digitalWrite(LED, LOW);
    noTone(BUZZER);
  }
}
