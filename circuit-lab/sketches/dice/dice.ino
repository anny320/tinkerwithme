int pips[7] = {3, 4, 5, 6, 7, 8, 9};   // one LED per pip
int button = 2;

void setup() {
  for (int i = 0; i < 7; i++) pinMode(pips[i], OUTPUT);
  pinMode(button, INPUT_PULLUP);
  randomSeed(analogRead(A0));
}

void showDice(int n) {
  for (int i = 0; i < 7; i++) digitalWrite(pips[i], LOW);
  if (n == 1 || n == 3 || n == 5) digitalWrite(pips[3], HIGH);
  if (n >= 2) { digitalWrite(pips[0], HIGH); digitalWrite(pips[6], HIGH); }
  if (n >= 4) { digitalWrite(pips[1], HIGH); digitalWrite(pips[5], HIGH); }
  if (n == 6) { digitalWrite(pips[2], HIGH); digitalWrite(pips[4], HIGH); }
}

void loop() {
  if (digitalRead(button) == LOW) {
    showDice(random(1, 7));   // 1..6
    delay(300);
  }
}
