/* Robot Security Agents — the real, flashable Arduino sketch for each station.
   SINGLE SOURCE OF TRUTH, shared two ways (same idiom as circuit-lab/lessons.js):
     • the browser loads this as a <script> and reads RSA_SKETCHES in the page,
     • CI loads it with require() to emit .ino files and compile-check them with
       arduino-cli, so no code on this page can ship broken.

   Each sketch's pins match the wiring table on robot-security-agents.html exactly.
   Keep them in sync: if you change the wiring, change the pins here. */

var RSA_SKETCHES = {

/* A · Guard the Treasure — motion alarm.
   The wiring has NO arming button, so the alarm must run on its own. The PIR
   needs ~30 s to settle after power-up or it fires non-stop — we wait, and blink
   the LED while we do, so you can see it is still warming up (not broken). */
guard: `// Guard the Treasure — motion alarm
// PIR OUT -> D2   |   Buzzer + -> D8   |   Red LED + -> D13 (through 220 ohm)

int pirPin    = 2;    // PIR goes HIGH when it sees movement
int buzzerPin = 8;    // the alarm sound
int ledPin    = 13;   // red warning light

void setup() {
  pinMode(pirPin, INPUT);
  pinMode(buzzerPin, OUTPUT);
  pinMode(ledPin, OUTPUT);

  Serial.begin(9600);
  Serial.println("Warming up the sensor... stand back for 30 seconds!");

  // The PIR needs about 30 seconds to settle. Blink slowly while it warms up.
  for (int i = 0; i < 30; i++) {
    digitalWrite(ledPin, HIGH); delay(250);
    digitalWrite(ledPin, LOW);  delay(750);
  }
  Serial.println("Armed! Guarding the treasure.");
}

void loop() {
  if (digitalRead(pirPin) == HIGH) {   // movement!
    digitalWrite(ledPin, HIGH);
    tone(buzzerPin, 1000);             // 1000 Hz alarm
    Serial.println("INTRUDER!");
  } else {
    digitalWrite(ledPin, LOW);
    noTone(buzzerPin);
  }
}
`,

/* B · Crack the Code — 3-button password lock with a servo bolt.
   Buttons use INPUT_PULLUP (pressed reads LOW), so no resistors are needed.
   Hold button 2 for 3 seconds to set a new 3-key code. */
lock: `// Crack the Code — password lock
// Button 1 -> D2, Button 2 -> D3, Button 3 -> D4  (other leg to GND, INPUT_PULLUP)
// Buzzer + -> D8 | Green LED + -> D12 | Red LED + -> D13 (each LED through 220 ohm)
// Servo: signal -> D9, red -> 5V, brown -> GND

#include <Servo.h>

int btn[3]    = {2, 3, 4};   // the three code buttons
int buzzerPin = 8;
int greenPin  = 12;          // lights when unlocked
int redPin    = 13;          // lights when denied
Servo lock;

int secret[3] = {1, 2, 3};   // the code: button 1, then 2, then 3
int entered[3];
int count = 0;

void setNewCode();           // defined below

void setup() {
  for (int i = 0; i < 3; i++) pinMode(btn[i], INPUT_PULLUP);
  pinMode(buzzerPin, OUTPUT);
  pinMode(greenPin, OUTPUT);
  pinMode(redPin, OUTPUT);
  lock.attach(9);
  lock.write(0);             // start locked
}

// Returns 1, 2 or 3 when a button is pressed (waits for release first).
// Holding button 2 for 3 seconds starts "set a new code" and returns 0.
int readKey() {
  for (int i = 0; i < 3; i++) {
    if (digitalRead(btn[i]) == LOW) {            // pressed
      if (i == 1) {                              // button 2: watch for a long hold
        unsigned long t = millis();
        while (digitalRead(btn[i]) == LOW) {
          if (millis() - t > 3000) { setNewCode(); return 0; }
        }
      } else {
        while (digitalRead(btn[i]) == LOW) { }   // wait for release
      }
      tone(buzzerPin, 900, 80);                  // key beep
      delay(120);
      return i + 1;
    }
  }
  return 0;
}

void setNewCode() {
  for (int b = 0; b < 3; b++) {                  // flash both LEDs = "set mode"
    digitalWrite(greenPin, HIGH); digitalWrite(redPin, HIGH); delay(150);
    digitalWrite(greenPin, LOW);  digitalWrite(redPin, LOW);  delay(150);
  }
  int n = 0;
  while (n < 3) {
    int k = readKey();
    if (k) secret[n++] = k;
  }
  tone(buzzerPin, 1400, 200);                    // saved
  count = 0;
}

void loop() {
  int k = readKey();
  if (k == 0) return;

  entered[count++] = k;
  if (count < 3) return;                         // wait for all 3 keys
  count = 0;

  bool ok = entered[0] == secret[0] &&
            entered[1] == secret[1] &&
            entered[2] == secret[2];

  if (ok) {                                      // open for 3 seconds
    digitalWrite(greenPin, HIGH);
    tone(buzzerPin, 1200, 300);
    lock.write(90);
    delay(3000);
    lock.write(0);
    digitalWrite(greenPin, LOW);
  } else {                                       // access denied
    digitalWrite(redPin, HIGH);
    tone(buzzerPin, 200, 500);
    delay(800);
    digitalWrite(redPin, LOW);
  }
}
`,

/* C · Secret Signals — a Morse key: press = light + beep. Short press prints a
   dot, long press a dash, on the Serial Monitor so kids can check their message. */
signals: `// Secret Signals — Morse code key
// Button -> D2 (other leg to GND, INPUT_PULLUP)
// Yellow LED + -> D13 (through 220 ohm)   |   Buzzer + -> D8

int keyPin    = 2;
int ledPin    = 13;
int buzzerPin = 8;

void setup() {
  pinMode(keyPin, INPUT_PULLUP);
  pinMode(ledPin, OUTPUT);
  pinMode(buzzerPin, OUTPUT);
  Serial.begin(9600);
  Serial.println("Tap the key: short = dot (.), long = dash (-)");
}

void loop() {
  if (digitalRead(keyPin) == LOW) {        // key pressed
    digitalWrite(ledPin, HIGH);
    tone(buzzerPin, 700);
    unsigned long start = millis();
    while (digitalRead(keyPin) == LOW) { } // light + sound while held
    digitalWrite(ledPin, LOW);
    noTone(buzzerPin);
    long held = millis() - start;
    Serial.println(held < 300 ? "." : "-");
    delay(60);                             // settle before the next tap
  }
}
`,

/* D · Ask First Robot — consent camera. Nothing happens until someone chooses.
   The Serial Monitor shows the question and the robot's reply to the whole room. */
askfirst: `// Ask First Robot — consent camera
// YES -> D2, NO -> D3, REPORT -> D4  (other leg to GND, INPUT_PULLUP)
// White LED (flash) + -> D12 | Red LED (report) + -> D13 (each through 220 ohm)
// Buzzer + -> D8

int yesPin    = 2;
int noPin     = 3;
int reportPin = 4;
int flashPin  = 12;   // white LED = camera flash
int redPin    = 13;   // red LED = report sent
int buzzerPin = 8;

void waitRelease(int pin) {           // defined below, used in loop()
  while (digitalRead(pin) == LOW) { }
  delay(60);
}

void setup() {
  pinMode(yesPin, INPUT_PULLUP);
  pinMode(noPin, INPUT_PULLUP);
  pinMode(reportPin, INPUT_PULLUP);
  pinMode(flashPin, OUTPUT);
  pinMode(redPin, OUTPUT);
  pinMode(buzzerPin, OUTPUT);
  Serial.begin(9600);
  Serial.println("Can I take your photo?  Press YES / NO / REPORT");
}

void loop() {
  if (digitalRead(yesPin) == LOW) {          // consent given
    Serial.println("Thank you!  *click*");
    tone(buzzerPin, 1000, 120);
    digitalWrite(flashPin, HIGH); delay(200); digitalWrite(flashPin, LOW);
    waitRelease(yesPin);
  }
  if (digitalRead(noPin) == LOW) {           // no consent
    Serial.println("Okay, no photo. Nothing is saved.");
    waitRelease(noPin);
  }
  if (digitalRead(reportPin) == LOW) {       // tell a grown-up
    Serial.println("Reported to a grown-up.");
    digitalWrite(redPin, HIGH);
    tone(buzzerPin, 500, 400);
    delay(600);
    digitalWrite(redPin, LOW);
    waitRelease(reportPin);
  }
}
`,

/* S · Spy Counter — people counter with an ultrasonic sensor.
   Open Tools > Serial Plotter (or Serial Monitor) at 9600 to watch the count. */
spy: `// Spy Counter — people counter
// HC-SR04: VCC -> 5V, GND -> GND, TRIG -> D9, ECHO -> D10
// Watch on the laptop: Tools > Serial Plotter (or Serial Monitor) at 9600 baud

int trigPin = 9;
int echoPin = 10;

int  gap     = 60;    // trip distance in cm: anyone closer than this is counted
int  count   = 0;
bool present = false; // is someone in front of the sensor right now?

long readCm() {
  digitalWrite(trigPin, LOW);  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH); delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  long us = pulseIn(echoPin, HIGH, 30000);   // wait up to 30 ms for the echo
  if (us == 0) return 400;                   // nothing in range
  return us / 58;                            // microseconds -> centimetres
}

void setup() {
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
  Serial.begin(9600);
}

void loop() {
  long cm = readCm();
  if (cm < gap && !present) { present = true; count++; }  // someone arrived
  if (cm >= gap) present = false;                         // the gap is clear again
  Serial.println(count);
  delay(80);
}
`

};

/* Node (build) export — ignored in the browser. */
if (typeof module !== 'undefined' && module.exports) { module.exports = { RSA_SKETCHES }; }
