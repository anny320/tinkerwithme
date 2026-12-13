-- Robot Security Agents — a FREE, PUBLISHED hands-on Arduino course.
--
-- Run once in Supabase → SQL Editor, after lms.sql. It inserts the course and
-- its 6 lessons. Re-running does nothing (the slug already exists), so it won't
-- duplicate — but it also won't update an existing one. To reload a fresh copy,
-- first: delete from public.lms_courses where slug='robot-security-agents';
-- (that also removes its lessons and any progress — only do it before go-live).
--
-- Free (price 0) and published on insert, so Totofest kids (and anyone) can open
-- it straight away. Lessons require a free sign-in to open (is_preview = false),
-- matching the other free courses: the overview is public, attempting needs sign-in.
-- The 3D wiring guide lives at robot-security-agents.html (deep links #guard,
-- #lock, #signals, #askfirst, #spy); older makers can rebuild each circuit in
-- the Circuit Lab simulator at circuit-lab/.

with c as (
  insert into public.lms_courses
    (slug, title, summary, description, age_range, cover_url, price_kes, price_usd, is_published, position)
  values (
    'robot-security-agents',
    'Robot Security Agents',
    'Become a security robot engineer. Build five real Arduino robots — a motion alarm, a password lock, a Morse signaller, an "ask-first" consent camera and a people counter — and learn how security and privacy work in the real world.',
    $d$## Build five real security robots

Security isn't just padlocks and passwords — it's a way of thinking. In **Robot Security Agents** you build five working Arduino robots, one per mission, and each one teaches a big idea about keeping people and things safe.

- **A · Guard the Treasure** — a motion alarm that flashes and sounds when someone sneaks up. *(Security)*
- **B · Crack the Code** — a push-button password lock that opens a servo latch. *(Passwords)*
- **C · Secret Signals** — a Morse-code key that blinks and beeps your message. *(Encryption)*
- **D · Ask First Robot** — a camera robot that only takes a photo *after* you say YES. *(Privacy & consent)*
- **E · Spy Counter** — a sensor that counts people without a camera, so no faces are stored. *(Data collection)*

**What you'll need:** an Arduino Uno, a breadboard and jumper wires, plus the parts listed in each mission (an alarm PIR, push buttons, LEDs, a buzzer, an SG90 servo and an HC-SR04 distance sensor). One labelled board works for every mission because they all share the same pin plan.

**What you'll learn:** how to read a wiring diagram, wire a breadboard safely, upload Arduino sketches, and — most of all — how real security and privacy choices work, explained through robots you build with your own hands.

**Rotate every build in 3D:** open the [interactive 3D wiring guide](robot-security-agents.html) to spin, zoom and trace every wire before you build. Older makers can also rebuild each circuit in the [Circuit Lab simulator](circuit-lab/).

**Who it's for:** ages 8–16. Younger makers build and run each sketch as-is; older ones change the code and try the extra challenges.$d$,
    '8–16',
    'assets/courses/robot-security-agents.svg',
    0, 0, true, 60
  )
  on conflict (slug) do nothing
  returning id
)
insert into public.lms_lessons (course_id, position, section, title, body, quiz, is_preview)
select c.id, v.position, v.section, v.title, v.body, v.quiz::jsonb, v.is_preview
from c, (values

  (1, 'Start here', 'Meet your security robots',
   $b$## Welcome, agent

A **security robot** is a machine that helps keep something — or someone — safe. Over this course you'll build five of them, and each one teaches a real security idea you can use for the rest of your life.

## Your toolkit

- **Arduino Uno** — the little brain. It runs the code you upload.
- **Breadboard** — where you plug parts in without soldering.
- **Jumper wires** — the coloured wires that join everything up.
- **Parts per mission** — a motion sensor, buttons, LEDs, a buzzer, a servo and a distance sensor.

## Two rules every agent follows

1. **Power last.** Build the whole circuit *before* you plug the Arduino into the laptop. Wiring a live board is how parts get fried.
2. **Red is +5V, blue/black is GND.** On the breadboard the red rail is power and the blue rail is ground. Almost every mistake is a wire on the wrong rail — check these first.

## How to use this course

Each mission lesson gives you: the idea, the parts, a **pin table** (what connects where), build tips, and the **full Arduino sketch** to copy. Before you build, open the **3D wiring guide** and rotate the board so you can see every wire:

👉 **[Open the 3D wiring guide](robot-security-agents.html)**

Older makers: you can also wire each circuit in the **[Circuit Lab simulator](circuit-lab/)** first, with no real parts at risk.

## Reading a pin table

A pin table has one row per wire. For example:

| Component pin | Arduino pin | What it does |
|---|---|---|
| Buzzer + | D8 | Makes the alarm sound |
| Buzzer − | GND (blue rail) | Completes the circuit |

"D8" means digital pin 8 on the Arduino. "GND" means a ground pin or the blue rail. A **220Ω resistor** goes in series with every LED so it doesn't burn out.

Ready? Head to Mission A.$b$,
   $q$[{"q":"When should you plug the Arduino into the laptop?","options":["First, before any wiring","After the whole circuit is built","It doesn't matter"],"answer":1},{"q":"On the breadboard, the red rail carries…","options":["Ground (GND)","Power (+5V)","The signal"],"answer":1},{"q":"Why put a 220Ω resistor with each LED?","options":["To make it brighter","So it doesn't burn out","To change its colour"],"answer":1}]$q$::jsonb,
   false),

  (2, 'Mission A · Security', 'Guard the Treasure — a motion alarm',
   $b$## The idea: detect, then warn

Real security systems **detect** something, then **react**. Your first robot watches a treasure box with a motion sensor (a **PIR**). The moment something moves, it flashes a red light and sounds the alarm — just like a shop alarm or a driveway sensor.

## Parts

- PIR motion sensor
- Buzzer
- Red LED + one 220Ω resistor
- A "treasure" to guard (any small box)

## Wiring — pin table

| Component pin | Arduino pin | Wire | What it does |
|---|---|---|---|
| PIR VCC | 5V (red rail) | red | Power for the sensor |
| PIR OUT | D2 | signal | Goes HIGH when it sees motion |
| PIR GND | GND (blue rail) | black | |
| Buzzer + | D8 | | Alarm sound |
| Buzzer − | GND (blue rail) | black | |
| Red LED + (long leg) | D13 through 220Ω | | Flashing warning light |
| Red LED − (short leg) | GND (blue rail) | black | |

👉 **[See it in 3D](robot-security-agents.html#guard)** — rotate and zoom to trace every wire.

## Build tips

- After power-up, the PIR needs **30–60 seconds to settle** before it stops false alarms. Keep still.
- The two orange knobs on the PIR set **sensitivity** and **how long it stays triggered**. Turn both down for a busy room.
- LED **long leg is +**. Put the resistor between D13 and the long leg.

## The code

```cpp
/*  Guard the Treasure — Motion Alarm
    PIR OUT -> D2 | Buzzer + -> D8 | Red LED + -> D13 (through 220 ohm)  */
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
```

## Try it

Wave your hand past the sensor. Flash and beep? You've built a working alarm. **Challenge:** change `1200` to a different number to retune the alarm sound, or make it flash 10 times instead of 5.$b$,
   $q$[{"q":"What does the PIR OUT pin do when it sees movement?","options":["It goes HIGH","It cuts the power","Nothing"],"answer":0},{"q":"Why wait 30–60 seconds after powering the PIR?","options":["To charge the LED","To let the sensor settle so it stops false alarms","To save battery"],"answer":1},{"q":"A motion alarm is an example of a system that…","options":["Detects something, then reacts","Only looks pretty","Stores your photos"],"answer":0}]$q$::jsonb,
   false),

  (3, 'Mission B · Passwords', 'Crack the Code — a password lock',
   $b$## The idea: a secret only the right person knows

A password is a secret that proves who you are. Your lock robot checks a **secret order of button presses**. Get it right and a servo swings the latch open; get it wrong and it flashes red and buzzes. You can even reprogram the secret code.

## Parts

- 3 push buttons
- SG90 servo
- Green LED + Red LED + two 220Ω resistors
- Buzzer

## Wiring — pin table

| Component pin | Arduino pin | What it does |
|---|---|---|
| Button 1 (one leg) | D2 | Code key 1 |
| Button 2 (one leg) | D3 | Code key 2 · hold 3 s = set new code |
| Button 3 (one leg) | D4 | Code key 3 |
| Each button, opposite corner leg | GND (blue rail) | No resistor needed (INPUT_PULLUP) |
| Buzzer + | D8 | Key beeps, win and fail sounds |
| Green LED + (long leg) | D12 through 220Ω | Unlocked |
| Red LED + (long leg) | D13 through 220Ω | Access denied |
| Both LEDs − (short legs) | GND (blue rail) | |
| Servo orange wire | D9 | Turns the lock 0° → 90° |
| Servo red wire | 5V (red rail) | Servo power |
| Servo brown wire | GND (blue rail) | |

👉 **[See it in 3D](robot-security-agents.html#lock)** · rebuild it in the **[Circuit Lab](circuit-lab/)**.

## Build tips

- Use the two legs on **opposite corners** of each button — then it works whichever way round it sits.
- One SG90 on USB power is fine. If the board resets when the servo moves, power it from a power bank.
- Tape a lolly stick to the servo horn so everyone can see the lock open.

## The code

The secret is the order of presses — here it's **Button 1, Button 3, Button 2**. Hold Button 2 for 3 seconds to set a new one.

```cpp
/*  Crack the Code — Password Lock
    Buttons B1->D2, B2->D3, B3->D4 (INPUT_PULLUP; opposite leg -> GND)
    Buzzer+ ->D8 | Green+ ->D12 (220) | Red+ ->D13 (220)
    Servo: signal->D9, red->5V, brown->GND  */
#include <Servo.h>
Servo lock;

const int B1 = 2, B2 = 3, B3 = 4;
const int BUZZER = 8, GREEN = 12, RED = 13, SERVO = 9;

int code[3] = {1, 3, 2};        // the secret: 1=B1, 2=B2, 3=B3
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
```

## Think about it

A 3-button code has only a few combinations — easy to guess. Real passwords are long and mixed so they're hard to guess. **Challenge:** make `CODE_LEN` 4 or 5 for a stronger code.$b$,
   $q$[{"q":"What makes the secret code in this lock?","options":["The colour of the buttons","The order the buttons are pressed","How hard you press"],"answer":1},{"q":"Why do real passwords need to be long and mixed?","options":["To look nice","So they're hard to guess","To use more battery"],"answer":1},{"q":"The buttons use INPUT_PULLUP, which means…","options":["They need a resistor each","No extra resistor is needed","They must connect to 5V"],"answer":1}]$q$::jsonb,
   false),

  (4, 'Mission C · Encryption', 'Secret Signals — a Morse-code key',
   $b$## The idea: hide a message in a code

**Encryption** turns a message into a secret code only the right person can read. Morse code is a simple version: letters become dots and dashes. Your signaller blinks a light and beeps a buzzer so a friend across the room can read your message.

## Parts

- Push button (the Morse key)
- Yellow LED + one 220Ω resistor
- Buzzer
- Paper cipher wheels (optional, for encoding words)

## Wiring — pin table

| Component pin | Arduino pin | What it does |
|---|---|---|
| Button (one leg) | D2 | Morse key: short = dot, long = dash |
| Button (opposite corner leg) | GND (blue rail) | |
| Yellow LED + (long leg) | D13 through 220Ω | Blinks the message |
| Yellow LED − (short leg) | GND (blue rail) | |
| Buzzer + | D8 | Beeps with the light |
| Buzzer − | GND (blue rail) | |

👉 **[See it in 3D](robot-security-agents.html#signals)** · rebuild it in the **[Circuit Lab](circuit-lab/)**.

## Build tips

- Encode a short 3-letter word first, then blink it — short words keep each turn quick.
- Print a Morse chart at your station so a friend can decode by watching and listening.
- A short tap is a **dot**; holding the key is a **dash**.

## The code

```cpp
/*  Secret Signals — Morse Key
    Button -> D2 (INPUT_PULLUP; opposite leg -> GND)
    Yellow LED + -> D13 (220 ohm) | Buzzer + -> D8
    Short press = dot (.)   Long press = dash (-)  */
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
```

## Try it

Open the **Serial Monitor** and tap out `.... ..` — that's "HI" in Morse. **Challenge:** change `300` to make the dot/dash cut-off faster or slower to match your tapping speed.$b$,
   $q$[{"q":"What does encryption do to a message?","options":["Makes it louder","Turns it into a code only the right person can read","Deletes it"],"answer":1},{"q":"In this Morse key, a long press makes a…","options":["Dot","Dash","Space"],"answer":1},{"q":"What number decides whether a press counts as a dot or a dash?","options":["800","300","9600"],"answer":1}]$q$::jsonb,
   false),

  (5, 'Mission D · Privacy', 'Ask First Robot — a consent camera',
   $b$## The idea: always ask first

Before a photo is taken of you, someone should **ask** — and you get to say no. That's **consent**. This robot is a pretend camera that only "takes a photo" (a white flash) *after* someone presses **YES**. Press **NO** and it deletes; press **REPORT** to tell a grown-up.

## Parts

- 3 push buttons (YES, NO, REPORT)
- White LED (the flash) + Red LED (report) + two 220Ω resistors
- Buzzer

## Wiring — pin table

| Component pin | Arduino pin | What it does |
|---|---|---|
| YES button (one leg) | D2 | "Yes, you can take my photo" |
| NO button (one leg) | D3 | "No" → robot deletes, no photo |
| REPORT button (one leg) | D4 | "Tell a grown-up" |
| Each button, opposite corner leg | GND (blue rail) | INPUT_PULLUP, no resistor |
| White LED + (long leg) | D12 through 220Ω | Camera flash — only after YES |
| Red LED + (long leg) | D13 through 220Ω | Report sent |
| Both LEDs − (short legs) | GND (blue rail) | |
| Buzzer + | D8 | Camera click and report sound |
| Buzzer − | GND (blue rail) | |

👉 **[See it in 3D](robot-security-agents.html#askfirst)** · rebuild it in the **[Circuit Lab](circuit-lab/)**.

## Build tips

- Put the **Serial Monitor** on a big screen so everyone reads "Can I take your photo?" and the robot's replies.
- The white LED is the camera — nothing happens until someone presses **YES**. That's the whole point.
- Older makers: build the same circuit in the **[Circuit Lab](circuit-lab/)** and add a fourth choice.

## The code

```cpp
/*  Ask First Robot — Consent Camera
    YES->D2, NO->D3, REPORT->D4 (INPUT_PULLUP; opposite leg -> GND)
    White LED+ ->D12 (220) | Red LED+ ->D13 (220) | Buzzer+ ->D8  */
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
```

## Think about it

Why should a robot — or an app — ask before taking your photo? Because it's *your* face, and your choice. That's what privacy means. **Challenge:** make the NO button also flash the red LED once, to show the photo was cancelled.$b$,
   $q$[{"q":"When does the Ask First Robot flash its 'camera'?","options":["Whenever it wants","Only after someone presses YES","Never"],"answer":1},{"q":"What is 'consent'?","options":["Taking a photo quickly","Getting a yes before doing something to someone","A kind of battery"],"answer":1},{"q":"The REPORT button is there so you can…","options":["Delete the Arduino","Tell a grown-up","Turn up the volume"],"answer":1}]$q$::jsonb,
   false),

  (6, 'Mission E · Data', 'Spy Counter — a people counter',
   $b$## The idea: collect only what you need

Good data collection gathers the **smallest** amount needed — and no more. This robot counts how many people walk past using a distance sensor. It stores **just a number**. No camera, no faces, nothing that could identify anyone.

## Parts

- HC-SR04 ultrasonic distance sensor
- USB cable to a laptop (for the Serial Monitor / Plotter)

## Wiring — pin table

| Component pin | Arduino pin | What it does |
|---|---|---|
| HC-SR04 VCC | 5V (red rail) | Sensor power |
| HC-SR04 TRIG | D9 | Sends the sound pulse |
| HC-SR04 ECHO | D10 | Hears the echo back |
| HC-SR04 GND | GND (blue rail) | |
| Arduino USB | Laptop | Serial Plotter shows the count |

👉 **[See it in 3D](robot-security-agents.html#spy)** · rebuild it in the **[Circuit Lab](circuit-lab/)**.

## Build tips

- Aim the sensor **across** the doorway at waist height. It reads about 2–400 cm.
- It counts one person each time the distance drops below the gap, then rises again.
- Show only the **number** on screen — no camera means no faces are collected.

## The code

```cpp
/*  Spy Counter — People Counter
    HC-SR04: VCC->5V | TRIG->D9 | ECHO->D10 | GND->GND
    Open the Serial Monitor (or Plotter) to watch the count. No camera.  */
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
```

## Think about it

This counter knows *how many* people passed, but not *who* — that's privacy-friendly data collection. **Challenge:** change `GAP` to match your doorway width so it counts cleanly.

## You did it, agent!

Five robots built. You now know how alarms detect, how passwords protect, how codes hide messages, why consent matters, and how to collect data without spying. Take these ideas everywhere — that's what a real security agent does.$b$,
   $q$[{"q":"What does the Spy Counter store about each person?","options":["Their photo","Just a count — a number","Their name"],"answer":1},{"q":"Good data collection gathers…","options":["As much as possible","Only the smallest amount needed","Nothing ever"],"answer":1},{"q":"The HC-SR04 measures distance by…","options":["Taking a picture","Sending a sound pulse and timing the echo","Using GPS"],"answer":1}]$q$::jsonb,
   false)

) as v(position, section, title, body, quiz, is_preview);
