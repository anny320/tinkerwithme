/*  Crack the Code — Password Lock
    TinkerWith_ · Robot Security Agents
    Buttons: B1 -> D2, B2 -> D3, B3 -> D4 (INPUT_PULLUP; opposite leg -> GND)
    Buzzer + -> D8 | Green LED + -> D12 (220 ohm) | Red LED + -> D13 (220 ohm)
    Servo: signal -> D9, red -> 5V, brown -> GND
    Enter the 3-button code. Hold Button 2 for 3s to set a NEW code.
*/
#include <Servo.h>
Servo lock;

const int B1 = 2, B2 = 3, B3 = 4;
const int BUZZER = 8, GREEN = 12, RED = 13, SERVO = 9;

// The secret code = the order of button presses. 1=B1, 2=B2, 3=B3.
int code[3] = {1, 3, 2};
const int CODE_LEN = 3;
int entry[3];
int entryLen = 0;

void setup() {
  pinMode(B1, INPUT_PULLUP); pinMode(B2, INPUT_PULLUP); pinMode(B3, INPUT_PULLUP);
  pinMode(BUZZER, OUTPUT); pinMode(GREEN, OUTPUT); pinMode(RED, OUTPUT);
  lock.attach(SERVO); lock.write(0);        // 0 = locked
  Serial.begin(9600);
  Serial.println("Enter the 3-button code.");
}

int readButton() {
  if (digitalRead(B1) == LOW) return 1;
  if (digitalRead(B2) == LOW) return 2;
  if (digitalRead(B3) == LOW) return 3;
  return 0;
}
void beep(int f, int ms) { tone(BUZZER, f, ms); delay(ms + 30); }

void unlock() {
  Serial.println("UNLOCKED");
  digitalWrite(GREEN, HIGH); beep(1500, 120); beep(2000, 200);
  lock.write(90); delay(3000); lock.write(0);
  digitalWrite(GREEN, LOW);
}
void deny() {
  Serial.println("DENIED");
  digitalWrite(RED, HIGH); beep(200, 400); digitalWrite(RED, LOW);
}

void setNewCode() {
  Serial.println("Set a NEW 3-button code...");
  digitalWrite(GREEN, HIGH); digitalWrite(RED, HIGH); delay(400);
  digitalWrite(GREEN, LOW);  digitalWrite(RED, LOW);
  int n = 0;
  while (n < CODE_LEN) {
    int b = readButton();
    if (b) { code[n++] = b; beep(900, 60); while (readButton()) {} delay(80); }
  }
  beep(1500, 150);
  Serial.println("New code saved.");
}

void loop() {
  int b = readButton();
  if (b == 0) return;

  if (b == 2) {                              // hold B2 for 3s = reprogram
    unsigned long t = millis();
    while (digitalRead(B2) == LOW) {
      if (millis() - t > 3000) { setNewCode(); entryLen = 0; return; }
    }
  }

  beep(1000, 60);
  entry[entryLen++] = b;
  while (readButton() != 0) {}               // wait for release
  delay(80);

  if (entryLen == CODE_LEN) {
    bool ok = true;
    for (int i = 0; i < CODE_LEN; i++) if (entry[i] != code[i]) ok = false;
    if (ok) unlock(); else deny();
    entryLen = 0;
  }
}
