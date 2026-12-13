/* ═══════════════════════════════════════════════════════════════
   Circuit Lab — lesson definitions (single source of truth)
   Loaded by index.html as a classic <script> (shares the top-level
   scope, so `LESSONS` is visible to the main script), and required by
   circuit-lab/build/gen-sketches.cjs in CI to emit the .ino files that
   get compiled to hex. Keep this free of DOM/runtime references at the
   top level — step()/press() may reference runtime globals, but those
   run only in the browser, never during the build.
   ─────────────────────────────────────────────────────────────── */
const kw=t=>({t:'kw',v:t}), fn=t=>({t:'fn',v:t}), cm=t=>({t:'cm',v:t}), str=t=>({t:'str',v:t}), txt=t=>({t:'txt',v:t}), P=key=>({t:'param',key});

/* Morse timeline helper (used by the Morse lesson's step()). */
const MORSE={A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..','0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.'};
function morseSegments(msg){
  const segs=[]; msg=String(msg||'').toUpperCase();
  for(let i=0;i<msg.length;i++){ const ch=msg[i];
    if(ch===' '){ segs.push({on:false,units:7}); continue; }
    const m=MORSE[ch]; if(!m) continue;
    for(let j=0;j<m.length;j++){ segs.push({on:true,units:m[j]==='.'?1:3}); segs.push({on:false,units:1}); }
    segs.push({on:false,units:2});   // letter gap → 3 total after the trailing intra gap
  }
  return segs.length?segs:[{on:false,units:1}];
}

const LESSONS = [
  /* 1 ─ BLINK ─────────────────────────────── */
  { id:'blink', name:'Blink an LED', components:['ledBoard','ledRed','wireRed'],
    blurb:'<b>Digital output.</b> Pin 13 turns on and off. Shorten the delays to blink faster — <code>delay()</code> controls time.',
    params:{ onTime:{label:'LED on (ms)',min:50,max:2000,step:50,value:500}, offTime:{label:'LED off (ms)',min:50,max:2000,step:50,value:500} },
    code:p=>[
      kw('void '),fn('setup'),txt('() {\n  '),fn('pinMode'),txt('(13, '),kw('OUTPUT'),txt(');\n}\n\n'),
      kw('void '),fn('loop'),txt('() {\n'),
      txt('  '),fn('digitalWrite'),txt('(13, '),kw('HIGH'),txt(');  '),cm('// LED on\n'),
      txt('  '),fn('delay'),txt('('),P('onTime'),txt(');\n'),
      txt('  '),fn('digitalWrite'),txt('(13, '),kw('LOW'),txt(');   '),cm('// LED off\n'),
      txt('  '),fn('delay'),txt('('),P('offTime'),txt(');\n}')],
    avr:{leds:[{pin:13,targets:['ledBoard','ledRed']}]},
    step(p,t){ const ph=t%(p.onTime+p.offTime), on=ph<p.onTime; return {leds:{ledBoard:on?1:0,ledRed:on?1:0}, serial:on?'LED: ON':'LED: OFF'}; } },

  /* 2 ─ BREATHING / PWM ───────────────────── */
  { id:'fade', name:'Breathing LED', components:['ledBoard','ledRed','wireRed'],
    blurb:'<b>PWM — analog output.</b> <code>analogWrite()</code> sets brightness 0–255, so the LED fades like it is breathing. (Use a ~ pin such as 9 on a real Uno.)',
    params:{ speed:{label:'Breathing speed',min:1,max:10,step:1,value:4}, maxBright:{label:'Max brightness (0–255)',min:30,max:255,step:5,value:255} },
    code:p=>[
      kw('void '),fn('setup'),txt('() {\n  '),fn('pinMode'),txt('(9, '),kw('OUTPUT'),txt(');\n}\n\n'),
      kw('void '),fn('loop'),txt('() {\n'),
      txt('  '),kw('for '),txt('('),kw('int '),txt('b = 0; b <= '),P('maxBright'),txt('; b++) {\n'),
      txt('    '),fn('analogWrite'),txt('(9, b);\n    '),fn('delay'),txt('('),P('speed'),txt(');\n  }\n'),
      txt('  '),kw('for '),txt('('),kw('int '),txt('b = '),P('maxBright'),txt('; b >= 0; b--) {\n'),
      txt('    '),fn('analogWrite'),txt('(9, b);\n    '),fn('delay'),txt('('),P('speed'),txt(');\n  }\n}')],
    avr:{leds:[{pin:9,targets:['ledBoard','ledRed'],pwm:true}]},
    step(p,t){ const cyc=(255/p.speed)*2*10, ph=(t%cyc)/cyc, tri=ph<.5?ph*2:(1-ph)*2, b=tri*p.maxBright; return {leds:{ledBoard:b/255,ledRed:b/255}, serial:'brightness: '+Math.round(b)}; } },

  /* 3 ─ TRAFFIC LIGHT ─────────────────────── */
  { id:'traffic', name:'Traffic light', components:['ledRed','ledYellow','ledGreen','wireRed','wireYellow','wireGreen'],
    blurb:'<b>Sequencing with 3 LEDs.</b> Code runs top to bottom, then repeats. Change each light\'s time and watch the pattern shift.',
    params:{ greenTime:{label:'Green (ms)',min:300,max:4000,step:100,value:2000}, yellowTime:{label:'Yellow (ms)',min:200,max:2000,step:100,value:600}, redTime:{label:'Red (ms)',min:300,max:4000,step:100,value:2000} },
    code:p=>[
      kw('int '),txt('R=13, Y=12, G=11;\n\n'),
      kw('void '),fn('setup'),txt('() {\n  '),fn('pinMode'),txt('(R,'),kw('OUTPUT'),txt('); '),fn('pinMode'),txt('(Y,'),kw('OUTPUT'),txt('); '),fn('pinMode'),txt('(G,'),kw('OUTPUT'),txt(');\n}\n\n'),
      kw('void '),fn('loop'),txt('() {\n'),
      txt('  '),fn('set'),txt('('),kw('HIGH'),txt(','),kw('LOW'),txt(','),kw('LOW'),txt(');  '),cm('// red\n  '),fn('delay'),txt('('),P('redTime'),txt(');\n'),
      txt('  '),fn('set'),txt('('),kw('LOW'),txt(','),kw('LOW'),txt(','),kw('HIGH'),txt(');  '),cm('// green\n  '),fn('delay'),txt('('),P('greenTime'),txt(');\n'),
      txt('  '),fn('set'),txt('('),kw('LOW'),txt(','),kw('HIGH'),txt(','),kw('LOW'),txt(');  '),cm('// yellow\n  '),fn('delay'),txt('('),P('yellowTime'),txt(');\n}\n\n'),
      kw('void '),fn('set'),txt('('),kw('int '),txt('r,'),kw('int '),txt('y,'),kw('int '),txt('g) {\n  '),fn('digitalWrite'),txt('(R,r); '),fn('digitalWrite'),txt('(Y,y); '),fn('digitalWrite'),txt('(G,g);\n}')],
    avr:{leds:[{pin:13,targets:['ledRed']},{pin:12,targets:['ledYellow']},{pin:11,targets:['ledGreen']}]},
    step(p,t){ const tot=p.redTime+p.greenTime+p.yellowTime, ph=t%tot; let r=0,y=0,g=0,l=''; if(ph<p.redTime){r=1;l='RED — stop';} else if(ph<p.redTime+p.greenTime){g=1;l='GREEN — go';} else {y=1;l='YELLOW — slow';} return {leds:{ledRed:r,ledYellow:y,ledGreen:g}, serial:l}; } },

  /* 4 ─ RGB MIXER ─────────────────────────── */
  { id:'rgb', name:'RGB mixer', components:['rgbLed'],
    blurb:'<b>Mix colours with PWM.</b> Three <code>analogWrite()</code> values — red, green, blue — blend into any colour on one RGB LED.',
    params:{ r:{label:'Red (0–255)',min:0,max:255,step:5,value:180}, g:{label:'Green (0–255)',min:0,max:255,step:5,value:40}, b:{label:'Blue (0–255)',min:0,max:255,step:5,value:170} },
    code:p=>[
      kw('void '),fn('setup'),txt('() {\n  '),fn('pinMode'),txt('(9,'),kw('OUTPUT'),txt('); '),fn('pinMode'),txt('(10,'),kw('OUTPUT'),txt('); '),fn('pinMode'),txt('(11,'),kw('OUTPUT'),txt(');\n}\n\n'),
      kw('void '),fn('loop'),txt('() {\n'),
      txt('  '),fn('analogWrite'),txt('(9,  '),P('r'),txt(');  '),cm('// red\n'),
      txt('  '),fn('analogWrite'),txt('(10, '),P('g'),txt(');  '),cm('// green\n'),
      txt('  '),fn('analogWrite'),txt('(11, '),P('b'),txt(');  '),cm('// blue\n}')],
    avr:{ rgb:{r:9,g:10,b:11,target:'rgbLed'} },
    step(p){ return {rgb:{r:p.r,g:p.g,b:p.b}, serial:'R '+p.r+'  G '+p.g+'  B '+p.b}; } },

  /* 5 ─ SERVO SWEEP ───────────────────────── */
  { id:'servo', name:'Servo sweep', components:['servo'],
    blurb:'<b>Move a servo motor.</b> The Servo library turns an angle (0–180°) into timed pulses. Change the sweep range and the delay between steps.',
    params:{ fromA:{label:'From angle (°)',min:0,max:180,step:5,value:0}, toA:{label:'To angle (°)',min:0,max:180,step:5,value:180}, speed:{label:'Delay per step (ms)',min:1,max:30,step:1,value:8} },
    code:p=>[
      txt('#include <Servo.h>\nServo myServo;\n\n'),
      kw('void '),fn('setup'),txt('() {\n  myServo.'),fn('attach'),txt('(9);\n}\n\n'),
      kw('void '),fn('loop'),txt('() {\n'),
      txt('  '),kw('for '),txt('('),kw('int '),txt('a = '),P('fromA'),txt('; a <= '),P('toA'),txt('; a++) {\n'),
      txt('    myServo.'),fn('write'),txt('(a);\n    '),fn('delay'),txt('('),P('speed'),txt(');\n  }\n'),
      txt('  '),kw('for '),txt('('),kw('int '),txt('a = '),P('toA'),txt('; a >= '),P('fromA'),txt('; a--) {\n'),
      txt('    myServo.'),fn('write'),txt('(a);\n    '),fn('delay'),txt('('),P('speed'),txt(');\n  }\n}')],
    avr:{ servo:{pin:9,target:'servoArm'} },
    step(p,t){ const lo=Math.min(p.fromA,p.toA), hi=Math.max(p.fromA,p.toA), span=Math.max(1,hi-lo);
      const half=span*p.speed, full=half*2, ph=t%full;
      const a = ph<half ? lo+(ph/half)*span : hi-((ph-half)/half)*span;
      return {servo:a, serial:'angle: '+Math.round(a)+'°'}; } },

  /* 6 ─ KNOB → SERVO (potentiometer input) ── */
  { id:'knobservo', name:'Knob → servo', components:['pot','servo'],
    blurb:'<b>Read a knob, move a servo.</b> <code>analogRead()</code> turns the potentiometer into 0–1023; <code>map()</code> scales it to 0–180° for the servo. <b>Drag the knob</b> in the circuit!',
    inputs:{ pot:{label:'Potentiometer — drag the knob',min:0,max:1023,step:1,value:512} },
    params:{},
    code:p=>[
      txt('#include <Servo.h>\nServo myServo;\n\n'),
      kw('void '),fn('setup'),txt('() {\n  myServo.'),fn('attach'),txt('(9);\n}\n\n'),
      kw('void '),fn('loop'),txt('() {\n'),
      txt('  '),kw('int '),txt('v = '),fn('analogRead'),txt('(A0);        '),cm('// knob 0–1023\n'),
      txt('  '),kw('int '),txt('a = '),fn('map'),txt('(v, 0, 1023, 0, 180);\n'),
      txt('  myServo.'),fn('write'),txt('(a);\n  '),fn('delay'),txt('(15);\n}')],
    avr:{ servo:{pin:9,target:'servoArm'}, pot:{channel:0,from:'pot'} },
    step(p,t,io){ const v=io.pot||0, a=Math.round(v/1023*180); return {servo:a, serial:'knob '+v+' → '+a+'°'}; } },

  /* 7 ─ BUZZER MELODY (tone) ──────────────── */
  { id:'buzzer', name:'Buzzer melody', components:['buzzer'],
    blurb:'<b>Make sound with <code>tone()</code>.</b> <code>tone(pin, frequency)</code> plays a note. This plays a little scale — change the tempo. 🔊 Turn your volume on!',
    params:{ tempo:{label:'Note length (ms)',min:120,max:600,step:20,value:240} },
    code:p=>[
      kw('int '),txt('melody[] = {262, 294, 330, 349, 392, 440, 494, 523};\n\n'),
      kw('void '),fn('setup'),txt('() {\n  '),fn('pinMode'),txt('(8, '),kw('OUTPUT'),txt(');\n}\n\n'),
      kw('void '),fn('loop'),txt('() {\n'),
      txt('  '),kw('for '),txt('('),kw('int '),txt('i = 0; i < 8; i++) {\n'),
      txt('    '),fn('tone'),txt('(8, melody[i]);\n    '),fn('delay'),txt('('),P('tempo'),txt(');\n'),
      txt('    '),fn('noTone'),txt('(8);\n    '),fn('delay'),txt('(40);\n  }\n}')],
    avr:{ tone:{pin:8,target:'buzzer'} },
    step(p,t){ const melody=[262,294,330,349,392,440,494,523], unit=p.tempo+40, i=Math.floor(t/unit)%8, ph=t%unit, on=ph<p.tempo, f=on?melody[i]:0;
      return {tone:f, serial:on?('tone '+melody[i]+' Hz'):'rest'}; } },

  /* 8 ─ BUTTON → LED (digital input) ──────── */
  { id:'button', name:'Button → LED', components:['button','ledRed','wireRed'],
    blurb:'<b>Digital input.</b> A push button with <code>INPUT_PULLUP</code> reads HIGH normally, LOW when pressed. <b>Hold the button</b> (in the circuit, or the panel) to light the LED.',
    inputs:{ press:{type:'button', label:'⏺ Hold to press the button'} },
    params:{},
    code:p=>[
      kw('void '),fn('setup'),txt('() {\n  '),fn('pinMode'),txt('(2, '),kw('INPUT_PULLUP'),txt(');\n  '),fn('pinMode'),txt('(13, '),kw('OUTPUT'),txt(');\n}\n\n'),
      kw('void '),fn('loop'),txt('() {\n'),
      txt('  '),kw('if '),txt('('),fn('digitalRead'),txt('(2) == '),kw('LOW'),txt(') {   '),cm('// pressed\n'),
      txt('    '),fn('digitalWrite'),txt('(13, '),kw('HIGH'),txt(');\n  } '),kw('else '),txt('{\n    '),fn('digitalWrite'),txt('(13, '),kw('LOW'),txt(');\n  }\n}')],
    avr:{ leds:[{pin:13,targets:['ledRed']}], inputs:[{pin:2,from:'press',active:'low'}] },
    step(p,t,io){ const on=io.press?1:0; return {leds:{ledRed:on}, serial:on?'button pressed → LED on':'button up → LED off'}; } },

  /* 9 ─ DICE ROLL (button + random) ───────── */
  { id:'dice', name:'Dice roll', components:['button','dice'],
    blurb:'<b>Random + a button.</b> Press to roll — the Arduino picks a random number 1–6 with <code>random()</code> and lights the dice pips. Press the button to roll! 🎲',
    inputs:{ roll:{type:'button', label:'🎲 Roll the dice'} },
    params:{},
    code:p=>[ txt(
`int pips[7] = {3, 4, 5, 6, 7, 8, 9};   // one LED per pip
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
}`) ],
    avr:{ supported:false },
    press(key){ if(key==='roll') diceRoll(); },
    step(p,t,io){ return {dice:diceValue(), serial:diceSerial()}; } },

  /* 10 ─ LIGHT SENSOR / NIGHT-LIGHT (LDR) ─── */
  { id:'nightlight', name:'Light sensor', components:['ldr','ledRed','wireRed'],
    blurb:'<b>Analog sensor input.</b> A photoresistor (LDR) reads the light level with <code>analogRead()</code>. When it gets dark, switch the LED on — an automatic night-light. Drag the light slider.',
    inputs:{ light:{type:'slider', label:'Light level (0 dark → 1023 bright)', min:0, max:1023, step:1, value:700} },
    params:{ threshold:{label:'Dark threshold', min:50, max:950, step:10, value:400} },
    code:p=>[
      kw('void '),fn('setup'),txt('() {\n  '),fn('pinMode'),txt('(13, '),kw('OUTPUT'),txt(');\n}\n\n'),
      kw('void '),fn('loop'),txt('() {\n'),
      txt('  '),kw('int '),txt('light = '),fn('analogRead'),txt('(A0);\n'),
      txt('  '),kw('if '),txt('(light < '),P('threshold'),txt(') {   '),cm('// dark\n'),
      txt('    '),fn('digitalWrite'),txt('(13, '),kw('HIGH'),txt(');\n  } '),kw('else '),txt('{\n    '),fn('digitalWrite'),txt('(13, '),kw('LOW'),txt(');\n  }\n}')],
    avr:{ leds:[{pin:13,targets:['ledRed']}], pot:{channel:0,from:'light'} },
    step(p,t,io){ const dark=(io.light||0)<p.threshold; return {leds:{ledRed:dark?1:0}, serial:'light '+(io.light||0)+(dark?' → dark, LED on':' → bright, LED off')}; } },

  /* 11 ─ MOTION ALARM (PIR) ───────────────── */
  { id:'motion', name:'Motion alarm', components:['pir','ledRed','buzzer','wireRed'],
    blurb:'<b>Motion sensor (PIR).</b> A PIR outputs HIGH when it sees movement. Flip "motion detected" and the alarm — LED + buzzer — goes off.',
    inputs:{ motion:{type:'toggle', label:'Motion detected'} },
    params:{},
    code:p=>[
      kw('void '),fn('setup'),txt('() {\n  '),fn('pinMode'),txt('(2, '),kw('INPUT'),txt(');\n  '),fn('pinMode'),txt('(13, '),kw('OUTPUT'),txt(');\n}\n\n'),
      kw('void '),fn('loop'),txt('() {\n'),
      txt('  '),kw('if '),txt('('),fn('digitalRead'),txt('(2) == '),kw('HIGH'),txt(') {   '),cm('// motion!\n'),
      txt('    '),fn('digitalWrite'),txt('(13, '),kw('HIGH'),txt('); '),fn('tone'),txt('(8, 880);\n  } '),kw('else '),txt('{\n    '),fn('digitalWrite'),txt('(13, '),kw('LOW'),txt('); '),fn('noTone'),txt('(8);\n  }\n}')],
    avr:{ leds:[{pin:13,targets:['ledRed']}], inputs:[{pin:2,from:'motion',active:'high'}], tone:{pin:8,target:'buzzer'} },
    step(p,t,io){ const m=io.motion?1:0; return {leds:{ledRed:m}, tone:m?880:0, serial:m?'⚠ MOTION! alarm on':'all clear'}; } },

  /* 12 ─ DISTANCE RANGER (ultrasonic) ─────── */
  { id:'ranger', name:'Distance ranger', components:['ultrasonic','buzzer'],
    blurb:'<b>Ultrasonic distance (HC-SR04).</b> It pings and times the echo to measure distance. The closer the object, the faster the beeps. Drag the object nearer or farther.',
    inputs:{ distance:{type:'slider', label:'Object distance (cm)', min:2, max:200, step:1, value:100} },
    params:{},
    code:p=>[ txt(
`int trigPin = 9, echoPin = 10, buzzer = 8;
long duration; int cm;

void setup() {
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
  pinMode(buzzer, OUTPUT);
}

void loop() {
  digitalWrite(trigPin, LOW);  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH); delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  duration = pulseIn(echoPin, HIGH);
  cm = duration / 58;                 // distance in cm
  if (cm < 20) tone(buzzer, 1000);
  else noTone(buzzer);
  delay(60);
}`) ],
    avr:{ supported:false },
    step(p,t,io){ const d=io.distance||0, beep=d<60, period=Math.max(120,d*4), on=beep?((t%period)<60):false;
      return {tone:on?1000:0, serial:d+' cm'+(d<20?' — CLOSE!':'')}; } },

  /* 13 ─ WEATHER (DHT11 temp/humidity) ────── */
  { id:'weather', name:'Weather sensor', components:['dht','oledWrap'],
    blurb:'<b>Temperature & humidity (DHT11).</b> Reads temp and humidity and prints them on the OLED. Drag the sliders to change the conditions.',
    inputs:{ temp:{type:'slider', label:'Temperature (°C)', min:0, max:50, step:1, value:24}, humidity:{type:'slider', label:'Humidity (%)', min:10, max:100, step:1, value:55} },
    params:{},
    code:p=>[ txt(
`#include <Wire.h>
#include <DHT.h>
#include <Adafruit_SSD1306.h>

DHT dht(2, DHT11);
Adafruit_SSD1306 display(128, 64, &Wire);

void setup() {
  dht.begin();
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(1);
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  display.clearDisplay();
  display.setCursor(0, 0);
  display.print("Temp "); display.println(t);
  display.print("Hum  "); display.println(h);
  display.display();
  delay(1000);
}`) ],
    avr:{ supported:false },
    step(p,t,io){ return {oled:{lines:['Temp '+(io.temp||0)+' C','Hum  '+(io.humidity||0)+' %']}, serial:'T='+(io.temp||0)+'C  H='+(io.humidity||0)+'%'}; } },

  /* 14 ─ OLED SCREEN ───────────────────────── */
  /* ── DC MOTOR + L298N ──────────────────────── */
  { id:'motor', name:'DC motor + L298N', components:['l298n','motorA'],
    blurb:'<b>Spin a DC motor with an L298N driver.</b> IN1/IN2 set the direction, the ENA pin sets the speed with PWM. The code demo spins forward then reverse — in Guided, pick a direction and speed yourself.',
    inputs:{ dir:{type:'choice', label:'Direction', options:[{v:'F',label:'Forward'},{v:'R',label:'Reverse'},{v:'S',label:'Stop'}], value:'F'} },
    params:{ speed:{label:'Speed (0–255)', min:0, max:255, step:5, value:200} },
    code:p=>[
      kw('int '),txt('IN1=2, IN2=3, ENA=9;\n\n'),
      kw('void '),fn('setup'),txt('() {\n  '),fn('pinMode'),txt('(IN1,'),kw('OUTPUT'),txt('); '),fn('pinMode'),txt('(IN2,'),kw('OUTPUT'),txt('); '),fn('pinMode'),txt('(ENA,'),kw('OUTPUT'),txt(');\n}\n\n'),
      kw('void '),fn('loop'),txt('() {\n'),
      txt('  '),fn('analogWrite'),txt('(ENA, '),P('speed'),txt(');\n'),
      txt('  '),fn('digitalWrite'),txt('(IN1,'),kw('HIGH'),txt('); '),fn('digitalWrite'),txt('(IN2,'),kw('LOW'),txt(');  '),cm('// forward\n  '),fn('delay'),txt('(1500);\n'),
      txt('  '),fn('digitalWrite'),txt('(IN1,'),kw('LOW'),txt(');  '),fn('digitalWrite'),txt('(IN2,'),kw('HIGH'),txt('); '),cm('// reverse\n  '),fn('delay'),txt('(1500);\n}')],
    avr:{ motors:[{in1:2,in2:3,en:9,id:'A'}] },
    step(p,t,io){ const s=p.speed/255, spd= io.dir==='F'? s : io.dir==='R'? -s : 0;
      return {motorA:spd, serial: io.dir==='S'?'motor: stopped':('motor: '+(spd>0?'forward':'reverse')+' @ '+p.speed)}; } },

  /* ── DRIVE A ROBOT (two motors) ────────────── */
  { id:'robot', name:'Drive a robot', components:['l298n','robotFloor','robot'],
    blurb:'<b>Two motors make a robot!</b> One motor per wheel. Drive both wheels forward to go straight, or one forward and one back to spin on the spot. Use the drive buttons.',
    inputs:{ drive:{type:'choice', label:'Drive', options:[{v:'F',label:'▲ Forward'},{v:'L',label:'◀ Left'},{v:'S',label:'■ Stop'},{v:'R',label:'Right ▶'},{v:'B',label:'▼ Back'}], value:'S'} },
    params:{},
    code:p=>[ txt(
`int ENA = 9,  IN1 = 2, IN2 = 3;    // left motor
int ENB = 10, IN3 = 4, IN4 = 5;    // right motor

void setup() {
  pinMode(ENA, OUTPUT); pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(ENB, OUTPUT); pinMode(IN3, OUTPUT); pinMode(IN4, OUTPUT);
}

void drive(int l, int r) {
  digitalWrite(IN1, l > 0); digitalWrite(IN2, l < 0); analogWrite(ENA, abs(l));
  digitalWrite(IN3, r > 0); digitalWrite(IN4, r < 0); analogWrite(ENB, abs(r));
}

void loop() {
  drive(200, 200);   // both wheels forward
}`) ],
    avr:{ supported:false },
    step(p,t,io){ let l=0,r=0; const d=io.drive;
      if(d==='F'){l=1;r=1;} else if(d==='B'){l=-1;r=-1;} else if(d==='L'){l=-0.7;r=0.7;} else if(d==='R'){l=0.7;r=-0.7;}
      return {robot:{left:l,right:r}, serial:'drive: '+({F:'forward',B:'reverse',L:'spin left',R:'spin right',S:'stopped'}[d])}; } },

  /* ── OBSTACLE AVOIDER (ultrasonic + motors) ── */
  { id:'obstacle', name:'Obstacle avoider', components:['robotFloor','robot','obstacle'],
    blurb:'<b>A self-driving robot!</b> An ultrasonic sensor measures the distance ahead; when something gets close, the robot stops going forward and turns to avoid it. Drag the wall nearer.',
    inputs:{ distance:{type:'slider', label:'Distance to wall (cm)', min:5, max:120, step:1, value:80} },
    params:{ stopAt:{label:'Turn within (cm)', min:10, max:60, step:5, value:25} },
    code:p=>[ txt(
`int trigPin = 11, echoPin = 12;
int ENA = 9, IN1 = 2, IN2 = 3, ENB = 10, IN3 = 4, IN4 = 5;

void setup() {
  pinMode(trigPin, OUTPUT); pinMode(echoPin, INPUT);
  pinMode(ENA, OUTPUT); pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(ENB, OUTPUT); pinMode(IN3, OUTPUT); pinMode(IN4, OUTPUT);
}

int readDistance() {
  digitalWrite(trigPin, LOW);  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH); delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  return pulseIn(echoPin, HIGH) / 58;
}

void drive(int l, int r) {
  digitalWrite(IN1, l > 0); digitalWrite(IN2, l < 0); analogWrite(ENA, abs(l));
  digitalWrite(IN3, r > 0); digitalWrite(IN4, r < 0); analogWrite(ENB, abs(r));
}

void loop() {
  int cm = readDistance();
  if (cm < `), P('stopAt'), txt(`) drive(200, -200);   // turn away
  else drive(200, 200);                     // go forward
}`) ],
    avr:{ supported:false },
    step(p,t,io){ const d=io.distance, close=d<p.stopAt;
      return {robot: close?{left:0.9,right:-0.9}:{left:1,right:1}, obstacle:d, serial: close?('wall '+d+'cm — turning!'):('clear ('+d+'cm) — forward')}; } },

  /* ── SECURITY: PASSWORD LOCK (keypad) ──────── */
  { id:'lock', name:'Password lock', components:['keypad','servo','buzzer'],
    blurb:'<b>Security agent: a keypad lock.</b> Tap the PIN on the keypad. Right code → the servo deadbolt opens and it beeps; wrong code → it buzzes and clears. Change the secret PIN below. (<code>*</code> clears, <code>#</code> submits.)',
    steps:[
      'The lock starts <b>closed</b> — the yellow servo bolt is shut.',
      'Tap the secret PIN on the keypad. The starting code is <b>1&nbsp;2&nbsp;3&nbsp;4</b>.',
      'After 4 digits it checks by itself: right code → the bolt swings open with a happy beep ✓.',
      'Wrong code buzzes and clears. Tap <b>*</b> to clear, or <b>#</b> to submit early.',
      'Change the <b>Secret PIN</b> box below to set your own code, then try it!'
    ],
    params:{ pin:{label:'Secret PIN', type:'text', value:'1234'} },
    code:p=>[ txt(
`#include <Keypad.h>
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
String secret = "`), P('pin'), txt(`";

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
}`) ],
    avr:{ supported:false },
    step(p,t,io){ return { servo: (typeof lock!=='undefined'&&lock.unlocked)?92:4,
      serial: (typeof lock==='undefined')?'' : lock.unlocked?'UNLOCKED ✓ — door open'
        : lock.wrong?'✗ wrong PIN — try again' : ('PIN: '+'•'.repeat(lock.entered.length)+'  (press #)') }; } },

  /* ── SECURITY: MORSE CODE ──────────────────── */
  { id:'morse', name:'Morse code', components:['ledBoard','ledRed','buzzer'],
    blurb:'<b>Security agent: secret signals.</b> Blinks and beeps your message in Morse code — dots and dashes. Type a short word (letters/numbers) and set the speed. The same code flashes on a real LED + buzzer.',
    params:{ message:{label:'Message', type:'text', value:'SOS'}, unit:{label:'Dot length (ms)', min:120, max:500, step:20, value:250} },
    code:p=>[ txt(
`int LED = 13, BUZZER = 8;
const char* MSG = "`), P('message'), txt(`";
int UNIT = `), P('unit'), txt(`;   // dot length (ms)

const char* morse(char c) {
  switch (c) {
    case 'A': return ".-";    case 'B': return "-...";  case 'C': return "-.-.";
    case 'D': return "-..";   case 'E': return ".";     case 'F': return "..-.";
    case 'G': return "--.";   case 'H': return "....";  case 'I': return "..";
    case 'J': return ".---";  case 'K': return "-.-";   case 'L': return ".-..";
    case 'M': return "--";    case 'N': return "-.";    case 'O': return "---";
    case 'P': return ".--.";  case 'Q': return "--.-";  case 'R': return ".-.";
    case 'S': return "...";   case 'T': return "-";     case 'U': return "..-";
    case 'V': return "...-";  case 'W': return ".--";   case 'X': return "-..-";
    case 'Y': return "-.--";  case 'Z': return "--..";
    case '0': return "-----"; case '1': return ".----"; case '2': return "..---";
    case '3': return "...--"; case '4': return "....-"; case '5': return ".....";
    case '6': return "-...."; case '7': return "--..."; case '8': return "---..";
    case '9': return "----.";
  }
  return "";
}

void mark(int units) {
  digitalWrite(LED, HIGH); tone(BUZZER, 600);
  delay(UNIT * units);
  digitalWrite(LED, LOW); noTone(BUZZER);
}

void setup() { pinMode(LED, OUTPUT); pinMode(BUZZER, OUTPUT); }

void loop() {
  for (int i = 0; MSG[i]; i++) {
    char c = toupper(MSG[i]);
    if (c == ' ') { delay(UNIT * 7); continue; }
    const char* m = morse(c);
    for (int j = 0; m[j]; j++) { mark(m[j] == '.' ? 1 : 3); delay(UNIT); }
    delay(UNIT * 2);
  }
  delay(UNIT * 7);
}`) ],
    avr:{ leds:[{pin:13,targets:['ledBoard','ledRed']}], tone:{pin:8,target:'buzzer'} },
    step(p,t,io){ const segs=morseSegments(p.message); let total=0; for(const s of segs) total+=s.units; total=total||1;
      let u=(t/p.unit)%total, acc=0, on=false;
      for(const s of segs){ if(u<acc+s.units){ on=s.on; break; } acc+=s.units; }
      return {leds:{ledBoard:on?1:0,ledRed:on?1:0}, tone:on?600:0, serial:'Morse: '+String(p.message||'').toUpperCase()}; } },

  /* ── SECURITY: PEOPLE COUNTER (ultrasonic) ── */
  { id:'counter', name:'People counter', components:['ultrasonic','oledWrap'],
    blurb:'<b>Security agent: count who passes.</b> Each time someone crosses the ultrasonic beam, the count goes up and shows on the OLED. Drag the object past the sensor to count it.',
    steps:[
      'The OLED screen shows the <b>count</b> — it starts at 0.',
      'Drag the <b>Object distance</b> slider <b>down</b> (the object moves toward the sensor), past the trip distance — that\'s one person walking in. Count goes up by 1.',
      'Drag it back <b>up</b> (the person walks away) to get ready for the next one.',
      'Do it again — each in-and-out adds <b>+1</b>. Holding it close does <b>not</b> keep counting.',
      'Change <b>Trip distance</b> to set how close someone must be to count.'
    ],
    inputs:{ distance:{type:'slider', label:'Object distance (cm)', min:5, max:200, step:1, value:150} },
    params:{ threshold:{label:'Trip distance (cm)', min:10, max:120, step:5, value:40} },
    code:p=>[ txt(
`#include <Wire.h>
#include <Adafruit_SSD1306.h>
Adafruit_SSD1306 display(128, 64, &Wire);

int trigPin = 9, echoPin = 10;
int count = 0;
bool inFront = false;

int readDistance() {
  digitalWrite(trigPin, LOW);  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH); delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  return pulseIn(echoPin, HIGH) / 58;
}

void setup() {
  pinMode(trigPin, OUTPUT); pinMode(echoPin, INPUT);
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.setTextColor(SSD1306_WHITE);
}

void loop() {
  int cm = readDistance();
  if (cm < `), P('threshold'), txt(` && !inFront) { inFront = true; count++; }
  if (cm >= `), P('threshold'), txt(`) inFront = false;
  display.clearDisplay();
  display.setCursor(0, 0);
  display.setTextSize(1); display.println("People:");
  display.setTextSize(3); display.println(count);
  display.display();
  delay(80);
}`) ],
    avr:{ supported:false },
    step(p,t,io){ const d=io.distance||999;
      if(typeof peopleState!=='undefined'){
        if(d<p.threshold && !peopleState.inFront){ peopleState.inFront=true; peopleState.count++; }
        if(d>=p.threshold) peopleState.inFront=false;
      }
      const c=(typeof peopleState!=='undefined')?peopleState.count:0;
      return {oled:{lines:['People:','  '+c]}, serial:d+' cm · counted '+c}; } },

  { id:'oled', name:'OLED screen', components:['oledWrap'],
    blurb:'<b>On-screen graphics.</b> Draws text + a counting number on a tiny OLED. The same Adafruit_GFX code runs on a real SSD1306 wired to your Uno R3.',
    params:{ message:{label:'Message on screen',type:'text',value:'TINKER!'}, step:{label:'Count by',min:1,max:25,step:1,value:1}, interval:{label:'Speed (ms per count)',min:100,max:1500,step:50,value:400} },
    code:p=>[ txt(
`#include <Wire.h>
#include <Adafruit_SSD1306.h>
Adafruit_SSD1306 display(128, 64, &Wire);
int count = 0;

void setup() {
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.setTextColor(SSD1306_WHITE);
}

void loop() {
  display.clearDisplay();
  display.setCursor(0, 0);
  display.setTextSize(1);
  display.println("`), P('message'), txt(`");
  display.setTextSize(3);
  display.println(count);
  display.display();
  count += `), P('step'), txt(`;
  delay(`), P('interval'), txt(`);
}`) ],
    avr:{supported:false},
    step(p,t){ const count=Math.floor(t/p.interval)*p.step; return {oled:{message:(p.message||'').toString().toUpperCase(),count}, serial:'count = '+count}; } }
];

/* Node (build) export — ignored in the browser. */
if (typeof module !== 'undefined' && module.exports) { module.exports = { LESSONS }; }

