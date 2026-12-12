/*  Secret Signals — Morse Key
    TinkerWith_ · Robot Security Agents
    Button (Morse key) -> D2 (INPUT_PULLUP; opposite leg -> GND)
    Yellow LED + -> D13 (through 220 ohm) | Buzzer + -> D8
    Short press = dot (.)   Long press = dash (-)
*/
const int KEY = 2, LED = 13, BUZZER = 8;

void setup() {
  pinMode(KEY, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  Serial.begin(9600);
  Serial.println("Tap the key: short = dot, long = dash.");
}

void loop() {
  if (digitalRead(KEY) == LOW) {             // key pressed
    digitalWrite(LED, HIGH);
    tone(BUZZER, 800);
    unsigned long t = millis();
    while (digitalRead(KEY) == LOW) {}        // light + sound while held
    digitalWrite(LED, LOW);
    noTone(BUZZER);
    unsigned long held = millis() - t;
    Serial.print(held < 300 ? "." : "-");     // dot or dash
    delay(40);                                // small debounce gap
  }
}
