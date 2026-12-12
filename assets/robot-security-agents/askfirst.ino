/*  Ask First Robot — Consent Camera
    TinkerWith_ · Robot Security Agents
    Buttons: YES -> D2, NO -> D3, REPORT -> D4 (INPUT_PULLUP; opposite leg -> GND)
    White LED + -> D12 (220 ohm) | Red LED + -> D13 (220 ohm) | Buzzer + -> D8
    The robot only "takes a photo" (white flash) after someone presses YES.
*/
const int YES = 2, NO = 3, REPORT = 4;
const int FLASH = 12, REPORTLED = 13, BUZZER = 8;

void ask() { Serial.println("\nCan I take your photo?  YES / NO / REPORT"); }

void setup() {
  pinMode(YES, INPUT_PULLUP); pinMode(NO, INPUT_PULLUP); pinMode(REPORT, INPUT_PULLUP);
  pinMode(FLASH, OUTPUT); pinMode(REPORTLED, OUTPUT); pinMode(BUZZER, OUTPUT);
  Serial.begin(9600);
  ask();
}

void loop() {
  if (digitalRead(YES) == LOW) {
    Serial.println("Thanks! *click*");
    digitalWrite(FLASH, HIGH); tone(BUZZER, 1500, 120);
    delay(250); digitalWrite(FLASH, LOW);
    delay(400); ask();
  }
  else if (digitalRead(NO) == LOW) {
    Serial.println("Okay - no photo. Deleting.");
    tone(BUZZER, 300, 200);
    delay(400); ask();
  }
  else if (digitalRead(REPORT) == LOW) {
    Serial.println("Reported to a grown-up.");
    for (int i = 0; i < 3; i++) {
      digitalWrite(REPORTLED, HIGH); tone(BUZZER, 900, 120);
      delay(200); digitalWrite(REPORTLED, LOW); delay(120);
    }
    delay(400); ask();
  }
}
