/* ------------------------------------------------------------------ *
 * TinkerWith_ · 3D pinout viewer
 * ------------------------------------------------------------------ *
 * Turns a free Arduino lesson's flat wiring SVG into an interactive
 * 3D build you can rotate and zoom, with a pin table underneath.
 *
 * Progressive enhancement:
 *   - Three.js (vendored under assets/vendor/three/) is fetched ONLY
 *     when a build with a 3D definition is shown on a WebGL-capable
 *     browser. It is never loaded for AI lessons or old devices.
 *   - If 3D can't run, the original SVG stays on screen and the pin
 *     table is still rendered, so nothing is lost.
 *
 * Usage (see course.html):
 *   Pinout3D.mount(figureEl)   // figureEl has data-build="ar1" etc.
 * ------------------------------------------------------------------ */
window.Pinout3D = (function () {
  'use strict';

  var THREE_BASE = 'assets/vendor/three/';

  /* ---------- wire colours (name -> hex + friendly label) ---------- */
  var COL = { red:'#e53935', black:'#2b2b2b', yellow:'#f2c200', blue:'#1e88e5', purple:'#8e24aa',
    pink:'#ec407a', orange:'#fb8c00', teal:'#26a69a', green:'#43a047', cyan:'#00acc1', brown:'#6d4c41', gray:'#8a949b' };
  var CNAME = { red:'Red', black:'Black', yellow:'Yellow', blue:'Blue', purple:'Purple', pink:'Pink',
    orange:'Orange', teal:'Teal', green:'Green', cyan:'Cyan', brown:'Brown', gray:'Gray' };

  /* Power the breadboard rails from the Arduino (drawn on every build) */
  var FEEDS = [ ['p:5V','r:5v@-3.2','red'], ['p:GNDT','r:gnd@-2.9','black'] ];
  var FEED_ROWS = [
    ['Arduino 5V','Breadboard red rail (+)','red','Power for every part'],
    ['Arduino GND','Breadboard blue rail (−)','black','Shared ground for every part']
  ];

  /* ---------------- the five pilot Arduino builds ------------------ *
   * Pins match the lesson sketches in circuit-lab/sketches/.           */
  var BUILDS = {
    /* ar1 — Traffic light: R=13, Y=12, G=11 (circuit-lab/sketches/traffic) */
    ar1: { name:'Traffic light', idea:'3 LEDs · Outputs',
      parts:['Red LED','Yellow LED','Green LED','3 × 220Ω resistor'],
      comps:[
        {id:'rled',type:'led',x:-1.8,color:'#ff2a2a',label:'Red LED'},
        {id:'yled',type:'led',x:-0.2,color:'#ffd600',label:'Yellow LED'},
        {id:'gled',type:'led',x:1.4,color:'#22e05a',label:'Green LED'} ],
      wires:[
        ['t:rled.+','p:D13','cyan',1], ['t:rled.-','r:gnd','black'],
        ['t:yled.+','p:D12','blue',1], ['t:yled.-','r:gnd','black'],
        ['t:gled.+','p:D11','green',1], ['t:gled.-','r:gnd','black'] ],
      rows:[
        ['Red LED + (long leg)','D13 through 220Ω','cyan','Stop light'],
        ['Yellow LED + (long leg)','D12 through 220Ω','blue','Get ready'],
        ['Green LED + (long leg)','D11 through 220Ω','green','Go light'],
        ['Each LED − (short leg)','GND (blue rail)','black','Put the resistor by the long leg'] ],
      tips:['Long leg is +, short leg is −. The 220Ω resistor stops the LED burning out.',
        'All three short legs share the blue (−) rail.'] },

    /* ar2 — Button controlled LED: button D2 (INPUT_PULLUP), LED D13 (sketches/button) */
    ar2: { name:'Button controlled LED', idea:'Button · Inputs',
      parts:['Push button','LED','220Ω resistor'],
      comps:[
        {id:'btn',type:'button',x:-1.7,cap:'#f2c200',label:'Push button'},
        {id:'led',type:'led',x:0.7,color:'#ff2a2a',label:'LED'} ],
      wires:[
        ['t:btn.a','p:D2','yellow'], ['t:btn.b','r:gnd','black'],
        ['t:led.+','p:D13','cyan',1], ['t:led.-','r:gnd','black'] ],
      rows:[
        ['Button (one leg)','D2','yellow','Press = turn the light on'],
        ['Button (opposite corner leg)','GND (blue rail)','black','INPUT_PULLUP — no resistor needed'],
        ['LED + (long leg)','D13 through 220Ω','cyan','The light'],
        ['LED − (short leg)','GND (blue rail)','black',''] ],
      tips:['Use the two legs on opposite corners of the button, so it works whichever way it sits.',
        'The code uses INPUT_PULLUP, so the button only needs a wire to GND.'] },

    /* ar6 — Buzzer melody: piezo on D8 (sketches/buzzer) */
    ar6: { name:'Buzzer melody', idea:'Piezo buzzer · Sound',
      parts:['Piezo buzzer'],
      comps:[ {id:'buz',type:'buzzer',x:0,label:'Piezo buzzer'} ],
      wires:[ ['t:buz.+','p:D8','pink'], ['t:buz.-','r:gnd','black'] ],
      rows:[
        ['Buzzer + (long leg)','D8','pink','Plays the tune'],
        ['Buzzer − (short leg)','GND (blue rail)','black',''] ],
      tips:['The long leg is +. A piezo buzzer needs no resistor.',
        'tone(8, note) plays a note; noTone(8) stops it.'] },

    /* ar9 — Ultrasonic distance sensor: TRIG D9, ECHO D10, buzzer D8 (sketches/ranger) + warning LED D13 */
    ar9: { name:'Ultrasonic distance sensor', idea:'HC-SR04 · Sensing',
      parts:['HC-SR04 sensor','Buzzer','Warning LED','220Ω resistor'],
      comps:[
        {id:'hc',type:'hcsr04',x:-1.3,label:'HC-SR04 distance sensor'},
        {id:'buz',type:'buzzer',x:1.4,label:'Buzzer'},
        {id:'led',type:'led',x:2.6,color:'#ff2a2a',label:'Warning LED'} ],
      wires:[
        ['t:hc.VCC','r:5v','red'], ['t:hc.TRIG','p:D9','orange'], ['t:hc.ECHO','p:D10','teal'], ['t:hc.GND','r:gnd','black'],
        ['t:buz.+','p:D8','pink'], ['t:buz.-','r:gnd','black'],
        ['t:led.+','p:D13','cyan',1], ['t:led.-','r:gnd','black'] ],
      rows:[
        ['HC-SR04 VCC','5V (red rail)','red','Sensor power'],
        ['HC-SR04 TRIG','D9','orange','Sends the sound pulse'],
        ['HC-SR04 ECHO','D10','teal','Hears the echo come back'],
        ['HC-SR04 GND','GND (blue rail)','black',''],
        ['Buzzer +','D8','pink','Beeps when something is close'],
        ['Buzzer −','GND (blue rail)','black',''],
        ['Warning LED + (long leg)','D13 through 220Ω','cyan','Lights up when close'],
        ['LED − (short leg)','GND (blue rail)','black',''] ],
      tips:['The sensor reads about 2–400 cm. Aim the two silver eyes at what you want to measure.',
        'The buzzer and LED are optional — they turn the sensor into a reversing alarm.'] },

    /* ar10 — Servo control with a knob: servo SIG D9, pot wiper A0 (sketches/servo, knobservo) */
    ar10: { name:'Servo motor control', idea:'SG90 servo + knob · Motors',
      parts:['SG90 servo','Knob (potentiometer)'],
      comps:[
        {id:'pot',type:'pot',x:-2.0,label:'Knob (potentiometer)'},
        {id:'servo',type:'servo',x:4.3,z:-5.6,table:1,label:'Servo motor'} ],
      wires:[
        ['t:pot.L','r:5v','red'], ['t:pot.W','p:A0','purple'], ['t:pot.R','r:gnd','black'],
        ['t:servo.SIG','p:D9','orange'], ['t:servo.V','r:5v','red'], ['t:servo.G','r:gnd','brown'] ],
      rows:[
        ['Knob left leg','5V (red rail)','red','Power'],
        ['Knob middle leg','A0','purple','Reads how far the knob is turned'],
        ['Knob right leg','GND (blue rail)','black',''],
        ['Servo orange wire','D9','orange','Turns the arm to the angle you pick'],
        ['Servo red wire','5V (red rail)','red','Servo power'],
        ['Servo brown wire','GND (blue rail)','brown',''] ],
      tips:['One SG90 on USB power is fine. If the board resets when the servo moves, use a power bank.',
        'Turn the knob and the servo arm follows — that is analogRead() mapped to an angle.'] },

    /* ar3 — Fade an LED: LED on D9 PWM (circuit-lab/sketches/fade) */
    ar3: { name:'Fade an LED', idea:'PWM · Brightness',
      parts:['LED','220Ω resistor'],
      comps:[ {id:'led',type:'led',x:0,color:'#ff8a1e',label:'LED'} ],
      wires:[ ['t:led.+','p:D9','orange',1], ['t:led.-','r:gnd','black'] ],
      rows:[
        ['LED + (long leg)','D9 (PWM ~) through 220Ω','orange','Fades bright ↔ dim'],
        ['LED − (short leg)','GND (blue rail)','black',''] ],
      tips:['Use a pin with a ~ (like 9). Those pins can do PWM with analogWrite().',
        'analogWrite(9, 0–255) sets the brightness; loop it up and down to fade.'] },

    /* ar7 — Morse code blinker: LED on D13 (circuit-lab/sketches/blink) */
    ar7: { name:'Morse code blinker', idea:'Timing · Encryption',
      parts:['LED','220Ω resistor','Push button (optional)'],
      comps:[ {id:'led',type:'led',x:0,color:'#ffd600',label:'Signal LED'} ],
      wires:[ ['t:led.+','p:D13','cyan',1], ['t:led.-','r:gnd','black'] ],
      rows:[
        ['LED + (long leg)','D13 through 220Ω','cyan','Blinks the message'],
        ['LED − (short leg)','GND (blue rail)','black',''] ],
      tips:['Short blink = dot, long blink = dash. A short gap splits letters.',
        'Print a Morse chart at the station and decode by watching the light.'] },

    /* ar4 — RGB colour mixer: RGB LED R/G/B on D9/D10/D11, 3 pots on A0/A1/A2 (sketches/rgb) */
    ar4: { name:'RGB LED colour mixer', idea:'RGB LED + 3 knobs · Colour',
      view:{ x:-0.4, z:-5.3, zoom:1.2 },
      parts:['RGB LED','3 knobs (potentiometers)','3 × 220Ω resistor'],
      comps:[
        {id:'rgb',type:'rgb',x:1.6,label:'RGB LED'},
        {id:'p1',type:'pot',x:-3.3,label:'Red knob'},
        {id:'p2',type:'pot',x:-2.1,label:'Green knob'},
        {id:'p3',type:'pot',x:-0.9,label:'Blue knob'} ],
      wires:[
        ['t:rgb.R','p:D9','red',1], ['t:rgb.G','p:D10','green',1], ['t:rgb.B','p:D11','blue',1], ['t:rgb.C','r:gnd','black'],
        ['t:p1.L','r:5v','red'], ['t:p1.W','p:A0','orange'], ['t:p1.R','r:gnd','black'],
        ['t:p2.L','r:5v','red'], ['t:p2.W','p:A1','teal'], ['t:p2.R','r:gnd','black'],
        ['t:p3.L','r:5v','red'], ['t:p3.W','p:A2','purple'], ['t:p3.R','r:gnd','black'] ],
      rows:[
        ['RGB red leg','D9 (PWM ~) through 220Ω','red','Red brightness'],
        ['RGB green leg','D10 (PWM ~) through 220Ω','green','Green brightness'],
        ['RGB blue leg','D11 (PWM ~) through 220Ω','blue','Blue brightness'],
        ['RGB longest leg (common −)','GND (blue rail)','black','Shared ground (common-cathode LED)'],
        ['Each knob middle leg','A0 / A1 / A2','orange','Red → A0, green → A1, blue → A2'],
        ['Each knob outer legs','5V and GND','red','One side 5V, the other GND'] ],
      tips:['A common-cathode RGB LED has one long leg for − and three for R, G, B.',
        'Read each knob with analogRead, then analogWrite its colour — mix any colour.'] },

    /* ar11 — Light-activated LED: LDR divider on A0, LED on D13 (sketches/nightlight) */
    ar11: { name:'Light-activated LED', idea:'LDR · Light sensing',
      parts:['Light sensor (LDR)','10kΩ resistor','LED','220Ω resistor'],
      comps:[
        {id:'ldr',type:'ldr',x:-1.7,label:'Light sensor (LDR)'},
        {id:'led',type:'led',x:0.9,color:'#ffd600',label:'LED'} ],
      wires:[
        ['t:ldr.a','r:5v','red'], ['t:ldr.b','p:A0','purple'], ['t:ldr.b','r:gnd','black','10kΩ'],
        ['t:led.+','p:D13','cyan',1], ['t:led.-','r:gnd','black'] ],
      rows:[
        ['LDR one leg','5V (red rail)','red','Power'],
        ['LDR other leg','A0','purple','Voltage changes with light'],
        ['10kΩ resistor','A0 → GND','black','Pull-down — makes a voltage divider'],
        ['LED + (long leg)','D13 through 220Ω','cyan','Turns on in the dark'],
        ['LED − (short leg)','GND (blue rail)','black',''] ],
      tips:['The LDR and the 10kΩ share one hole — that junction goes to A0.',
        'analogRead(A0) is low in the dark → switch the LED on.'] },

    /* ar13 — Basic alarm: PIR D2, buzzer D8, red D13, green D12 (sketches/motion) */
    ar13: { name:'Basic alarm system', idea:'PIR sensor · Security',
      parts:['PIR motion sensor','Buzzer','Red LED','Green LED','2 × 220Ω resistor'],
      comps:[
        {id:'pir',type:'pir',x:-2.1,label:'PIR motion sensor'},
        {id:'buz',type:'buzzer',x:0.2,label:'Buzzer'},
        {id:'rled',type:'led',x:1.4,color:'#ff2a2a',label:'Red LED (alarm)'},
        {id:'gled',type:'led',x:2.5,color:'#22e05a',label:'Green LED (armed)'} ],
      wires:[
        ['t:pir.VCC','r:5v','red'], ['t:pir.OUT','p:D2','yellow'], ['t:pir.GND','r:gnd','black'],
        ['t:buz.+','p:D8','pink'], ['t:buz.-','r:gnd','black'],
        ['t:rled.+','p:D13','cyan',1], ['t:rled.-','r:gnd','black'],
        ['t:gled.+','p:D12','green',1], ['t:gled.-','r:gnd','black'] ],
      rows:[
        ['PIR VCC','5V (red rail)','red','Sensor power'],
        ['PIR OUT','D2','yellow','Goes HIGH when it sees motion'],
        ['PIR GND','GND (blue rail)','black',''],
        ['Buzzer +','D8','pink','Alarm sound'],
        ['Buzzer −','GND (blue rail)','black',''],
        ['Red LED + (long leg)','D13 through 220Ω','cyan','Alarm light'],
        ['Green LED + (long leg)','D12 through 220Ω','green','Armed / all clear'],
        ['Both LEDs − (short legs)','GND (blue rail)','black',''] ],
      tips:['After power-up the PIR needs 30–60 seconds to settle before it stops false alarms.',
        'The two orange knobs on the PIR set how sensitive it is and how long it stays triggered.'] },

    /* ar5 — Capacitive touch: TTP223 SIG on D2, LED on D13 */
    ar5: { name:'Capacitive touch sensor', idea:'TTP223 touch · Inputs',
      parts:['Touch sensor (TTP223)','LED','220Ω resistor'],
      comps:[
        {id:'touch',type:'module',x:-1.7,label:'Touch sensor (TTP223)'},
        {id:'led',type:'led',x:0.9,color:'#ff2a2a',label:'LED'} ],
      wires:[
        ['t:touch.V','r:5v','red'],['t:touch.G','r:gnd','black'],['t:touch.S','p:D2','yellow'],
        ['t:led.+','p:D8','cyan',1],['t:led.-','r:gnd','black'] ],
      rows:[
        ['Touch VCC','5V (red rail)','red','Power'],
        ['Touch GND','GND (blue rail)','black',''],
        ['Touch SIG','D2','yellow','Goes HIGH when you touch the pad'],
        ['LED + (long leg)','D8 through 220Ω','cyan','Turns on at a touch'],
        ['LED − (short leg)','GND (blue rail)','black',''] ],
      tips:['The TTP223 pad still works through paper or thin plastic.',
        'It behaves like a button with no moving parts — touch = HIGH.'] },

    /* ar8 — Temperature logger: DHT11 DATA on D2 */
    ar8: { name:'Temperature logger', idea:'DHT11 · Sensing',
      parts:['DHT11 sensor'],
      comps:[ {id:'dht',type:'dht',x:0,label:'DHT11 sensor'} ],
      wires:[ ['t:dht.V','r:5v','red'],['t:dht.DATA','p:D2','yellow'],['t:dht.G','r:gnd','black'] ],
      rows:[
        ['DHT11 + (VCC)','5V (red rail)','red','Power'],
        ['DHT11 OUT (DATA)','D2','yellow','Temperature + humidity data'],
        ['DHT11 − (GND)','GND (blue rail)','black',''] ],
      tips:['The 3-pin DHT11 module needs no extra resistor.',
        'Open the Serial Monitor to watch the temperature log.'] },

    /* ar12 — Digital dice: 7 pip LEDs on D3..D9, button on D2 */
    ar12: { name:'Digital dice', idea:'7 LEDs + button · Random',
      view:{ x:0, z:-5.4, zoom:1.3 },
      parts:['7 LEDs','7 × 220Ω resistor','Push button'],
      comps:[
        {id:'btn',type:'button',x:-3.4,cap:'#f2c200',label:'Roll button'},
        {id:'l0',type:'led',x:-2.4,color:'#ff2a2a',label:'Pip 1'},
        {id:'l1',type:'led',x:-1.6,color:'#ff2a2a',label:'Pip 2'},
        {id:'l2',type:'led',x:-0.8,color:'#ff2a2a',label:'Pip 3'},
        {id:'l3',type:'led',x:0,color:'#ff2a2a',label:'Pip 4'},
        {id:'l4',type:'led',x:0.8,color:'#ff2a2a',label:'Pip 5'},
        {id:'l5',type:'led',x:1.6,color:'#ff2a2a',label:'Pip 6'},
        {id:'l6',type:'led',x:2.4,color:'#ff2a2a',label:'Pip 7'} ],
      wires:[
        ['t:btn.a','p:D2','yellow'],['t:btn.b','r:gnd','black'],
        ['t:l0.+','p:D3','cyan',1],['t:l0.-','r:gnd','black'],
        ['t:l1.+','p:D4','blue',1],['t:l1.-','r:gnd','black'],
        ['t:l2.+','p:D5','green',1],['t:l2.-','r:gnd','black'],
        ['t:l3.+','p:D6','orange',1],['t:l3.-','r:gnd','black'],
        ['t:l4.+','p:D7','purple',1],['t:l4.-','r:gnd','black'],
        ['t:l5.+','p:D8','pink',1],['t:l5.-','r:gnd','black'],
        ['t:l6.+','p:D9','teal',1],['t:l6.-','r:gnd','black'] ],
      rows:[
        ['Roll button (one leg)','D2','yellow','Press to roll'],
        ['Button (opposite corner)','GND (blue rail)','black','INPUT_PULLUP, no resistor'],
        ['7 pip LEDs + (long legs)','D3, D4, D5, D6, D7, D8, D9','cyan','Each through its own 220Ω'],
        ['All LEDs − (short legs)','GND (blue rail)','black','Shared ground'] ],
      tips:['The 7 pips make the dice faces 1–6. The code lights the right pips for the rolled number.',
        'randomSeed(analogRead(A0)) keeps the rolls from repeating.'] },

    /* ar15 — Simon Says: 4 LEDs D2..D5, 4 buttons D8..D11, buzzer D6 */
    ar15: { name:'Simon Says game', idea:'4 LEDs + 4 buttons · Memory',
      view:{ x:0.4, z:-5.4, zoom:1.3 },
      parts:['4 LEDs (R/G/Y/B)','4 push buttons','Buzzer','4 × 220Ω resistor','4 × 10kΩ resistor (button pull-downs)'],
      comps:[
        {id:'lr',type:'led',x:-3.0,color:'#ff2a2a',label:'Red LED'},
        {id:'lg',type:'led',x:-2.2,color:'#22e05a',label:'Green LED'},
        {id:'ly',type:'led',x:-1.4,color:'#ffd600',label:'Yellow LED'},
        {id:'lb',type:'led',x:-0.6,color:'#2e7dff',label:'Blue LED'},
        {id:'br',type:'button',x:0.4,cap:'#e53935',label:'Red button'},
        {id:'bg',type:'button',x:1.2,cap:'#43a047',label:'Green button'},
        {id:'by',type:'button',x:2.0,cap:'#f2c200',label:'Yellow button'},
        {id:'bb',type:'button',x:2.8,cap:'#1e88e5',label:'Blue button'},
        {id:'buz',type:'buzzer',x:3.8,label:'Buzzer'} ],
      wires:[
        ['t:lr.+','p:D2','cyan',1],['t:lr.-','r:gnd','black'],
        ['t:lg.+','p:D3','green',1],['t:lg.-','r:gnd','black'],
        ['t:ly.+','p:D4','orange',1],['t:ly.-','r:gnd','black'],
        ['t:lb.+','p:D5','blue',1],['t:lb.-','r:gnd','black'],
        ['t:br.a','p:D8','pink'],['t:br.a','r:gnd','black','10kΩ'],['t:br.b','r:5v','red'],
        ['t:bg.a','p:D9','teal'],['t:bg.a','r:gnd','black','10kΩ'],['t:bg.b','r:5v','red'],
        ['t:by.a','p:D10','purple'],['t:by.a','r:gnd','black','10kΩ'],['t:by.b','r:5v','red'],
        ['t:bb.a','p:D11','orange'],['t:bb.a','r:gnd','black','10kΩ'],['t:bb.b','r:5v','red'],
        ['t:buz.+','p:D6','pink'],['t:buz.-','r:gnd','black'] ],
      rows:[
        ['4 LEDs + (long legs)','D2, D3, D4, D5','cyan','Red/Green/Yellow/Blue, each via 220Ω'],
        ['4 buttons — signal leg','D8, D9, D10, D11','pink','One per colour; a press sends HIGH'],
        ['Same signal leg','GND through 10kΩ','black','Pull-down holds the pin LOW until pressed'],
        ['4 buttons — other leg','5V (red rail)','red','A press connects the pin to 5V'],
        ['LED − (short legs)','GND (blue rail)','black','Shared ground'],
        ['Buzzer +','D6','pink','Plays each colour’s note'],
        ['Buzzer −','GND (blue rail)','black',''] ],
      tips:['Pair each button under its LED so players press the matching colour.',
        'Each button needs a 10kΩ pull-down to GND so its pin reads LOW until pressed — the code reads a press as HIGH.',
        'Each colour gets its own note, so the pattern is a little tune.'] },

    /* ar21 — Robot arm basics: 4 servos (D9/D10/D11/D6) + 4 knobs (A0..A3) + battery */
    ar21: { name:'Robot arm basics', idea:'4 servos + 4 knobs · Motors',
      view:{ x:2.4, z:-5.9, zoom:1.6 },
      parts:['4 servo motors','4 knobs (potentiometers)','Battery for servos'],
      comps:[
        {id:'p1',type:'pot',x:-3.2,label:'Base knob'},
        {id:'p2',type:'pot',x:-2.0,label:'Shoulder knob'},
        {id:'p3',type:'pot',x:-0.8,label:'Elbow knob'},
        {id:'p4',type:'pot',x:0.4,label:'Claw knob'},
        {id:'s1',type:'servo',x:1.9,z:-8.1,table:1,label:'Base servo'},
        {id:'s2',type:'servo',x:3.9,z:-8.1,table:1,label:'Shoulder servo'},
        {id:'s3',type:'servo',x:5.9,z:-8.1,table:1,label:'Elbow servo'},
        {id:'s4',type:'servo',x:7.9,z:-8.1,table:1,label:'Claw servo'},
        {id:'bat',type:'battery',x:9.9,z:-6.6,table:1,rot:-0.5,label:'Battery (5–6V)'} ],
      wires:[
        ['t:p1.L','r:5v','red'],['t:p1.W','p:A0','orange'],['t:p1.R','r:gnd','black'],
        ['t:p2.L','r:5v','red'],['t:p2.W','p:A1','teal'],['t:p2.R','r:gnd','black'],
        ['t:p3.L','r:5v','red'],['t:p3.W','p:A2','purple'],['t:p3.R','r:gnd','black'],
        ['t:p4.L','r:5v','red'],['t:p4.W','p:A3','pink'],['t:p4.R','r:gnd','black'],
        ['t:s1.SIG','p:D3','orange'],['t:s2.SIG','p:D5','teal'],['t:s3.SIG','p:D6','purple'],['t:s4.SIG','p:D9','pink'],
        ['t:s1.V','t:bat.+','red'],['t:s2.V','t:bat.+','red'],['t:s3.V','t:bat.+','red'],['t:s4.V','t:bat.+','red'],
        ['t:s1.G','t:bat.-','brown'],['t:s2.G','t:bat.-','brown'],['t:s3.G','t:bat.-','brown'],['t:s4.G','t:bat.-','brown'],
        ['t:bat.-','r:gnd','black'] ],
      rows:[
        ['4 knob middle legs','A0, A1, A2, A3','orange','One knob per joint'],
        ['Knob outer legs','5V and GND','red','One side 5V, the other GND'],
        ['Servo signals','D3, D5, D6, D9','purple','Base / shoulder / elbow / claw'],
        ['Every servo +V','Battery + (5–6V)','red','Servos run on their own supply'],
        ['Every servo GND','Battery −','brown','Servo ground'],
        ['Battery −','Arduino GND (blue rail)','black','Common ground — essential'] ],
      tips:['Four joints = four knobs and four servos. Power the servos from a battery, not USB.',
        'Join the battery − to the Arduino GND so they share a ground.'] },

    /* ar19 — Weather station: DHT11 on D2, I2C LCD on A4(SDA)/A5(SCL) */
    ar19: { name:'Weather station', idea:'DHT11 + I2C LCD · Display',
      view:{ x:1.2, z:-5.6, zoom:1.35 },
      parts:['DHT11 sensor','I2C LCD screen'],
      comps:[
        {id:'dht',type:'dht',x:-1.8,label:'DHT11 sensor'},
        {id:'lcd',type:'lcd',x:4.0,z:-6.6,table:1,label:'LCD screen (I2C)'} ],
      wires:[
        ['t:dht.V','r:5v','red'],['t:dht.DATA','p:D2','yellow'],['t:dht.G','r:gnd','black'],
        ['t:lcd.V','r:5v','red'],['t:lcd.G','r:gnd','black'],['t:lcd.SDA','p:A4','blue'],['t:lcd.SCL','p:A5','green'] ],
      rows:[
        ['DHT11 OUT (DATA)','D2','yellow','Temperature + humidity'],
        ['DHT11 + / −','5V / GND','red','Sensor power'],
        ['LCD SDA','A4','blue','I2C data'],
        ['LCD SCL','A5','green','I2C clock'],
        ['LCD VCC / GND','5V / GND','red','Screen power'] ],
      tips:['An I2C LCD needs only 4 wires — SDA and SCL are the two data lines on A4/A5.',
        'Read the DHT11, then print the numbers to the LCD each few seconds.'] },

    /* ar14 — Fan control: TMP36 on A0, relay IN on D7 switches a 12V fan, LED on D6 */
    ar14: { name:'Fan control', idea:'Temp sensor + relay · Automation',
      view:{ x:2.6, z:-5.9, zoom:1.5 },
      parts:['TMP36 temperature sensor','Relay module','12V fan','12V power','LED','220Ω resistor'],
      comps:[
        {id:'tmp',type:'tmp36',x:-1.9,label:'TMP36 temp sensor'},
        {id:'led',type:'led',x:-0.3,color:'#ff2a2a',label:'Status LED'},
        {id:'relay',type:'relay',x:3.2,z:-6.6,table:1,label:'Relay module'},
        {id:'fan',type:'dcmotor',x:6.0,z:-7.2,table:1,rot:0.3,label:'12V fan'},
        {id:'psu',type:'battery',x:8.4,z:-6.4,table:1,rot:-0.5,label:'12V power'} ],
      wires:[
        ['t:tmp.+','r:5v','red'],['t:tmp.OUT','p:A0','purple'],['t:tmp.-','r:gnd','black'],
        ['t:relay.S','p:D7','orange'],['t:relay.V','r:5v','red'],['t:relay.G','r:gnd','black'],
        ['t:psu.+','t:relay.COM','red'],['t:relay.NO','t:fan.1','red'],['t:fan.2','t:psu.-','black'],
        ['t:led.+','p:D6','cyan',1],['t:led.-','r:gnd','black'] ],
      rows:[
        ['TMP36 middle pin (OUT)','A0','purple','Reads the temperature'],
        ['TMP36 + / −','5V / GND','red','Sensor power'],
        ['Relay IN','D7','orange','Arduino turns the fan on/off'],
        ['Relay VCC / GND','5V / GND','red','Relay coil power'],
        ['Relay COM ← 12V +','12V power +','red','Switched side — NOT the Arduino'],
        ['Relay NO → fan +','12V fan','red','Fan gets 12V only when the relay clicks'],
        ['Fan −','12V power −','black',''],
        ['Status LED +','D6 through 220Ω','cyan','Shows when the fan is on'] ],
      tips:['The relay keeps the 12V fan circuit separate from the 5V Arduino — that is why a fan needs one.',
        'Read TMP36 on A0; above a set temperature, switch D7 HIGH to click the relay.'] },

    /* ar16 — Line-following robot: L298N drive + 2 IR line sensors + 2 motors + battery */
    ar16: { name:'Line-following robot', idea:'L298N + 2 IR sensors · Robotics',
      view:{ x:2.8, z:-6.0, zoom:1.6 },
      parts:['Motor driver (L298N)','2 × IR line sensor','2 × DC motor','AA battery pack'],
      comps:[
        {id:'irL',type:'module',x:-2.7,label:'Left line sensor'},
        {id:'irR',type:'module',x:-1.2,label:'Right line sensor'},
        {id:'drv',type:'l298n',x:1.9,z:-6.9,table:1,label:'Motor driver (L298N)'},
        {id:'ml',type:'dcmotor',x:5.3,z:-7.9,table:1,label:'Left motor'},
        {id:'mr',type:'dcmotor',x:5.3,z:-5.9,table:1,label:'Right motor'},
        {id:'bat',type:'battery',x:8.1,z:-6.9,table:1,rot:-0.5,label:'AA battery pack'} ],
      wires:[
        ['t:irL.V','r:5v','red'],['t:irL.G','r:gnd','black'],['t:irL.S','p:D2','yellow'],
        ['t:irR.V','r:5v','red'],['t:irR.G','r:gnd','black'],['t:irR.S','p:D3','orange'],
        ['t:drv.ENA','p:D5','green'],['t:drv.IN1','p:D8','blue'],['t:drv.IN2','p:D9','teal'],
        ['t:drv.IN3','p:D10','purple'],['t:drv.IN4','p:D11','pink'],['t:drv.ENB','p:D6','cyan'],
        ['t:drv.GND','r:gnd','black'],
        ['t:bat.+','t:drv.V12','red'],['t:bat.-','t:drv.GND','brown'],
        ['t:drv.OUT1','t:ml.1','red'],['t:drv.OUT2','t:ml.2','black'],
        ['t:drv.OUT3','t:mr.1','red'],['t:drv.OUT4','t:mr.2','black'] ],
      rows:[
        ['Left IR sensor OUT','D2','yellow','Sees the line on the left'],
        ['Right IR sensor OUT','D3','orange','Sees the line on the right'],
        ['IR VCC / GND','5V / GND','red','Sensor power'],
        ['L298N ENA','D5','green','Left motor speed (PWM)'],
        ['L298N IN1 / IN2','D8 / D9','blue','Left motor direction'],
        ['L298N IN3 / IN4','D10 / D11','purple','Right motor direction'],
        ['L298N ENB','D6','cyan','Right motor speed (PWM)'],
        ['L298N GND','Arduino GND','black','Shared ground — essential'],
        ['Battery + / −','L298N 12V / GND','red','Motors run on the battery, not the Arduino'],
        ['OUT1/OUT2 · OUT3/OUT4','Left · right motor','red','The two wheels'] ],
      tips:['Two IR sensors watch the floor: when one sees the dark line, that wheel slows so the robot steers back onto it.',
        'The L298N GND must join the Arduino GND, or the motor signals have no shared reference.',
        'Give the motors their own AA pack on 12V/GND — the USB 5V can’t drive them.'] },

    /* ar18 — Obstacle-avoiding robot: L298N drive + servo-swept HC-SR04 + 2 motors + battery */
    ar18: { name:'Obstacle-avoiding robot', idea:'Ultrasonic + servo + L298N · Robotics',
      view:{ x:2.8, z:-6.0, zoom:1.6 },
      parts:['Motor driver (L298N)','HC-SR04 ultrasonic','Servo (looks around)','2 × DC motor','Battery pack'],
      comps:[
        {id:'srv',type:'servo',x:-2.6,label:'Servo (looks around)'},
        {id:'us',type:'hcsr04',x:-0.7,label:'Ultrasonic sensor'},
        {id:'drv',type:'l298n',x:2.1,z:-6.9,table:1,label:'Motor driver (L298N)'},
        {id:'ml',type:'dcmotor',x:5.4,z:-7.9,table:1,label:'Left motor'},
        {id:'mr',type:'dcmotor',x:5.4,z:-5.9,table:1,label:'Right motor'},
        {id:'bat',type:'battery',x:8.2,z:-6.9,table:1,rot:-0.5,label:'Battery pack'} ],
      wires:[
        ['t:srv.SIG','p:D3','orange'],['t:srv.V','r:5v','red'],['t:srv.G','r:gnd','brown'],
        ['t:us.VCC','r:5v','red'],['t:us.TRIG','p:D12','yellow'],['t:us.ECHO','p:D13','green'],['t:us.GND','r:gnd','black'],
        ['t:drv.IN1','p:D8','blue'],['t:drv.IN2','p:D9','teal'],['t:drv.IN3','p:D10','purple'],['t:drv.IN4','p:D11','pink'],
        ['t:drv.ENA','p:D5','green'],['t:drv.ENB','p:D6','cyan'],
        ['t:drv.GND','r:gnd','black'],
        ['t:bat.+','t:drv.V12','red'],['t:bat.-','t:drv.GND','brown'],
        ['t:drv.OUT1','t:ml.1','red'],['t:drv.OUT2','t:ml.2','black'],
        ['t:drv.OUT3','t:mr.1','red'],['t:drv.OUT4','t:mr.2','black'] ],
      rows:[
        ['Servo signal','D3','orange','Turns the sensor left and right'],
        ['Servo + / −','5V / GND','red','Servo power'],
        ['HC-SR04 Trig','D12','yellow','Sends the ping'],
        ['HC-SR04 Echo','D13','green','Times the echo coming back'],
        ['HC-SR04 VCC / GND','5V / GND','red','Sensor power'],
        ['L298N IN1–IN4','D8–D11','blue','Both motors’ direction'],
        ['L298N ENA / ENB','D5 / D6','green','Motor speeds (PWM)'],
        ['L298N GND','Arduino GND','black','Shared ground — essential'],
        ['Battery + / −','L298N 12V / GND','red','Motor power — never the 5V pin'],
        ['OUT1/OUT2 · OUT3/OUT4','Left · right motor','red','The two wheels'] ],
      tips:['The servo sweeps the ultrasonic sensor so the robot can “look” left and right before choosing where to turn.',
        'Trig pings on D12; Echo on D13 times how long it takes to bounce back — that is the distance.',
        'Join every ground — battery, L298N and Arduino — or the robot behaves strangely.'] },

    /* ar20 — Voice / gesture robot: L298N drive + 2 motors + battery, driven from a laptop over USB */
    ar20: { name:'Voice / gesture robot', idea:'L298N + Teachable Machine · AI robotics',
      view:{ x:0.6, z:-5.4, zoom:1.85 },
      parts:['Motor driver (L298N)','2 × DC motor','Battery pack','Laptop (Teachable Machine)'],
      comps:[
        {id:'drv',type:'l298n',x:1.6,z:-6.9,table:1,label:'Motor driver (L298N)'},
        {id:'ml',type:'dcmotor',x:4.8,z:-7.8,table:1,label:'Left motor'},
        {id:'mr',type:'dcmotor',x:4.8,z:-5.9,table:1,label:'Right motor'},
        {id:'bat',type:'battery',x:7.4,z:-6.9,table:1,rot:-0.5,label:'Battery pack'},
        {id:'lap',type:'laptop',x:-6.2,z:-1.3,table:1,rot:0.6,label:'Laptop (Teachable Machine)'} ],
      wires:[
        ['t:drv.ENA','p:D5','green'],['t:drv.IN1','p:D8','blue'],['t:drv.IN2','p:D9','teal'],
        ['t:drv.ENB','p:D6','cyan'],['t:drv.IN3','p:D10','purple'],['t:drv.IN4','p:D11','pink'],
        ['t:drv.GND','r:gnd','black'],
        ['t:bat.+','t:drv.V12','red'],['t:bat.-','t:drv.GND','brown'],
        ['t:drv.OUT1','t:ml.1','red'],['t:drv.OUT2','t:ml.2','black'],
        ['t:drv.OUT3','t:mr.1','red'],['t:drv.OUT4','t:mr.2','black'],
        ['usb','t:lap.usb','gray'] ],
      rows:[
        ['L298N ENA / ENB','D5 / D6','green','Motor speeds (PWM)'],
        ['L298N IN1 / IN2','D8 / D9','blue','Left motor direction'],
        ['L298N IN3 / IN4','D10 / D11','purple','Right motor direction'],
        ['L298N GND','Arduino GND','black','Shared ground — essential'],
        ['Battery + / −','L298N 12V / GND','red','Motor power — never the 5V pin'],
        ['OUT1/OUT2 · OUT3/OUT4','Left · right motor','red','The two wheels'],
        ['Laptop → Arduino','USB cable','gray','Teachable Machine sends the commands'] ],
      tips:['Train gestures or voice in Teachable Machine (Chrome), then it sends “left / right / stop” to the Arduino over USB.',
        'Close the Arduino Serial Monitor before connecting Chrome — only one program can hold the USB port.',
        'The robot is just the L298N, two motors and a battery; the AI lives on the laptop.'] },

    /* ar17 — Mini smart city: 6 LEDs + LDR + HC-SR04 + parallel LCD + contrast knob */
    ar17: { name:'Mini smart city', idea:'6 LEDs + sensors + LCD · Systems',
      view:{ x:0.2, z:-5.7, zoom:1.75 },
      parts:['6 LEDs + 220Ω each','Light sensor (LDR) + 10kΩ','HC-SR04 ultrasonic','16×2 LCD','Contrast knob'],
      comps:[
        {id:'tR',type:'led',x:-3.0,color:'#ff2a2a',label:'Traffic red'},
        {id:'tY',type:'led',x:-2.3,color:'#ffd21e',label:'Traffic yellow'},
        {id:'tG',type:'led',x:-1.6,color:'#49d04a',label:'Traffic green'},
        {id:'st',type:'led',x:-0.6,color:'#fff6cc',label:'Street light'},
        {id:'pF',type:'led',x:0.4,color:'#49d04a',label:'Parking free'},
        {id:'pU',type:'led',x:1.1,color:'#ff2a2a',label:'Parking full'},
        {id:'ldr',type:'ldr',x:2.2,label:'Light sensor'},
        {id:'us',type:'hcsr04',x:-1.8,z:-7.3,table:1,label:'Ultrasonic sensor'},
        {id:'lcd',type:'lcd',mode:'parallel',line1:'SMART CITY',line2:'Parking: FREE',x:2.2,z:-7.4,table:1,label:'LCD screen'},
        {id:'pot',type:'pot',x:4.4,z:-6.5,table:1,label:'Contrast knob'} ],
      wires:[
        ['t:tR.+','p:D13','red',1],['t:tR.-','r:gnd','black'],
        ['t:tY.+','p:D12','yellow',1],['t:tY.-','r:gnd','black'],
        ['t:tG.+','p:D11','green',1],['t:tG.-','r:gnd','black'],
        ['t:st.+','p:D10','orange',1],['t:st.-','r:gnd','black'],
        ['t:pF.+','p:D7','teal',1],['t:pF.-','r:gnd','black'],
        ['t:pU.+','p:D6','pink',1],['t:pU.-','r:gnd','black'],
        ['t:ldr.a','r:5v','red'],['t:ldr.b','p:A0','purple'],['t:ldr.b','r:gnd','black','10kΩ'],
        ['t:us.VCC','r:5v','red'],['t:us.TRIG','p:D9','yellow'],['t:us.ECHO','p:D8','green'],['t:us.GND','r:gnd','black'],
        ['t:lcd.V','r:5v','red'],['t:lcd.G','r:gnd','black'],
        ['t:lcd.RS','p:D2','blue'],['t:lcd.EN','p:D3','cyan'],
        ['t:lcd.D4','p:D4','teal'],['t:lcd.D5','p:D5','green'],['t:lcd.D6','p:A1','orange'],['t:lcd.D7','p:A2','purple'],
        ['t:pot.L','r:5v','red'],['t:pot.R','r:gnd','black'],['t:pot.W','t:lcd.VO','brown'] ],
      rows:[
        ['Traffic red / yellow / green','D13 / D12 / D11','red','Each LED via a 220Ω to GND'],
        ['Street light LED','D10','orange','Comes on when the LDR reads dark'],
        ['Parking LEDs free / full','D7 / D6','teal','Show if a space is open'],
        ['LDR divider','A0','purple','With a 10kΩ to GND — reads brightness'],
        ['HC-SR04 Trig / Echo','D9 / D8','yellow','Senses a car at the barrier'],
        ['LCD RS / EN','D2 / D3','blue','Control lines'],
        ['LCD D4 / D5 / D6 / D7','D4 / D5 / A1 / A2','teal','The 4 data lines'],
        ['LCD VCC / GND','5V / GND','red','Screen power'],
        ['Contrast knob wiper','LCD VO','brown','Turn it until the text appears'] ],
      tips:['A model city runs many things at once: traffic lights cycling, a street light that reacts to the LDR, and parking LEDs.',
        'This LCD is wired the parallel way — RS and EN are control, D4–D7 carry the characters; the knob sets contrast.',
        'So many wires share the GND rail — add them one at a time and tick each off the table below.'] },

    /* ---- PREMIUM: Robot Arm & Claw, session 1 (assets/wiring/robot-arm-claw-1.svg) ---- */
    'robot-arm-claw-1': { name:'Robot Arm & Claw — build & wire', idea:'3 servos + joystick · external power',
      view:{ x:2.4, z:-5.9, zoom:1.55 },
      parts:['3 × SG90 servo','Joystick module','4×AA battery pack (5–6V)','1000µF capacitor'],
      comps:[
        {id:'js',type:'joystick',x:-1.9,label:'Joystick'},
        {id:'sB',type:'servo',x:1.9,z:-8.1,table:1,label:'Base servo'},
        {id:'sS',type:'servo',x:3.9,z:-8.1,table:1,label:'Shoulder servo'},
        {id:'sE',type:'servo',x:5.9,z:-8.1,table:1,label:'Elbow servo'},
        {id:'bat',type:'battery',x:7.9,z:-6.6,table:1,rot:-0.5,label:'4×AA ≈ 5–6V'} ],
      wires:[
        ['t:js.VRx','p:A0','purple'],['t:js.VRy','p:A1','blue'],['t:js.V','r:5v','red'],['t:js.G','r:gnd','black'],
        ['t:sB.SIG','p:D9','orange'],['t:sS.SIG','p:D10','teal'],['t:sE.SIG','p:D11','green'],
        ['t:sB.V','t:bat.+','red'],['t:sS.V','t:bat.+','red'],['t:sE.V','t:bat.+','red'],
        ['t:sB.G','t:bat.-','brown'],['t:sS.G','t:bat.-','brown'],['t:sE.G','t:bat.-','brown'],
        ['t:bat.-','r:gnd','black'] ],
      rows:[
        ['Joystick VRx','A0','purple','Left/right → base servo'],
        ['Joystick VRy','A1','blue','Up/down → shoulder servo'],
        ['Joystick +5V','5V (red rail)','red','Joystick power, from the Arduino'],
        ['Joystick GND','GND (blue rail)','black',''],
        ['Base servo signal','D9','orange','Turns the base'],
        ['Shoulder servo signal','D10','teal','Raises and lowers the arm'],
        ['Elbow servo signal','D11','green','Bends the elbow / claw'],
        ['Every servo +V','Battery + (5–6V)','red','Servos run on their OWN supply, not the Arduino'],
        ['Every servo GND','Battery −','brown','Servo ground'],
        ['Battery −','Arduino GND (blue rail)','black','Common ground — this link is essential'] ],
      tips:['Servos pull too much current for the Arduino’s 5V. Power them from 4×AA (5–6V), never the USB 5V.',
        'Join the battery − to the Arduino GND so they share a ground, or the servos jitter.',
        'A 1000µF capacitor across the battery rails smooths the current spikes when the servos move.'] },

    /* ---- PREMIUM: Smart Home Builder, session 1 — Smart lighting (assets/wiring/smart-home-builder-1.svg) ---- */
    'smart-home-builder-1': { name:'Smart Home — Smart lighting', idea:'LDR + relay + PIR · Automation',
      view:{ x:1.4, z:-5.9, zoom:1.6 },
      parts:['Light sensor (LDR)','10kΩ resistor','Relay module','Room light LED','PIR motion sensor','Hallway LED','220Ω resistor'],
      comps:[
        {id:'ldr',type:'ldr',x:-3.0,label:'Light sensor (LDR)'},
        {id:'pir',type:'pir',x:-1.5,label:'PIR motion sensor'},
        {id:'hled',type:'led',x:0.4,color:'#ffd600',label:'Hallway LED'},
        {id:'rled',type:'led',x:1.4,color:'#fff3b0',label:'Room light'},
        {id:'rel',type:'relay',x:3.6,z:-7.0,table:1,label:'Relay (room light)'} ],
      wires:[
        ['t:ldr.a','r:5v','red'],['t:ldr.b','p:A0','purple'],['t:ldr.b','r:gnd','black','10kΩ'],
        ['t:pir.VCC','r:5v','red'],['t:pir.OUT','p:D2','yellow'],['t:pir.GND','r:gnd','black'],
        ['t:hled.+','p:D8','orange',1],['t:hled.-','r:gnd','black'],
        ['t:rel.S','p:D7','teal'],['t:rel.V','r:5v','red'],['t:rel.G','r:gnd','black'],
        ['t:rel.COM','r:5v','red'],['t:rel.NO','t:rled.+','red'],['t:rled.-','r:gnd','black'] ],
      rows:[
        ['LDR one leg','5V (red rail)','red','Daylight sensor'],
        ['LDR other leg','A0','purple','With a 10kΩ to GND it makes a voltage divider'],
        ['10kΩ resistor','A0 → GND','black','Pull-down for the LDR'],
        ['PIR VCC','5V (red rail)','red','Motion sensor power'],
        ['PIR OUT','D2','yellow','Goes HIGH when it sees movement'],
        ['PIR GND','GND (blue rail)','black',''],
        ['Hallway LED + (long leg)','D8 through 220Ω','orange','PIR turns this on'],
        ['Hallway LED − (short leg)','GND (blue rail)','black',''],
        ['Relay IN','D7','teal','Switches the room light (this module is ON when IN is LOW)'],
        ['Relay VCC / GND','5V / GND','red','Relay coil power'],
        ['Relay COM ← 5V','5V (red rail)','red','Power for the room light'],
        ['Relay NO → room light +','Room LED','red','The relay switches the room light on/off'],
        ['Room light −','GND (blue rail)','black',''] ],
      tips:['When the LDR reads dark, the code closes the relay and the room light comes on.',
        'This relay module is active-LOW: digitalWrite(D7, LOW) turns it ON.',
        'The PIR lights the hallway LED on its own, so movement is lit even in daytime.'] },

    /* ---- PREMIUM: Smart Home Builder, session 2 — Climate control (assets/wiring/smart-home-builder-2.svg) ---- */
    'smart-home-builder-2': { name:'Smart Home — Climate control', idea:'TMP36 + relay + fan · Automation',
      view:{ x:1.6, z:-5.9, zoom:1.6 },
      parts:['TMP36 temperature sensor','Relay module','DC fan','4×AA battery pack'],
      comps:[
        {id:'tmp',type:'tmp36',x:-1.6,label:'TMP36 temp sensor'},
        {id:'rel',type:'relay',x:2.2,z:-7.0,table:1,label:'Relay (fan)'},
        {id:'fan',type:'dcmotor',x:4.8,z:-7.2,table:1,rot:0.3,label:'Fan (+6V)'},
        {id:'bat',type:'battery',x:7.0,z:-6.5,table:1,rot:-0.5,label:'4×AA fan power'} ],
      wires:[
        ['t:tmp.+','r:5v','red'],['t:tmp.OUT','p:A1','purple'],['t:tmp.-','r:gnd','black'],
        ['t:rel.S','p:D4','teal'],['t:rel.V','r:5v','red'],['t:rel.G','r:gnd','black'],
        ['t:bat.+','t:rel.COM','red'],['t:rel.NO','t:fan.1','red'],['t:fan.2','t:bat.-','black'] ],
      rows:[
        ['TMP36 +V (left leg)','5V (red rail)','red','Sensor power'],
        ['TMP36 Vout (middle leg)','A1','purple','Voltage rises ~10 mV per °C'],
        ['TMP36 GND (right leg)','GND (blue rail)','black',''],
        ['Relay IN','D4','teal','Above 28°C the code turns the fan on'],
        ['Relay VCC / GND','5V / GND','red','Relay coil power'],
        ['Battery +','Relay COM','red','The fan runs on its own battery'],
        ['Relay NO → fan +','Fan','red','The relay closes this to run the fan'],
        ['Fan −','Battery −','black','Fan circuit stays separate from the Arduino'] ],
      tips:['Read the TMP36 on A1; above about 28°C, switch the relay to run the fan.',
        'The fan has its own 4×AA supply — a motor should never draw from the Arduino’s 5V pin.',
        'Use hysteresis (on at 28°C, off at 26°C) so the fan doesn’t flicker around one temperature.'] },

    /* ---- PREMIUM: Smart Home Builder, session 3 — Security (assets/wiring/smart-home-builder-3.svg) ---- */
    'smart-home-builder-3': { name:'Smart Home — Security', idea:'HC-SR04 + buzzer + servo lock · Security',
      view:{ x:1.6, z:-5.9, zoom:1.6 },
      parts:['HC-SR04 sensor','Piezo buzzer','SG90 servo (door bolt)'],
      comps:[
        {id:'hc',type:'hcsr04',x:-1.8,label:'HC-SR04 (door)'},
        {id:'buz',type:'buzzer',x:0.7,label:'Buzzer (alarm)'},
        {id:'srv',type:'servo',x:3.6,z:-6.6,table:1,label:'Servo (door bolt)'} ],
      wires:[
        ['t:hc.VCC','r:5v','red'],['t:hc.TRIG','p:D11','orange'],['t:hc.ECHO','p:D12','teal'],['t:hc.GND','r:gnd','black'],
        ['t:buz.+','p:D3','pink'],['t:buz.-','r:gnd','black'],
        ['t:srv.SIG','p:D9','cyan'],['t:srv.V','r:5v','red'],['t:srv.G','r:gnd','brown'] ],
      rows:[
        ['HC-SR04 VCC','5V (red rail)','red','Door sensor power'],
        ['HC-SR04 TRIG','D11','orange','Sends the ultrasonic ping'],
        ['HC-SR04 ECHO','D12','teal','Hears the echo come back'],
        ['HC-SR04 GND','GND (blue rail)','black',''],
        ['Buzzer +','D3','pink','tone() sounds the alarm when someone is near'],
        ['Buzzer −','GND (blue rail)','black',''],
        ['Servo signal (orange)','D9','cyan','Drives the bolt lock open/closed'],
        ['Servo +5V (red)','5V (red rail)','red','One SG90 can run from the Arduino 5V'],
        ['Servo GND (brown)','GND (blue rail)','brown',''] ],
      tips:['The HC-SR04 watches the doorway; when something is closer than your set distance, sound the buzzer.',
        'The servo is the bolt: write one angle to lock, another to unlock.',
        'A single SG90 is fine on the Arduino’s 5V; add a battery only if you drive several servos.'] },

    /* ---- PREMIUM: Self-Driving Car (assets/wiring/self-driving-car-*.svg) ---- */
    'self-driving-car-1': { name:'Self-Driving Car — make it move', idea:'L298N + 2 motors · Robotics',
      view:{ x:2.6, z:-6.2, zoom:1.8 },
      parts:['Motor driver (L298N)','2 × DC motor','Battery pack (6–9V)'],
      comps:[
        {id:'drv',type:'l298n',x:1.4,z:-7.0,table:1,label:'L298N motor driver'},
        {id:'ml',type:'dcmotor',x:4.8,z:-7.9,table:1,label:'Motor A (left)'},
        {id:'mr',type:'dcmotor',x:4.8,z:-5.9,table:1,label:'Motor B (right)'},
        {id:'bat',type:'battery',x:7.2,z:-6.9,table:1,rot:-0.5,label:'Battery 6–9V'} ],
      wires:[
        ['t:drv.ENA','p:D5','green'],['t:drv.IN1','p:D6','blue'],['t:drv.IN2','p:D7','teal'],
        ['t:drv.IN3','p:D8','purple'],['t:drv.IN4','p:D9','pink'],['t:drv.ENB','p:D10','cyan'],
        ['t:drv.GND','r:gnd','black'],
        ['t:bat.+','t:drv.V12','red'],['t:bat.-','t:drv.GND','brown'],
        ['t:drv.OUT1','t:ml.1','red'],['t:drv.OUT2','t:ml.2','black'],
        ['t:drv.OUT3','t:mr.1','red'],['t:drv.OUT4','t:mr.2','black'] ],
      rows:[
        ['L298N ENA','D5','green','Left motor speed (PWM)'],
        ['L298N IN1 / IN2','D6 / D7','blue','Left motor direction'],
        ['L298N IN3 / IN4','D8 / D9','purple','Right motor direction'],
        ['L298N ENB','D10','cyan','Right motor speed (PWM)'],
        ['L298N +12V','Battery + (6–9V)','red','Motor power — not from the Arduino'],
        ['L298N GND','Battery − and Arduino GND','brown','Shared ground — essential'],
        ['OUT1 / OUT2','Left motor','red','Left wheel'],
        ['OUT3 / OUT4','Right motor','red','Right wheel'] ],
      tips:['The motors run on their own 6–9V battery through the L298N, never the Arduino’s 5V.',
        'Tie the battery −, the L298N GND and the Arduino GND together so they share a ground.',
        'ENA and ENB set speed with analogWrite; IN1–IN4 set each motor’s direction.'] },

    'self-driving-car-2': { name:'Self-Driving Car — follow the line', idea:'2 IR line sensors · Robotics',
      view:{ x:0.4, z:-5.4, zoom:1.4 },
      parts:['2 × IR line sensor'],
      comps:[
        {id:'irL',type:'module',x:-1.6,label:'IR sensor (left)'},
        {id:'irR',type:'module',x:0.8,label:'IR sensor (right)'} ],
      wires:[
        ['t:irL.V','r:5v','red'],['t:irL.G','r:gnd','black'],['t:irL.S','p:A0','purple'],
        ['t:irR.V','r:5v','red'],['t:irR.G','r:gnd','black'],['t:irR.S','p:A1','blue'] ],
      rows:[
        ['Left IR VCC / GND','5V / GND','red','Sensor power'],
        ['Left IR OUT','A0','purple','Low over white, high over black (or the reverse)'],
        ['Right IR VCC / GND','5V / GND','red','Sensor power'],
        ['Right IR OUT','A1','blue','Reads the other side of the line'] ],
      tips:['Black absorbs the infrared and white reflects it — so each sensor “sees” the floor.',
        'If one sensor slips off the line, steer back toward it. That keeps the car on track.',
        'Use the little screw on each sensor to tune it for your floor and lighting.'] },

    'self-driving-car-3': { name:'Self-Driving Car — dodge obstacles', idea:'HC-SR04 distance · Robotics',
      view:{ x:0.2, z:-5.2, zoom:1.35 },
      parts:['HC-SR04 sensor'],
      comps:[ {id:'hc',type:'hcsr04',x:-0.4,label:'HC-SR04 (front)'} ],
      wires:[ ['t:hc.VCC','r:5v','red'],['t:hc.TRIG','p:D11','orange'],['t:hc.ECHO','p:D12','teal'],['t:hc.GND','r:gnd','black'] ],
      rows:[
        ['HC-SR04 VCC','5V (red rail)','red','Sensor power'],
        ['HC-SR04 TRIG','D11','orange','Sends the ultrasonic ping'],
        ['HC-SR04 ECHO','D12','teal','Hears the echo come back'],
        ['HC-SR04 GND','GND (blue rail)','black',''] ],
      tips:['TRIG sends a pulse; time how long ECHO stays HIGH, then distance = time ÷ 58 (in cm).',
        'When something is closer than your limit, stop and turn — then drive on.',
        'Give pulseIn a timeout so the car never freezes when nothing is in range.'] },

    /* ---- PREMIUM: Smart City (assets/wiring/smart-city-*.svg) ---- */
    'smart-city-1': { name:'Smart City — traffic lights', idea:'3 LEDs + crossing buzzer · Systems',
      view:{ x:0, z:-5.4, zoom:1.3 },
      parts:['Red LED','Amber LED','Green LED','Crossing buzzer','3 × 220Ω resistor'],
      comps:[
        {id:'rled',type:'led',x:-2.4,color:'#ff2a2a',label:'Red'},
        {id:'aled',type:'led',x:-1.2,color:'#ffb300',label:'Amber'},
        {id:'gled',type:'led',x:0.0,color:'#22e05a',label:'Green'},
        {id:'buz',type:'buzzer',x:1.6,label:'Walk buzzer'} ],
      wires:[
        ['t:rled.+','p:D2','cyan',1],['t:rled.-','r:gnd','black'],
        ['t:aled.+','p:D3','orange',1],['t:aled.-','r:gnd','black'],
        ['t:gled.+','p:D4','green',1],['t:gled.-','r:gnd','black'],
        ['t:buz.+','p:D5','pink'],['t:buz.-','r:gnd','black'] ],
      rows:[
        ['Red LED + (long leg)','D2 through 220Ω','cyan','Stop'],
        ['Amber LED +','D3 through 220Ω','orange','Get ready'],
        ['Green LED +','D4 through 220Ω','green','Go'],
        ['Walk buzzer +','D5','pink','Beeps for the crossing'],
        ['All − legs','GND (blue rail)','black','Shared ground'] ],
      tips:['Light the LEDs in a timed loop: green, amber, red, then back to green.',
        'The buzzer beeps during the walk phase so people know it is safe to cross.'] },

    'smart-city-2': { name:'Smart City — street lights', idea:'LDR + 4 lamps · Systems',
      view:{ x:0, z:-5.4, zoom:1.35 },
      parts:['Light sensor (LDR)','10kΩ resistor','4 lamp LEDs','4 × 220Ω resistor'],
      comps:[
        {id:'ldr',type:'ldr',x:-3.0,label:'Light sensor (LDR)'},
        {id:'l1',type:'led',x:-1.4,color:'#fff3b0',label:'Lamp 1'},
        {id:'l2',type:'led',x:-0.5,color:'#fff3b0',label:'Lamp 2'},
        {id:'l3',type:'led',x:0.4,color:'#fff3b0',label:'Lamp 3'},
        {id:'l4',type:'led',x:1.3,color:'#fff3b0',label:'Lamp 4'} ],
      wires:[
        ['t:ldr.a','r:5v','red'],['t:ldr.b','p:A0','purple'],['t:ldr.b','r:gnd','black','10kΩ'],
        ['t:l1.+','p:D2','cyan',1],['t:l1.-','r:gnd','black'],
        ['t:l2.+','p:D3','blue',1],['t:l2.-','r:gnd','black'],
        ['t:l3.+','p:D4','teal',1],['t:l3.-','r:gnd','black'],
        ['t:l4.+','p:D5','green',1],['t:l4.-','r:gnd','black'] ],
      rows:[
        ['LDR one leg','5V (red rail)','red','Daylight sensor'],
        ['LDR other leg','A0','purple','With a 10kΩ to GND it makes a voltage divider'],
        ['10kΩ resistor','A0 → GND','black','Pull-down for the LDR'],
        ['4 lamp LEDs +','D2, D3, D4, D5','cyan','Each through its own 220Ω'],
        ['All LED − legs','GND (blue rail)','black','Shared ground'] ],
      tips:['Darker → a lower analogRead(A0). Below your threshold, switch all four lamps on.',
        'Cover the LDR with your hand to test it — the street lamps should come on.'] },

    'smart-city-3': { name:'Smart City — parking barrier', idea:'HC-SR04 + servo barrier · Systems',
      view:{ x:1.4, z:-5.9, zoom:1.6 },
      parts:['HC-SR04 sensor','SG90 servo (barrier arm)'],
      comps:[
        {id:'hc',type:'hcsr04',x:-1.6,label:'HC-SR04 (entry)'},
        {id:'srv',type:'servo',x:3.4,z:-6.6,table:1,label:'Servo (barrier arm)'} ],
      wires:[
        ['t:hc.VCC','r:5v','red'],['t:hc.TRIG','p:D11','orange'],['t:hc.ECHO','p:D12','teal'],['t:hc.GND','r:gnd','black'],
        ['t:srv.SIG','p:D9','cyan'],['t:srv.V','r:5v','red'],['t:srv.G','r:gnd','brown'] ],
      rows:[
        ['HC-SR04 VCC','5V (red rail)','red','Entry sensor power'],
        ['HC-SR04 TRIG','D11','orange','Pings the entry'],
        ['HC-SR04 ECHO','D12','teal','Hears the echo back'],
        ['HC-SR04 GND','GND (blue rail)','black',''],
        ['Servo signal','D9','cyan','Lifts and lowers the barrier arm'],
        ['Servo +5V / GND','5V / GND','red','One SG90 runs from the Arduino 5V'] ],
      tips:['When a car gets close, lift the barrier; after it passes, lower it again.',
        'Act only on the far→near change, so each car is counted once.'] },

    'smart-city-4': { name:'Smart City — weather station', idea:'TMP36 + heat-warning LED · Systems',
      view:{ x:0, z:-5.4, zoom:1.35 },
      parts:['TMP36 temperature sensor','Warning LED','220Ω resistor'],
      comps:[
        {id:'tmp',type:'tmp36',x:-1.3,label:'TMP36 temp sensor'},
        {id:'led',type:'led',x:0.6,color:'#ff2a2a',label:'Heat-warning LED'} ],
      wires:[
        ['t:tmp.+','r:5v','red'],['t:tmp.OUT','p:A1','purple'],['t:tmp.-','r:gnd','black'],
        ['t:led.+','p:D6','orange',1],['t:led.-','r:gnd','black'] ],
      rows:[
        ['TMP36 +V','5V (red rail)','red','Sensor power'],
        ['TMP36 Vout (middle)','A1','purple','Voltage rises ~10 mV per °C'],
        ['TMP36 GND','GND (blue rail)','black',''],
        ['Warning LED +','D6 through 220Ω','orange','Lights when the city gets too hot'],
        ['Warning LED −','GND (blue rail)','black',''] ],
      tips:['Turn the reading into °C, then light the LED above about 30°C.',
        'TMP36: 0°C ≈ 0.5V, then 10 mV per degree. Volts = analogRead × 5 ÷ 1023.'] },

    /* ---- PREMIUM: IoT Garden Monitor (assets/wiring/iot-garden-monitor-*.svg) ---- */
    'iot-garden-monitor-1': { name:'IoT Garden — auto-watering', idea:'Soil + relay + pump · IoT',
      view:{ x:1.6, z:-5.9, zoom:1.7 },
      parts:['Soil-moisture sensor','Relay module','Water pump','4×AA pump power','Buzzer'],
      comps:[
        {id:'soil',type:'module',x:-2.6,label:'Soil-moisture sensor'},
        {id:'buz',type:'buzzer',x:-0.6,label:'Buzzer (too dry!)'},
        {id:'rel',type:'relay',x:2.2,z:-7.0,table:1,label:'Relay (pump)'},
        {id:'pump',type:'dcmotor',x:5.0,z:-7.2,table:1,rot:0.3,label:'Water pump'},
        {id:'bat',type:'battery',x:7.2,z:-6.5,table:1,rot:-0.5,label:'4×AA pump power'} ],
      wires:[
        ['t:soil.V','r:5v','red'],['t:soil.G','r:gnd','black'],['t:soil.S','p:A0','purple'],
        ['t:buz.+','p:D8','pink'],['t:buz.-','r:gnd','black'],
        ['t:rel.S','p:D7','teal'],['t:rel.V','r:5v','red'],['t:rel.G','r:gnd','black'],
        ['t:bat.+','t:rel.COM','red'],['t:rel.NO','t:pump.1','red'],['t:pump.2','t:bat.-','black'] ],
      rows:[
        ['Soil sensor AOUT','A0','purple','Dry soil reads low'],
        ['Soil VCC / GND','5V / GND','red','Sensor power'],
        ['Buzzer +','D8','pink','Warns when the soil is too dry'],
        ['Relay IN','D7','teal','Switches the pump when the soil is dry'],
        ['Relay VCC / GND','5V / GND','red','Relay coil power'],
        ['Battery + → Relay COM','4×AA +','red','Pump power — its own battery'],
        ['Relay NO → pump +','Water pump','red','The relay runs the pump'],
        ['Pump −','Battery −','black','Pump circuit stays separate from the Arduino'] ],
      tips:['Read the soil on A0; when it is drier than your threshold, switch the relay to run the pump.',
        'The pump has its own 4×AA supply — never run a pump straight from the Arduino.',
        'Water in short bursts and re-check the soil, so you don’t flood the plant.'] },

    'iot-garden-monitor-2': { name:'IoT Garden — sense the plant', idea:'Soil + LDR + TMP36 · IoT',
      view:{ x:0, z:-5.4, zoom:1.35 },
      parts:['Soil-moisture sensor','Light sensor (LDR)','10kΩ resistor','TMP36 temperature sensor'],
      comps:[
        {id:'soil',type:'module',x:-2.6,label:'Soil moisture (A0)'},
        {id:'ldr',type:'ldr',x:-0.4,label:'LDR light (A1)'},
        {id:'tmp',type:'tmp36',x:1.3,label:'TMP36 temp (A2)'} ],
      wires:[
        ['t:soil.V','r:5v','red'],['t:soil.G','r:gnd','black'],['t:soil.S','p:A0','purple'],
        ['t:ldr.a','r:5v','red'],['t:ldr.b','p:A1','blue'],['t:ldr.b','r:gnd','black','10kΩ'],
        ['t:tmp.+','r:5v','red'],['t:tmp.OUT','p:A2','teal'],['t:tmp.-','r:gnd','black'] ],
      rows:[
        ['Soil sensor AOUT','A0','purple','Wet = high, dry = low'],
        ['LDR + 10kΩ divider','A1','blue','How bright the room is'],
        ['10kΩ resistor','A1 → GND','black','Pull-down for the LDR'],
        ['TMP36 Vout','A2','teal','Air temperature in °C'],
        ['All sensors VCC / GND','5V / GND','red','Shared power and ground'] ],
      tips:['Three analog sensors on A0/A1/A2 — print all three to the Serial Monitor.',
        'That is “the plant’s world in numbers”: moisture, light and temperature.'] },

    /* ---- PREMIUM: Smart Plant Carer (assets/wiring/smart-plant-carer-*.svg) ---- */
    'smart-plant-carer-1': { name:'Smart Plant Carer — self-watering', idea:'Soil + relay + pump · IoT',
      view:{ x:1.6, z:-5.9, zoom:1.7 },
      parts:['Soil sensor','Relay module','Water pump','4×AA pump power','Status LED','220Ω resistor'],
      comps:[
        {id:'soil',type:'module',x:-2.6,label:'Soil sensor'},
        {id:'led',type:'led',x:-0.6,color:'#22e05a',label:'Status LED (watering)'},
        {id:'rel',type:'relay',x:2.2,z:-7.0,table:1,label:'Relay (pump)'},
        {id:'pump',type:'dcmotor',x:5.0,z:-7.2,table:1,rot:0.3,label:'Water pump'},
        {id:'bat',type:'battery',x:7.2,z:-6.5,table:1,rot:-0.5,label:'4×AA pump power'} ],
      wires:[
        ['t:soil.V','r:5v','red'],['t:soil.G','r:gnd','black'],['t:soil.S','p:A0','purple'],
        ['t:led.+','p:D8','green',1],['t:led.-','r:gnd','black'],
        ['t:rel.S','p:D7','teal'],['t:rel.V','r:5v','red'],['t:rel.G','r:gnd','black'],
        ['t:bat.+','t:rel.COM','red'],['t:rel.NO','t:pump.1','red'],['t:pump.2','t:bat.-','black'] ],
      rows:[
        ['Soil sensor AOUT','A0','purple','Dry soil reads low'],
        ['Soil VCC / GND','5V / GND','red','Sensor power'],
        ['Status LED +','D8 through 220Ω','green','Glows while the pump is watering'],
        ['Relay IN','D7','teal','Switches the pump'],
        ['Relay VCC / GND','5V / GND','red','Relay coil power'],
        ['Battery + → Relay COM','4×AA +','red','Pump power — its own battery'],
        ['Relay NO → pump +','Water pump','red','The relay runs the pump'],
        ['Pump −','Battery −','black','Separate from the Arduino'] ],
      tips:['When the soil is dry, light the status LED and switch the relay to water.',
        'The pump runs on its own 4×AA pack; share its ground with the Arduino.'] },

    'smart-plant-carer-2': { name:'Smart Plant Carer — sense & pump', idea:'Soil + relay + pump · IoT',
      view:{ x:1.6, z:-5.9, zoom:1.7 },
      parts:['Soil sensor','Relay module (active-LOW)','Water pump','4×AA pump power'],
      comps:[
        {id:'soil',type:'module',x:-2.0,label:'Soil sensor'},
        {id:'rel',type:'relay',x:2.2,z:-7.0,table:1,label:'Relay (pump)'},
        {id:'pump',type:'dcmotor',x:5.0,z:-7.2,table:1,rot:0.3,label:'Water pump'},
        {id:'bat',type:'battery',x:7.2,z:-6.5,table:1,rot:-0.5,label:'4×AA pump power'} ],
      wires:[
        ['t:soil.V','r:5v','red'],['t:soil.G','r:gnd','black'],['t:soil.S','p:A0','purple'],
        ['t:rel.S','p:D7','teal'],['t:rel.V','r:5v','red'],['t:rel.G','r:gnd','black'],
        ['t:bat.+','t:rel.COM','red'],['t:rel.NO','t:pump.1','red'],['t:pump.2','t:bat.-','black'] ],
      rows:[
        ['Soil sensor AOUT','A0','purple','Read as a 0–100% wetness'],
        ['Soil VCC / GND','5V / GND','red','Sensor power'],
        ['Relay IN','D7','teal','Active-LOW: D7 LOW turns the pump ON'],
        ['Relay VCC / GND','5V / GND','red','Relay coil power'],
        ['Battery + → Relay COM','4×AA +','red','Pump power'],
        ['Relay NO → pump +','Water pump','red','The relay runs the pump'],
        ['Pump −','Battery −','black','Its own circuit'] ],
      tips:['The two skills: read soil wetness on A0, and switch a pump with a relay on D7.',
        'This relay is active-LOW — digitalWrite(D7, LOW) is what turns the pump on.'] },

    /* ---- PREMIUM: Wearable Tech Lab (assets/wiring/wearable-tech-lab-1.svg) ---- */
    'wearable-tech-lab-1': { name:'Wearable Tech — build & light up', idea:'NeoPixels + sound + button · Wearables',
      view:{ x:0.4, z:-5.6, zoom:1.5 },
      parts:['NeoPixel strip (8 WS2812B)','470Ω resistor','1000µF capacitor','Sound sensor','Mode button'],
      comps:[
        {id:'snd',type:'module',x:-2.6,label:'Sound sensor'},
        {id:'btn',type:'button',x:-0.8,cap:'#1e88e5',label:'Mode button'},
        {id:'strip',type:'strip',x:2.2,z:-7.0,table:1,label:'NeoPixel strip'} ],
      wires:[
        ['t:snd.V','r:5v','red'],['t:snd.G','r:gnd','black'],['t:snd.S','p:A0','purple'],
        ['t:btn.a','p:D2','yellow'],['t:btn.b','r:gnd','black'],
        ['t:strip.DIN','p:D6','green','470Ω'],['t:strip.V','r:5v','red'],['t:strip.G','r:gnd','black'] ],
      rows:[
        ['NeoPixel DIN','D6 through 470Ω','green','Data line to the first pixel'],
        ['NeoPixel +5V / GND','5V / GND','red','Strip power (add a 1000µF cap across 5V/GND)'],
        ['Sound sensor AO','A0','purple','Reads how loud it is'],
        ['Sound VCC / GND','5V / GND','red','Sensor power'],
        ['Mode button (one leg)','D2','yellow','Press to change the light pattern'],
        ['Mode button (other leg)','GND (blue rail)','black','INPUT_PULLUP — no resistor needed'] ],
      tips:['Put a 470Ω resistor on the data line and a 1000µF capacitor across 5V/GND — it protects the first pixel.',
        'The sound sensor on A0 lets the lights react to music or clapping.',
        'The mode button uses INPUT_PULLUP, so it only needs a wire to GND.'] },

    /* ---- PREMIUM: Musical Instrument Builder (assets/wiring/musical-instrument-builder-1.svg) ---- */
    'musical-instrument-builder-1': { name:'Musical Instrument — theremin + keys', idea:'HC-SR04 + buttons + buzzer · Music',
      view:{ x:0.2, z:-5.6, zoom:1.5 },
      parts:['HC-SR04 sensor','Piezo buzzer','4 piano-key buttons','Tempo knob (potentiometer)'],
      comps:[
        {id:'hc',type:'hcsr04',x:-2.8,label:'HC-SR04 (theremin)'},
        {id:'pot',type:'pot',x:-1.2,label:'Tempo knob'},
        {id:'buz',type:'buzzer',x:0.0,label:'Piezo buzzer'},
        {id:'k1',type:'button',x:0.9,cap:'#ff2a2a',label:'Key 1'},
        {id:'k2',type:'button',x:1.6,cap:'#ffb300',label:'Key 2'},
        {id:'k3',type:'button',x:2.3,cap:'#22e05a',label:'Key 3'},
        {id:'k4',type:'button',x:3.0,cap:'#1e88e5',label:'Key 4'} ],
      wires:[
        ['t:hc.VCC','r:5v','red'],['t:hc.TRIG','p:D11','orange'],['t:hc.ECHO','p:D12','teal'],['t:hc.GND','r:gnd','black'],
        ['t:buz.+','p:D8','pink'],['t:buz.-','r:gnd','black'],
        ['t:k1.a','p:D2','cyan'],['t:k1.b','r:gnd','black'],
        ['t:k2.a','p:D3','blue'],['t:k2.b','r:gnd','black'],
        ['t:k3.a','p:D4','green'],['t:k3.b','r:gnd','black'],
        ['t:k4.a','p:D5','purple'],['t:k4.b','r:gnd','black'],
        ['t:pot.L','r:5v','red'],['t:pot.W','p:A0','yellow'],['t:pot.R','r:gnd','black'] ],
      rows:[
        ['HC-SR04 VCC / GND','5V / GND','red','Theremin sensor power'],
        ['HC-SR04 TRIG','D11','orange','Distance sets the pitch'],
        ['HC-SR04 ECHO','D12','teal','Hears the echo back'],
        ['Piezo buzzer +','D8','pink','Makes the sound with tone()'],
        ['4 key buttons','D2, D3, D4, D5','cyan','Each plays a note; INPUT_PULLUP to GND'],
        ['Tempo knob middle leg','A0','yellow','Sets the tempo'],
        ['Knob outer legs','5V and GND','red','One side to 5V, the other to GND'] ],
      tips:['Move your hand over the HC-SR04 to change the pitch — that is the theremin.',
        'Each button plays a fixed note with tone(); the knob on A0 sets the tempo.',
        'A passive piezo works with tone(); a buzzer with its own built-in tone will not.'] },

    /* ---- PREMIUM: Bluetooth Control Lab (assets/wiring/bluetooth-control-lab-1.svg) ---- */
    'bluetooth-control-lab-1': { name:'Bluetooth Control Lab — the gadget', idea:'HC-05 + LEDs + transistor motor · Comms',
      view:{ x:1.4, z:-5.9, zoom:1.8 },
      parts:['HC-05 Bluetooth module','1kΩ + 2kΩ (RX divider)','3 LEDs','3 × 220Ω resistor','2N2222 transistor','330Ω resistor','1N4007 diode','DC motor','4×AA motor power'],
      comps:[
        {id:'bt',type:'bluetooth',x:-2.8,z:-7.0,table:1,label:'HC-05 Bluetooth'},
        {id:'l5',type:'led',x:-2.4,color:'#ff2a2a',label:'LED (D5)'},
        {id:'l6',type:'led',x:-1.6,color:'#ffd600',label:'LED (D6)'},
        {id:'l7',type:'led',x:-0.8,color:'#22e05a',label:'LED (D7)'},
        {id:'q',type:'transistor',x:0.8,label:'2N2222'},
        {id:'mot',type:'dcmotor',x:4.4,z:-7.2,table:1,rot:0.3,label:'DC motor'},
        {id:'bat',type:'battery',x:6.8,z:-6.5,table:1,rot:-0.5,label:'4×AA motor power'} ],
      wires:[
        ['t:bt.VCC','r:5v','red'],['t:bt.GND','r:gnd','black'],
        ['t:bt.TXD','p:D10','blue'],
        ['p:D11','t:bt.RXD','orange','1kΩ'],['t:bt.RXD','r:gnd','black','2kΩ'],
        ['t:l5.+','p:D5','cyan',1],['t:l5.-','r:gnd','black'],
        ['t:l6.+','p:D6','orange',1],['t:l6.-','r:gnd','black'],
        ['t:l7.+','p:D7','green',1],['t:l7.-','r:gnd','black'],
        ['p:D9','t:q.B','pink','330Ω'],['t:q.E','r:gnd','black'],
        ['t:bat.+','t:mot.1','red'],['t:mot.2','t:q.C','gray'],['t:mot.1','t:mot.2','gray','1N4007'],
        ['t:bat.-','r:gnd','brown'] ],
      rows:[
        ['HC-05 VCC / GND','5V / GND','red','Module power'],
        ['HC-05 TXD → Arduino RX','D10','blue','Phone → Arduino messages'],
        ['Arduino TX → HC-05 RXD','D11 via 1kΩ / 2kΩ divider','orange','Drops 5V to ~3.3V to protect the HC-05'],
        ['3 LEDs +','D5, D6, D7','cyan','Bluetooth commands switch them, each via 220Ω'],
        ['Transistor base','D9 via 330Ω','pink','A HIGH turns the motor on'],
        ['Transistor emitter','GND (blue rail)','black','2N2222 emitter to ground'],
        ['Motor + / −','Battery + / transistor collector','red','Motor on its own 4×AA'],
        ['Flyback diode','across the motor (1N4007)','gray','Soaks up the spike when the motor switches off'],
        ['Battery −','Arduino GND','brown','Share the ground'] ],
      tips:['Bluetooth is just a serial link over radio — the HC-05 TXD/RXD cross over to the Arduino RX/TX.',
        'Always drop the Arduino’s 5V TX to ~3.3V with the 1kΩ/2kΩ divider before the HC-05 RXD.',
        'A transistor lets a tiny pin switch a motor; the 1N4007 across the motor absorbs the spike when it turns off.'] }
  };

  /* ================= rendering helpers (Three.js) ================= */
  var THREE; // set once loaded

  var V = function (x, y, z) { return new THREE.Vector3(x, y, z); };
  var BB_TOP = 0.35, COMP_Z = -5.8, RAIL = { '5v':-4.55, gnd:-4.82 };
  var DIG = { GNDT:-2.0, D13:-1.75, D12:-1.5, D11:-1.25, D10:-1.0, D9:-0.75, D8:-0.5, D7:-0.05, D6:0.2, D5:0.45, D4:0.7, D3:0.95, D2:1.2, D1:1.45, D0:1.7 };
  var PWR = { IOREF:-1.3, RESET:-1.05, '3V3':-0.8, '5V':-0.55, GND:-0.3, GND2:-0.05, VIN:0.2, A0:0.7, A1:0.95, A2:1.2, A3:1.45, A4:1.7, A5:1.95 };
  var DLBL = { GNDT:'GND', D13:'13', D12:'12', D11:'~11', D10:'~10', D9:'~9', D8:'8', D7:'7', D6:'~6', D5:'~5', D4:'4', D3:'~3', D2:'2', D1:'TX1', D0:'RX0' };
  var PLBL = { IOREF:'IOREF', RESET:'RESET', '3V3':'3.3V', '5V':'5V', GND:'GND', GND2:'GND', VIN:'VIN', A0:'A0', A1:'A1', A2:'A2', A3:'A3', A4:'A4', A5:'A5' };

  function M(color, o) { o = o || {}; o.color = color; if (o.roughness == null) o.roughness = 0.6; if (o.metalness == null) o.metalness = 0; return new THREE.MeshStandardMaterial(o); }
  function mesh(geo, mat) { var m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; }
  function box(w, h, d, mat) { return mesh(new THREE.BoxGeometry(w, h, d), mat); }
  function cyl(rt, rb, h, mat, s) { return mesh(new THREE.CylinderGeometry(rt, rb, h, s || 24), mat); }
  function ctex(c) { var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function lum(hex) { var n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; }

  function label(text, bg, size) {
    bg = bg || '#ffffff'; size = size || 0.34;
    var c = document.createElement('canvas'), x = c.getContext('2d'), fs = 64, font = '700 ' + fs + 'px Rubik, system-ui, sans-serif';
    x.font = font; var w = Math.ceil(x.measureText(text).width) + 44, h = fs + 34; c.width = w; c.height = h;
    x.font = font; rr(x, 3, 3, w - 6, h - 6, 22); x.fillStyle = bg; x.fill(); x.lineWidth = 4; x.strokeStyle = 'rgba(0,0,0,.18)'; x.stroke();
    x.fillStyle = lum(bg) > 0.6 ? '#12191c' : '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 3);
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex(c), depthTest: false, transparent: true }));
    s.scale.set(size * w / h, size, 1); s.renderOrder = 10; return s;
  }

  function boardTex() {
    var W = 1372, H = 1068, c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d');
    x.fillStyle = '#00979c'; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 3;
    for (var i = 0; i < 14; i++) { x.beginPath(); x.moveTo(200 + i * 60, 330); x.lineTo(260 + i * 60, 700); x.stroke(); }
    var cx = function (v) { return (v + 3.43) / 6.86 * W; }, cz = function (v) { return (v + 2.67) / 5.34 * H; };
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '700 150px Rubik, system-ui, sans-serif'; x.fillText('UNO', cx(1.6), cz(0.35));
    x.font = '700 70px Rubik, system-ui, sans-serif'; x.fillText('ARDUINO', cx(1.6), cz(-0.55));
    x.font = '500 34px Rubik, system-ui, sans-serif'; x.fillText('DIGITAL (PWM ~)', cx(0.1), cz(-1.55)); x.fillText('POWER · ANALOG IN', cx(0.2), cz(1.6));
    x.font = '700 30px Rubik, system-ui, sans-serif';
    var k;
    for (k in DIG) { if (!DIG.hasOwnProperty(k)) continue; x.save(); x.translate(cx(DIG[k]), cz(-2.05)); x.rotate(-Math.PI / 2); x.textAlign = 'right'; x.fillText(DLBL[k], 0, 0); x.restore(); }
    for (k in PWR) { if (!PWR.hasOwnProperty(k)) continue; x.save(); x.translate(cx(PWR[k]), cz(2.05)); x.rotate(-Math.PI / 2); x.textAlign = 'left'; x.fillText(PLBL[k], 0, 0); x.restore(); }
    return ctex(c);
  }
  function bbTex() {
    var W = 1400, H = 480, c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d');
    x.fillStyle = '#f6f4ee'; x.fillRect(0, 0, W, H);
    var cz = function (z) { return (z + 6.8) / 2.4 * H; };
    x.fillStyle = '#e2ded3'; x.fillRect(0, cz(COMP_Z) - 10, W, 20);
    x.fillStyle = '#bdb7a8';
    for (var i = 0; i < 60; i++) for (var j = 0; j < 5; j++) { var px = 30 + i * 22.8; x.fillRect(px - 4, cz(COMP_Z) - 30 - j * 22 - 4, 8, 8); x.fillRect(px - 4, cz(COMP_Z) + 30 + j * 22 - 4, 8, 8); }
    for (i = 0; i < 54; i++) { var px2 = 60 + i * 24.5; x.fillRect(px2 - 4, cz(RAIL['5v']) - 4, 8, 8); x.fillRect(px2 - 4, cz(RAIL.gnd) - 4, 8, 8); }
    x.fillStyle = '#e53935'; x.fillRect(20, cz(RAIL['5v']) + 16, W - 40, 5);
    x.fillStyle = '#1e63c8'; x.fillRect(20, cz(RAIL.gnd) - 20, W - 40, 5);
    x.fillStyle = '#9a9384'; x.font = '700 26px Rubik, sans-serif'; x.fillText('+', 4, cz(RAIL['5v']) + 9); x.fillText('−', 4, cz(RAIL.gnd) + 9);
    return ctex(c);
  }

  function buildBench() {
    var g = new THREE.Group();
    var pcb = M('#00979c', { roughness: .7 }), top = new THREE.MeshStandardMaterial({ map: boardTex(), roughness: .7 });
    var b = mesh(new THREE.BoxGeometry(6.86, 0.16, 5.34), [pcb, pcb, top, pcb, pcb, pcb]); b.position.y = 0.08; g.add(b);
    var hdr = M('#1b1b1b'), gold = M('#c9a227', { metalness: .7, roughness: .3 });
    var d = box(4.0, 0.35, 0.26, hdr); d.position.set(-0.15, 0.335, -2.45); g.add(d);
    var p = box(3.4, 0.35, 0.26, hdr); p.position.set(0.1, 0.335, 2.45); g.add(p);
    var v;
    for (v in DIG) { if (!DIG.hasOwnProperty(v)) continue; var h1 = box(0.09, 0.02, 0.09, gold); h1.position.set(DIG[v], 0.52, -2.45); g.add(h1); }
    for (v in PWR) { if (!PWR.hasOwnProperty(v)) continue; var h2 = box(0.09, 0.02, 0.09, gold); h2.position.set(PWR[v], 0.52, 2.45); g.add(h2); }
    var chip = box(2.7, 0.2, 0.62, M('#1a1a1a', { roughness: .4 })); chip.position.set(0.7, 0.26, 1.0); g.add(chip);
    for (var i = 0; i < 14; i++) for (var si = -1; si <= 1; si += 2) { var l = box(0.06, 0.05, 0.12, gold); l.position.set(-0.55 + i * 0.19, 0.2, 1.0 + si * 0.37); g.add(l); }
    var usb = box(1.2, 0.9, 1.0, M('#c7ccd1', { metalness: .85, roughness: .25 })); usb.position.set(-3.25, 0.61, -1.3); g.add(usb);
    var jack = box(1.3, 0.9, 0.85, M('#151515')); jack.position.set(-3.2, 0.61, 1.6); g.add(jack);
    var rst = box(0.3, 0.15, 0.3, M('#d7d7d7')); rst.position.set(-2.7, 0.24, -2.0); g.add(rst);
    var rb = cyl(0.09, 0.09, 0.12, M('#b71c1c'), 16); rb.position.set(-2.7, 0.35, -2.0); g.add(rb);
    var caps = [[-1.8, 0.4], [-1.4, 0.4]];
    for (var ci = 0; ci < caps.length; ci++) { var cap = cyl(0.16, 0.16, 0.45, M('#2a2f6a', { metalness: .4 })); cap.position.set(caps[ci][0], 0.38, caps[ci][1]); g.add(cap); }
    var bb = new THREE.MeshStandardMaterial({ map: bbTex(), roughness: .85 }), bbs = M('#ece9e1');
    var bread = mesh(new THREE.BoxGeometry(7.0, 0.35, 2.4), [bbs, bbs, bb, bbs, bbs, bbs]); bread.position.set(0, 0.175, -5.6); g.add(bread);
    var r1 = label('+5V rail', '#e53935', 0.26); r1.position.set(3.95, 0.55, RAIL['5v']); g.add(r1);
    var r2 = label('GND rail', '#2b2b2b', 0.26); r2.position.set(3.95, 0.55, RAIL.gnd - 0.05); g.add(r2);
    var a = label('Arduino Uno', '#ffffff', 0.36); a.position.set(1.6, 1.0, 0.4); g.add(a);
    return g;
  }

  /* ---------------- component builders --------------------------- */
  var pulse = []; // emissive LED materials, animated in the render loop
  function legM() { return M('#b8bec4', { metalness: .85, roughness: .3 }); }

  function cLED(c) {
    var color = c.color, g = new THREE.Group();
    var mat = new THREE.MeshStandardMaterial({ color: color, emissive: color, emissiveIntensity: .6, transparent: true, opacity: .93, roughness: .2 }); pulse.push(mat);
    var body = cyl(0.2, 0.2, 0.3, mat); body.position.y = 0.56; g.add(body);
    var dome = mesh(new THREE.SphereGeometry(0.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat); dome.position.y = 0.71; g.add(dome);
    var rim = cyl(0.24, 0.24, 0.06, mat); rim.position.y = 0.42; g.add(rim);
    var lm = legM(); var l1 = cyl(0.022, 0.022, 0.42, lm, 8); l1.position.set(-0.1, 0.2, 0); g.add(l1); var l2 = cyl(0.022, 0.022, 0.42, lm, 8); l2.position.set(0.1, 0.2, 0); g.add(l2);
    var pl = new THREE.PointLight(color, 0.7, 2.2); pl.position.y = 0.85; g.add(pl);
    var s1 = label('+', '#ffffff', 0.2); s1.position.set(-0.24, 0.15, 0.18); g.add(s1);
    return { g: g, t: { '+': V(-0.1, 0, 0), '-': V(0.1, 0, 0) } };
  }
  function cButton(c) {
    var cap = c.cap, g = new THREE.Group(); var base = box(0.55, 0.22, 0.55, M('#2d2d2d')); base.position.y = 0.17; g.add(base);
    var cc = cyl(0.17, 0.17, 0.17, M(cap, { roughness: .35 })); cc.position.y = 0.36; g.add(cc);
    var lm = legM(); var legs = [[-.27, .27], [.27, .27], [-.27, -.27], [.27, -.27]];
    for (var i = 0; i < legs.length; i++) { var l = box(0.05, 0.08, 0.05, lm); l.position.set(legs[i][0], 0.04, legs[i][1]); g.add(l); }
    return { g: g, t: { a: V(-0.27, 0, 0.27), b: V(0.27, 0, -0.27) } };
  }
  function cBuzzer() {
    var g = new THREE.Group(); var b = cyl(0.38, 0.38, 0.4, M('#151515', { roughness: .35 })); b.position.y = 0.3; g.add(b);
    var h = cyl(0.07, 0.07, 0.02, M('#555')); h.position.y = 0.51; g.add(h);
    var s = label('+', '#ffffff', 0.2); s.position.set(-0.3, 0.15, 0.35); g.add(s);
    return { g: g, t: { '+': V(-0.15, 0, 0.2), '-': V(0.15, 0, 0.2) } };
  }
  function cHC() {
    var g = new THREE.Group(); var lm = legM(); var xs = [-.38, -.13, .13, .38];
    for (var i = 0; i < xs.length; i++) { var l = box(0.05, 0.18, 0.05, lm); l.position.set(xs[i], 0.09, 0.05); g.add(l); }
    var pcb = box(1.8, 0.8, 0.06, M('#1565c0')); pcb.position.set(0, 0.58, 0); g.add(pcb);
    var sil = M('#d0d5da', { metalness: .85, roughness: .25 }), mesh2 = M('#2b2b2b');
    for (var sx = -0.5; sx <= 0.5; sx += 1) { var t = cyl(0.3, 0.3, 0.28, sil); t.rotation.x = Math.PI / 2; t.position.set(sx, 0.6, -0.17); g.add(t); var m = cyl(0.24, 0.24, 0.02, mesh2); m.rotation.x = Math.PI / 2; m.position.set(sx, 0.6, -0.32); g.add(m); }
    var beam = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4.5, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#26a69a', transparent: true, opacity: .12, side: THREE.DoubleSide, depthWrite: false }));
    beam.rotation.x = -Math.PI / 2; beam.position.set(0, 0.6, -2.6); g.add(beam);
    var s = label('Sound beam → measures distance', '#26a69a', 0.26); s.position.set(0, 1.0, -3.6); g.add(s);
    return { g: g, t: { VCC: V(-0.38, 0, 0.05), TRIG: V(-0.13, 0, 0.05), ECHO: V(0.13, 0, 0.05), GND: V(0.38, 0, 0.05) } };
  }
  function cServo() {
    var g = new THREE.Group(); var blue = M('#3949ab', { transparent: true, opacity: .92, roughness: .3 });
    var b = box(1.2, 0.9, 0.6, blue); b.position.y = 0.45; g.add(b);
    var tab = box(1.65, 0.06, 0.6, blue); tab.position.y = 0.66; g.add(tab);
    var w = M('#fafafa', { roughness: .4 }); var h = cyl(0.18, 0.18, 0.16, w); h.position.set(0.3, 0.98, 0); g.add(h);
    var arm = box(1.0, 0.06, 0.16, w); arm.position.set(0.3, 1.08, 0); arm.rotation.y = 0.5; g.add(arm);
    var cols = ['#fb8c00', '#e53935', '#6d4c41'];
    for (var i = 0; i < cols.length; i++) { var z = 0.15 - i * 0.15; var cv = new THREE.CatmullRomCurve3([V(-0.6, 0.3, z * 0.5), V(-0.8, 0.3, z), V(-0.9, 0.25, z)]); g.add(mesh(new THREE.TubeGeometry(cv, 8, 0.035, 6, false), M(cols[i]))); }
    var plug = box(0.12, 0.12, 0.42, M('#111')); plug.position.set(-0.93, 0.25, 0); g.add(plug);
    return { g: g, t: { SIG: V(-0.95, 0.25, 0.15), V: V(-0.95, 0.25, 0), G: V(-0.95, 0.25, -0.15) } };
  }
  function cPot() {
    var g = new THREE.Group();
    var base = box(0.62, 0.3, 0.52, M('#1a4fa0', { roughness: .4 })); base.position.y = 0.2; g.add(base);
    var collar = cyl(0.14, 0.14, 0.12, M('#c7ccd1', { metalness: .8, roughness: .3 })); collar.position.y = 0.4; g.add(collar);
    var knob = cyl(0.17, 0.2, 0.26, M('#2b2b2b', { roughness: .5 })); knob.position.y = 0.58; g.add(knob);
    var mark = box(0.04, 0.02, 0.17, M('#f2c200')); mark.position.set(0, 0.71, 0.05); g.add(mark);
    var lm = legM(); var xs = [-0.2, 0, 0.2];
    for (var i = 0; i < xs.length; i++) { var l = box(0.05, 0.1, 0.05, lm); l.position.set(xs[i], 0.03, 0.26); g.add(l); }
    return { g: g, t: { L: V(-0.2, 0, 0.26), W: V(0, 0, 0.26), R: V(0.2, 0, 0.26) } };
  }
  function cJoystick() {
    var g = new THREE.Group();
    var legY = legM();
    var xs = [-0.4, -0.2, 0, 0.2, 0.4];
    for (var i = 0; i < xs.length; i++) { var l = box(0.05, 0.14, 0.05, legY); l.position.set(xs[i], 0.07, 0.55); g.add(l); }
    var pcb = box(1.2, 0.1, 1.2, M('#1548a0')); pcb.position.y = 0.42; g.add(pcb);
    var dome = cyl(0.3, 0.36, 0.16, M('#222', { roughness: .5 })); dome.position.set(0, 0.52, -0.15); g.add(dome);
    var stick = cyl(0.1, 0.12, 0.4, M('#111')); stick.position.set(0, 0.75, -0.15); g.add(stick);
    var cap = cyl(0.19, 0.19, 0.14, M('#2a2a2a', { roughness: .4 })); cap.position.set(0, 0.98, -0.15); g.add(cap);
    return { g: g, t: { G: V(-0.4, 0, 0.55), V: V(-0.2, 0, 0.55), VRx: V(0, 0, 0.55), VRy: V(0.2, 0, 0.55) } };
  }
  function cBattery() {
    var g = new THREE.Group();
    var body = box(2.4, 0.7, 1.5, M('#1a1a1a', { roughness: .5 })); body.position.y = 0.35; g.add(body);
    var cellM = M('#c9a227', { metalness: .6, roughness: .35 });
    for (var i = 0; i < 4; i++) { var cell = cyl(0.26, 0.26, 2.0, cellM); cell.rotation.z = Math.PI / 2; cell.position.set(0, 0.75, -0.5 + i * 0.33); g.add(cell); }
    var pos = box(0.1, 0.1, 0.3, M('#e53935')); pos.position.set(1.2, 0.3, 0.45); g.add(pos);
    var neg = box(0.1, 0.1, 0.3, M('#2b2b2b')); neg.position.set(1.2, 0.3, -0.45); g.add(neg);
    var sp = label('+', '#e53935', 0.26); sp.position.set(1.35, 0.6, 0.45); g.add(sp);
    var sn = label('−', '#2b2b2b', 0.26); sn.position.set(1.35, 0.6, -0.45); g.add(sn);
    return { g: g, t: { '+': V(1.25, 0.3, 0.45), '-': V(1.25, 0.3, -0.45) } };
  }
  function cPIR() {
    var g = new THREE.Group(), lm = legM(), xs = [-0.25, 0, 0.25];
    for (var i = 0; i < xs.length; i++) { var l = box(0.05, 0.42, 0.05, lm); l.position.set(xs[i], 0.21, 0.45); g.add(l); }
    var pcb = box(0.95, 0.06, 0.95, M('#2e7d32')); pcb.position.y = 0.45; g.add(pcb);
    var dome = mesh(new THREE.SphereGeometry(0.42, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M('#f4f4f2', { transparent: true, opacity: .95, roughness: .3 })); dome.position.y = 0.48; g.add(dome);
    for (var k = -0.33; k <= 0.33; k += 0.66) { var kn = cyl(0.07, 0.07, 0.08, M('#ff8f00'), 12); kn.position.set(k, 0.52, -0.38); g.add(kn); }
    return { g: g, t: { VCC: V(-0.25, 0, 0.45), OUT: V(0, 0, 0.45), GND: V(0.25, 0, 0.45) } };
  }
  function cLDR() {
    var g = new THREE.Group();
    var body = cyl(0.22, 0.22, 0.12, M('#e8c37a', { roughness: .6 })); body.rotation.x = Math.PI / 2; body.position.y = 0.5; g.add(body);
    var face = cyl(0.2, 0.2, 0.03, M('#8a4a1c', { roughness: .5 })); face.rotation.x = Math.PI / 2; face.position.set(0, 0.5, 0.07); g.add(face);
    var sq = mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 16), M('#e8c37a')); sq.position.set(0, 0.5, 0.09); g.add(sq);
    var lm = legM(), xs = [-0.1, 0.1];
    for (var i = 0; i < xs.length; i++) { var l = cyl(0.022, 0.022, 0.5, lm, 8); l.position.set(xs[i], 0.25, 0); g.add(l); }
    return { g: g, t: { a: V(-0.1, 0, 0), b: V(0.1, 0, 0) } };
  }
  function cRGB() {
    var g = new THREE.Group();
    var clear = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .32, roughness: .1 });
    var body = cyl(0.2, 0.2, 0.3, clear); body.position.y = 0.56; g.add(body);
    var dome = mesh(new THREE.SphereGeometry(0.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), clear); dome.position.y = 0.71; g.add(dome);
    var rim = cyl(0.24, 0.24, 0.06, clear); rim.position.y = 0.42; g.add(rim);
    var glow = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: .5, roughness: .2 }); pulse.push(glow);
    var core = cyl(0.11, 0.11, 0.26, glow); core.position.y = 0.58; g.add(core);
    g.add((function () { var pl = new THREE.PointLight('#ffffff', 0.6, 2.0); pl.position.y = 0.8; return pl; })());
    var lm = legM(), xs = [-0.15, -0.05, 0.05, 0.15];
    for (var i = 0; i < xs.length; i++) { var l = cyl(0.02, 0.02, 0.42, lm, 8); l.position.set(xs[i], 0.2, 0); g.add(l); }
    return { g: g, t: { R: V(-0.15, 0, 0), C: V(-0.05, 0, 0), G: V(0.05, 0, 0), B: V(0.15, 0, 0) } };
  }
  function cModule() { // small 3-pin sensor board (e.g. TTP223 touch)
    var g = new THREE.Group();
    var pcb = box(0.82, 0.08, 1.0, M('#1548a0')); pcb.position.y = 0.42; g.add(pcb);
    var pad = cyl(0.22, 0.22, 0.04, M('#c9a227', { metalness: .55, roughness: .4 })); pad.position.set(0, 0.47, -0.12); g.add(pad);
    var lm = legM(), xs = [-0.26, 0, 0.26];
    for (var i = 0; i < xs.length; i++) { var l = box(0.05, 0.14, 0.05, lm); l.position.set(xs[i], 0.07, 0.52); g.add(l); }
    return { g: g, t: { V: V(-0.26, 0, 0.52), S: V(0, 0, 0.52), G: V(0.26, 0, 0.52) } };
  }
  function cDHT() { // DHT11 blue temperature/humidity module
    var g = new THREE.Group();
    var body = box(0.95, 0.62, 0.32, M('#2b6fd6', { roughness: .5 })); body.position.y = 0.56; g.add(body);
    var holeM = M('#0c2d5c');
    for (var r = 0; r < 3; r++) for (var cc = 0; cc < 4; cc++) { var h = cyl(0.045, 0.045, 0.02, holeM, 8); h.rotation.x = Math.PI / 2; h.position.set(-0.3 + cc * 0.2, 0.7 - r * 0.18, 0.17); g.add(h); }
    var lm = legM(), xs = [-0.26, 0, 0.26];
    for (var i = 0; i < xs.length; i++) { var l = box(0.05, 0.16, 0.05, lm); l.position.set(xs[i], 0.1, 0.1); g.add(l); }
    return { g: g, t: { V: V(-0.26, 0, 0.1), DATA: V(0, 0, 0.1), G: V(0.26, 0, 0.1) } };
  }
  function cTMP36() { // TO-92 analog temperature sensor
    var g = new THREE.Group();
    var body = cyl(0.2, 0.2, 0.3, M('#1a1a1a', { roughness: .5 }), 16); body.position.y = 0.52; g.add(body);
    var flat = box(0.03, 0.3, 0.38, M('#111')); flat.position.set(0.18, 0.52, 0); g.add(flat);
    var lm = legM(), xs = [-0.12, 0, 0.12];
    for (var i = 0; i < xs.length; i++) { var l = cyl(0.02, 0.02, 0.44, lm, 8); l.position.set(xs[i], 0.22, 0.05); g.add(l); }
    return { g: g, t: { '+': V(-0.12, 0, 0.05), OUT: V(0, 0, 0.05), '-': V(0.12, 0, 0.05) } };
  }
  function cDCMotor() { // small DC gear motor with wheel (also used as a fan)
    var g = new THREE.Group();
    var body = cyl(0.33, 0.33, 0.95, M('#d0d5da', { metalness: .7, roughness: .3 })); body.rotation.z = Math.PI / 2; body.position.y = 0.5; g.add(body);
    var shaft = cyl(0.05, 0.05, 0.5, M('#888')); shaft.rotation.z = Math.PI / 2; shaft.position.set(0.7, 0.5, 0); g.add(shaft);
    var wheel = cyl(0.55, 0.55, 0.14, M('#222', { roughness: .6 })); wheel.rotation.z = Math.PI / 2; wheel.position.set(0.98, 0.5, 0); g.add(wheel);
    var t1 = box(0.08, 0.1, 0.1, M('#c9a227')); t1.position.set(-0.55, 0.68, 0.1); g.add(t1);
    var t2 = box(0.08, 0.1, 0.1, M('#c9a227')); t2.position.set(-0.55, 0.68, -0.1); g.add(t2);
    return { g: g, t: { '1': V(-0.55, 0.55, 0.1), '2': V(-0.55, 0.55, -0.1) } };
  }
  function cRelay() { // single-channel relay module
    var g = new THREE.Group();
    var pcb = box(1.7, 0.1, 1.2, M('#1548a0')); pcb.position.y = 0.42; g.add(pcb);
    var relay = box(0.7, 0.7, 0.95, M('#2a56c6', { roughness: .5 })); relay.position.set(0.35, 0.82, 0); g.add(relay);
    var term = box(0.95, 0.42, 0.42, M('#1a7a2e', { roughness: .6 })); term.position.set(-0.45, 0.63, -0.3); g.add(term);
    var lm = legM(), xs = [-0.3, 0, 0.3];
    for (var i = 0; i < xs.length; i++) { var l = box(0.05, 0.14, 0.05, lm); l.position.set(xs[i], 0.07, 0.52); g.add(l); }
    return { g: g, t: { S: V(-0.3, 0, 0.52), V: V(0, 0, 0.52), G: V(0.3, 0, 0.52), COM: V(-0.75, 0.42, -0.3), NO: V(-0.15, 0.42, -0.5) } };
  }
  function cLCD(c) { // 16x2 character LCD — default I2C backpack, or a parallel header when c.mode==='parallel'
    c = c || {};
    var g = new THREE.Group();
    var board = box(2.8, 0.12, 1.15, M('#163e8c')); board.position.y = 0.5; g.add(board);
    var cv = document.createElement('canvas'); cv.width = 512; cv.height = 200; var x = cv.getContext('2d');
    x.fillStyle = '#1b8f6a'; x.fillRect(0, 0, 512, 200); x.fillStyle = '#eafff6'; x.font = '700 48px monospace';
    x.fillText(c.line1 || 'Temp 24.0 C', 24, 80); x.fillText(c.line2 || 'Humidity 55%', 24, 150);
    var screenM = new THREE.MeshStandardMaterial({ map: ctex(cv), emissive: '#1b8f6a', emissiveMap: ctex(cv), emissiveIntensity: .5 });
    var bez = M('#0c2d5c');
    var screen = mesh(new THREE.BoxGeometry(2.4, 0.14, 0.82), [bez, bez, screenM, bez, bez, bez]); screen.position.set(0, 0.58, 0.02); g.add(screen);
    var lm = legM();
    if (c.mode === 'parallel') { // 16-pin header: VSS VDD VO RS RW EN D0..D3 D4..D7 A K
      var names = ['G', 'V', 'VO', 'RS', 'RW', 'EN', 'd0', 'd1', 'd2', 'd3', 'D4', 'D5', 'D6', 'D7', 'A', 'K'], t = {};
      for (var i = 0; i < 16; i++) { var px = -1.3 + i * 0.1733; var l = box(0.045, 0.16, 0.045, lm); l.position.set(px, 0.1, -0.5); g.add(l); t[names[i]] = V(px, 0, -0.5); }
      return { g: g, t: t };
    }
    var xs = [-0.33, -0.11, 0.11, 0.33];
    for (var j = 0; j < xs.length; j++) { var l2 = box(0.05, 0.16, 0.05, lm); l2.position.set(xs[j], 0.1, -0.5); g.add(l2); }
    return { g: g, t: { G: V(-0.33, 0, -0.5), V: V(-0.11, 0, -0.5), SDA: V(0.11, 0, -0.5), SCL: V(0.33, 0, -0.5) } };
  }
  function cLaptop() {
    var g = new THREE.Group(), al = M('#a7b0b8', { metalness: .5, roughness: .35 });
    var base = box(2.4, 0.08, 1.6, al); base.position.y = 0.04; g.add(base);
    var kb = box(2.0, 0.02, 0.75, M('#2a2f33')); kb.position.set(0, 0.09, 0.15); g.add(kb);
    var c = document.createElement('canvas'); c.width = 384; c.height = 240; var x = c.getContext('2d');
    x.fillStyle = '#0f1f24'; x.fillRect(0, 0, 384, 240); x.fillStyle = '#5fd3d6'; x.font = '600 26px system-ui'; x.fillText('Gesture → move', 24, 50);
    x.strokeStyle = '#26a69a'; x.lineWidth = 4; x.strokeRect(150, 90, 90, 90); x.fillStyle = '#fff'; x.font = '700 30px system-ui'; x.fillText('→', 300, 150);
    var scr = M('#1b1f22'), face = new THREE.MeshStandardMaterial({ map: ctex(c), emissive: '#ffffff', emissiveMap: ctex(c), emissiveIntensity: .5 });
    var pivot = new THREE.Group(); pivot.position.set(0, 0.08, -0.8); pivot.rotation.x = -0.28;
    var s = mesh(new THREE.BoxGeometry(2.4, 1.5, 0.06), [scr, scr, scr, scr, face, scr]); s.position.y = 0.74; pivot.add(s); g.add(pivot);
    return { g: g, t: { usb: V(1.2, 0.1, 0.2) } };
  }
  function cL298N() { // dual H-bridge motor driver
    var g = new THREE.Group();
    var pcb = box(2.4, 0.12, 2.0, M('#163e8c')); pcb.position.y = 0.5; g.add(pcb);
    var heat = box(1.0, 0.55, 1.5, M('#9aa3ab', { metalness: .7, roughness: .3 })); heat.position.set(0.25, 0.8, 0); g.add(heat);
    var chip = box(0.7, 0.26, 1.1, M('#111')); chip.position.set(0.25, 0.63, 0); g.add(chip);
    var grn = M('#1a7a2e', { roughness: .6 });
    var tl = box(0.4, 0.4, 1.0, grn); tl.position.set(-1.1, 0.62, 0); g.add(tl);
    var tr = box(0.4, 0.4, 1.0, grn); tr.position.set(1.4, 0.62, 0); g.add(tr);
    var tb = box(1.1, 0.4, 0.4, grn); tb.position.set(-0.3, 0.62, -1.0); g.add(tb);
    var lm = legM(), inx = [-0.9, -0.6, -0.3, 0.0, 0.3, 0.6];
    for (var i = 0; i < inx.length; i++) { var l = box(0.05, 0.14, 0.05, lm); l.position.set(inx[i], 0.1, 1.05); g.add(l); }
    return { g: g, t: {
      ENA: V(-0.9, 0, 1.05), IN1: V(-0.6, 0, 1.05), IN2: V(-0.3, 0, 1.05), IN3: V(0.0, 0, 1.05), IN4: V(0.3, 0, 1.05), ENB: V(0.6, 0, 1.05),
      OUT1: V(-1.25, 0.42, -0.35), OUT2: V(-1.25, 0.42, 0.35), OUT3: V(1.55, 0.42, -0.35), OUT4: V(1.55, 0.42, 0.35),
      V12: V(-0.65, 0.42, -1.15), GND: V(-0.3, 0.42, -1.15), V5: V(0.05, 0.42, -1.15) } };
  }
  function cStrip() { // addressable LED strip (WS2812 / NeoPixel), 8 pixels
    var g = new THREE.Group();
    var strip = box(3.4, 0.12, 0.6, M('#15181c', { roughness: .6 })); strip.position.y = 0.46; g.add(strip);
    var cols = ['#ff2a2a', '#ff8a1e', '#ffd600', '#22e05a', '#00bcd4', '#1e88e5', '#8e24aa', '#ec407a'];
    for (var i = 0; i < 8; i++) { var m = new THREE.MeshStandardMaterial({ color: cols[i], emissive: cols[i], emissiveIntensity: .55, roughness: .3 }); pulse.push(m); var px = box(0.32, 0.1, 0.34, m); px.position.set(-1.4 + i * 0.4, 0.53, 0); g.add(px); }
    var lm = legM(), tz = [0.2, 0, -0.2];
    for (var j = 0; j < 3; j++) { var l = box(0.06, 0.16, 0.06, lm); l.position.set(-1.78, 0.42, tz[j]); g.add(l); }
    var s = label('DIN · 5V · GND', '#ffffff', 0.2); s.position.set(-1.78, 0.95, 0); g.add(s);
    return { g: g, t: { DIN: V(-1.78, 0.3, 0.2), V: V(-1.78, 0.3, 0), G: V(-1.78, 0.3, -0.2) } };
  }
  function cBluetooth() { // HC-05 Bluetooth serial module
    var g = new THREE.Group();
    var pcb = box(1.1, 0.1, 1.7, M('#1548a0')); pcb.position.y = 0.5; g.add(pcb);
    var shield = box(0.85, 0.32, 1.0, M('#c7ccd1', { metalness: .8, roughness: .25 })); shield.position.set(0, 0.69, -0.25); g.add(shield);
    var led = new THREE.MeshStandardMaterial({ color: '#2b74ff', emissive: '#2b74ff', emissiveIntensity: .6, roughness: .3 }); pulse.push(led);
    var dot = cyl(0.05, 0.05, 0.03, led); dot.position.set(0.35, 0.56, 0.5); g.add(dot);
    var lm = legM(), tz = [0.55, 0.33, 0.11, -0.11];
    for (var i = 0; i < 4; i++) { var l = box(0.06, 0.16, 0.06, lm); l.position.set(0.1, 0.42, tz[i]); g.add(l); }
    var s = label('HC-05  VCC·GND·TXD·RXD', '#1548a0', 0.2); s.position.set(0, 1.0, 0.3); g.add(s);
    return { g: g, t: { VCC: V(0.1, 0.3, 0.55), GND: V(0.1, 0.3, 0.33), TXD: V(0.1, 0.3, 0.11), RXD: V(0.1, 0.3, -0.11) } };
  }
  function cTransistor() { // 2N2222 NPN transistor (TO-92)
    var g = new THREE.Group(), blk = M('#1b1b1b', { roughness: .5 });
    var body = cyl(0.2, 0.2, 0.44, blk, 20); body.position.y = 0.55; g.add(body);
    var flat = box(0.42, 0.44, 0.04, blk); flat.position.set(0, 0.55, 0.18); g.add(flat);
    var lm = legM(), xs = [-0.13, 0, 0.13];
    for (var i = 0; i < xs.length; i++) { var l = cyl(0.022, 0.022, 0.5, lm, 8); l.position.set(xs[i], 0.25, 0.14); g.add(l); }
    var s = label('E B C', '#ffffff', 0.16); s.position.set(0, 0.18, 0.32); g.add(s);
    return { g: g, t: { E: V(-0.13, 0, 0.14), B: V(0, 0, 0.14), C: V(0.13, 0, 0.14) } };
  }
  var BUILD = { led: cLED, button: cButton, buzzer: cBuzzer, hcsr04: cHC, servo: cServo, pot: cPot, joystick: cJoystick, battery: cBattery, pir: cPIR, ldr: cLDR, rgb: cRGB, module: cModule, dht: cDHT, tmp36: cTMP36, dcmotor: cDCMotor, relay: cRelay, lcd: cLCD, laptop: cLaptop, l298n: cL298N, strip: cStrip, bluetooth: cBluetooth, transistor: cTransistor };

  function pinPos(n) { return DIG.hasOwnProperty(n) ? V(DIG[n], 0.53, -2.45) : V(PWR[n], 0.53, 2.45); }

  function wire(group, p1, p2, color, res, r) {
    r = r || 0.045;
    var d = p1.distanceTo(p2), lift = Math.min(0.55 + d * 0.17, 2.1), topY = Math.max(p1.y, p2.y) + lift;
    var L = function (t, y) { var v = p1.clone().lerp(p2, t); v.y = y; return v; };
    var pts = [p1.clone(), V(p1.x, p1.y + lift * 0.4, p1.z), L(0.3, topY * 0.94), L(0.5, topY), L(0.7, topY * 0.94), V(p2.x, p2.y + lift * 0.4, p2.z), p2.clone()];
    var cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    group.add(mesh(new THREE.TubeGeometry(cv, 72, r, 8, false), M(color, { roughness: .45 })));
    var ends = [p1, p2];
    for (var i = 0; i < ends.length; i++) { var e = cyl(r * 1.6, r * 1.6, 0.22, M('#151515'), 10); e.position.set(ends[i].x, ends[i].y + 0.11, ends[i].z); group.add(e); }
    if (res) {
      var at = cv.getPointAt(0.5), tg = cv.getTangentAt(0.5).normalize(), rg = new THREE.Group();
      var bodyr = cyl(0.09, 0.09, 0.5, M('#d8c49a', { roughness: .5 }), 16); rg.add(bodyr);
      var bands = [['#e53935', -0.13], ['#e53935', -0.05], ['#6d4c41', 0.03], ['#c9a227', 0.15]];
      for (var bi = 0; bi < bands.length; bi++) { var bd = cyl(0.095, 0.095, 0.04, M(bands[bi][0]), 16); bd.position.y = bands[bi][1]; rg.add(bd); }
      rg.position.copy(at); rg.quaternion.setFromUnitVectors(V(0, 1, 0), tg); group.add(rg);
      var s = label(typeof res === 'string' ? res : '220Ω', '#d8c49a', 0.22); s.position.copy(at).add(V(0, 0.32, 0)); group.add(s);
    }
  }

  /* ================= per-figure 3D instance ====================== */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }

  function tableHTML(b) {
    var rowHTML = function (r, feed) {
      return '<tr' + (feed ? ' class="feed"' : '') + '><td data-l="Component pin">' + esc(r[0]) + '</td><td class="pin" data-l="Arduino pin">' + esc(r[1]) +
        '</td><td data-l="Wire"><i class="p3d-sw" style="background:' + COL[r[2]] + '"></i> ' + esc(CNAME[r[2]]) + '</td><td data-l="What it does">' + esc(r[3]) + '</td></tr>';
    };
    var out = '<table class="p3d-pins"><thead><tr><th>Component pin</th><th>Arduino pin</th><th>Wire</th><th>What it does</th></tr></thead><tbody>';
    for (var i = 0; i < FEED_ROWS.length; i++) out += rowHTML(FEED_ROWS[i], 1);
    for (var j = 0; j < b.rows.length; j++) out += rowHTML(b.rows[j]);
    out += '</tbody></table>';
    if (b.tips && b.tips.length) { out += '<ul class="p3d-tips">'; for (var k = 0; k < b.tips.length; k++) out += '<li>' + esc(b.tips[k]) + '</li>'; out += '</ul>'; }
    return out;
  }

  function webglOK() {
    try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); }
    catch (e) { return false; }
  }

  var threeState = 0; // 0 none, 1 loading, 2 ready, 3 failed
  var threeCbs = [];
  function injectScript(src, cb, onerr) { var s = document.createElement('script'); s.src = src; s.onload = cb; s.onerror = onerr; document.head.appendChild(s); }
  function loadThree(cb) {
    if (threeState === 2) return cb(true);
    if (threeState === 3) return cb(false);
    threeCbs.push(cb);
    if (threeState === 1) return;
    threeState = 1;
    var done = function (ok) { threeState = ok ? 2 : 3; if (ok) THREE = window.THREE; var q = threeCbs.slice(); threeCbs = []; for (var i = 0; i < q.length; i++) q[i](ok); };
    injectScript(THREE_BASE + 'three.min.js', function () {
      injectScript(THREE_BASE + 'OrbitControls.js', function () { done(!!(window.THREE && window.THREE.OrbitControls)); }, function () { done(false); });
    }, function () { done(false); });
  }

  function makeScene(stage, canvas, b, reduced) {
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    var scene = new THREE.Scene(); scene.background = new THREE.Color('#e9eef2');
    var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
    var controls = new THREE.OrbitControls(camera, canvas); controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.48; controls.minDistance = 4; controls.maxDistance = 34; controls.autoRotateSpeed = 1.2;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a9aa6, 0.75));
    var sun = new THREE.DirectionalLight(0xffffff, 0.85); sun.position.set(6, 14, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -12; sun.shadow.camera.right = 12; sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -12; sun.shadow.camera.near = 1; sun.shadow.camera.far = 40; sun.shadow.bias = -0.0005; scene.add(sun);
    var ground = mesh(new THREE.PlaneGeometry(80, 80), M('#dde3e8', { roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.005; ground.castShadow = false; scene.add(ground);
    scene.add(buildBench());

    /* the build */
    pulse = [];
    var proj = new THREE.Group(), terms = {};
    for (var i = 0; i < b.comps.length; i++) {
      var c = b.comps[i], built = BUILD[c.type](c);
      built.g.position.set(c.x, c.table ? 0 : BB_TOP, c.table ? c.z : COMP_Z); if (c.rot) built.g.rotation.y = c.rot;
      built.g.updateMatrixWorld(true); proj.add(built.g);
      terms[c.id] = {}; for (var tk in built.t) { if (built.t.hasOwnProperty(tk)) terms[c.id][tk] = built.g.localToWorld(built.t[tk].clone()); }
      var s = label(c.label, '#ffffff', 0.3); s.position.set(c.x, (c.table ? 0 : BB_TOP) + (1.3 + (i % 3) * 0.5), (c.table ? c.z : COMP_Z) - 0.1); proj.add(s);
    }
    var used = {};
    var res = function (ref, other) {
      if (ref === 'usb') return V(-3.88, 0.61, -1.3);
      var k = ref[0], rest = ref.slice(2);
      if (k === 'p') return pinPos(rest);
      if (k === 't') { var parts = rest.split('.'); return terms[parts[0]][parts[1]].clone(); }
      var seg = rest.split('@'), rl = seg[0], xs = seg[1];
      var x = xs !== undefined ? parseFloat(xs) : other.x; x = Math.max(-3.3, Math.min(3.3, x)); return V(x, 0.37, RAIL[rl]);
    };
    var allWires = FEEDS.concat(b.wires);
    for (var w = 0; w < allWires.length; w++) {
      var ww = allWires[w], a = res(ww[0]), bb = res(ww[1], a);
      wire(proj, a, bb, COL[ww[2]], ww[3], ww[0] === 'usb' ? 0.07 : 0.045);
      var ends = [ww[0], ww[1]];
      for (var e = 0; e < ends.length; e++) if (ends[e].indexOf('p:') === 0) used[ends[e].slice(2)] = COL[ww[2]];
    }
    var usedKeys = Object.keys(used).sort(function (a2, b2) { return pinPos(a2).x - pinPos(b2).x; });
    for (var u = 0; u < usedKeys.length; u++) {
      var n = usedKeys[u], col = used[n], pp = pinPos(n), front = pp.z > 0;
      var ring = mesh(new THREE.TorusGeometry(0.1, 0.03, 8, 20), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .5 })); ring.rotation.x = Math.PI / 2; ring.position.set(pp.x, 0.54, pp.z); proj.add(ring);
      var lbl = label((n === 'GNDT' || n === 'GND2') ? 'GND' : n, col, 0.27); lbl.position.set(pp.x, front ? 1.0 : 0.9 + (u % 3) * 0.4, pp.z + (front ? 0.35 : -0.05)); proj.add(lbl);
    }
    scene.add(proj);

    function resetView() {
      var f = camera.aspect < 0.8 ? 1.45 : camera.aspect < 1.2 ? 1.2 : 1;
      var vw = b.view || {}, z = vw.zoom || 1, tx = vw.x != null ? vw.x : 0.4, ty = 0.3, tz = vw.z != null ? vw.z : -4.4;
      controls.target.set(tx, ty, tz); camera.position.set(tx + 3.4 * f * z, ty + 7.4 * f * z, tz + 7.2 * f * z); controls.update();
    }
    function resize() { var w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    resize(); resetView();
    var clock = new THREE.Clock(), raf = 0, running = true;
    function loop() { if (!running) return; var t = clock.getElapsedTime(); if (!reduced) for (var m = 0; m < pulse.length; m++) pulse[m].emissiveIntensity = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 3)); controls.update(); renderer.render(scene, camera); raf = requestAnimationFrame(loop); }
    loop();
    var ro = (window.ResizeObserver) ? new ResizeObserver(resize) : null; if (ro) ro.observe(stage); else window.addEventListener('resize', resize);
    return {
      resetView: resetView,
      setSpin: function (on) { controls.autoRotate = on && !reduced; },
      destroy: function () { running = false; cancelAnimationFrame(raf); if (ro) ro.disconnect(); else window.removeEventListener('resize', resize); try { renderer.dispose(); } catch (e) {} }
    };
  }

  /* ---------------- public: mount a figure ----------------------- */
  function mount(fig) {
    if (!fig || fig.dataset.p3dMounted) return;
    var id = fig.getAttribute('data-build');
    var b = BUILDS[id];
    if (!b) return; // no 3D definition yet for this build — leave the SVG as-is
    fig.dataset.p3dMounted = '1';

    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var stage = fig.querySelector('.p3d-stage');
    var canvas = fig.querySelector('.p3d-canvas');
    var hud = fig.querySelector('.p3d-hud');
    var tableHost = fig.querySelector('.p3d-table');
    var fallback = fig.querySelector('.p3d-fallback');

    if (tableHost) tableHost.innerHTML = tableHTML(b); // table shows even without 3D

    var loadNote = fig.querySelector('.p3d-load');
    if (!webglOK() || !stage || !canvas) { if (loadNote) loadNote.remove(); return; } // keep SVG fallback visible

    loadThree(function (ok) {
      if (!ok) { if (loadNote) loadNote.remove(); return; } // SVG stays
      var inst;
      try { inst = makeScene(stage, canvas, b, reduced); }
      catch (e) { if (loadNote) loadNote.remove(); return; } // SVG stays
      // 3D is live: reveal canvas + controls, hide the flat fallback
      if (fallback) fallback.hidden = true;
      canvas.hidden = false;
      if (hud) hud.hidden = false;
      if (loadNote) loadNote.remove();
      fig._p3d = inst;
      var spinBtn = fig.querySelector('.p3d-spin'), resetBtn = fig.querySelector('.p3d-reset');
      if (resetBtn) resetBtn.addEventListener('click', function () { inst.resetView(); });
      if (spinBtn) spinBtn.addEventListener('click', function () {
        var on = spinBtn.getAttribute('aria-pressed') !== 'true'; inst.setSpin(on);
        spinBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); spinBtn.textContent = on ? 'Stop' : 'Spin';
      });
    });
  }

  function unmountAll(root) {
    var figs = (root || document).querySelectorAll('.p3d[data-p3d-mounted]');
    for (var i = 0; i < figs.length; i++) { var f = figs[i]; if (f._p3d) { f._p3d.destroy(); f._p3d = null; } delete f.dataset.p3dMounted; }
  }

  return { mount: mount, unmountAll: unmountAll, has: function (id) { return !!BUILDS[id]; }, BUILDS: BUILDS };
})();
