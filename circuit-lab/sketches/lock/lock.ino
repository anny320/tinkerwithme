#include <Keypad.h>
#include <Servo.h>

const byte ROWS = 4, COLS = 4;
char keys[ROWS][COLS] = {
  {'1','2','3','A'},
  {'4','5','6','B'},
  {'7','8','9','C'},
  {'*','0','#','D'}
};
byte rowPins[ROWS] = {9, 8, 7, 6};
byte colPins[COLS] = {5, 4, 3, 2};
Keypad pad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);
Servo lock;
String entered = "";
String secret = "1234";

void setup() {
  lock.attach(10);
  lock.write(5);          // locked
}

void loop() {
  char k = pad.getKey();
  if (!k) return;
  if (k == '#') {
    if (entered == secret) lock.write(92);   // unlock!
    entered = "";
  } else if (k == '*') {
    entered = "";
  } else {
    entered += k;
  }
}
