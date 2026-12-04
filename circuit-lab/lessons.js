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
    code:p=>[
      kw('int '),txt('pips = 1;\n\n'),
      kw('void '),fn('setup'),txt('() {\n  '),fn('pinMode'),txt('(2, '),kw('INPUT_PULLUP'),txt(');\n  '),fn('randomSeed'),txt('('),fn('analogRead'),txt('(A0));\n}\n\n'),
      kw('void '),fn('loop'),txt('() {\n'),
      txt('  '),kw('if '),txt('('),fn('digitalRead'),txt('(2) == '),kw('LOW'),txt(') {\n'),
      txt('    pips = '),fn('random'),txt('(1, 7);   '),cm('// 1..6\n'),
      txt('    '),fn('showDice'),txt('(pips);\n    '),fn('delay'),txt('(300);\n  }\n}')],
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
    code:p=>[
      txt('long duration; int cm;\n\n'),
      kw('void '),fn('loop'),txt('() {\n'),
      txt('  '),fn('digitalWrite'),txt('(9, '),kw('HIGH'),txt('); '),fn('delayMicroseconds'),txt('(10); '),fn('digitalWrite'),txt('(9, '),kw('LOW'),txt(');\n'),
      txt('  duration = '),fn('pulseIn'),txt('(10, '),kw('HIGH'),txt(');\n'),
      txt('  cm = duration / 58;\n'),
      txt('  '),kw('if '),txt('(cm < 20) '),fn('tone'),txt('(8, 1000); '),kw('else '),fn('noTone'),txt('(8);\n}')],
    avr:{ supported:false },
    step(p,t,io){ const d=io.distance||0, beep=d<60, period=Math.max(120,d*4), on=beep?((t%period)<60):false;
      return {tone:on?1000:0, serial:d+' cm'+(d<20?' — CLOSE!':'')}; } },

  /* 13 ─ WEATHER (DHT11 temp/humidity) ────── */
  { id:'weather', name:'Weather sensor', components:['dht','oledWrap'],
    blurb:'<b>Temperature & humidity (DHT11).</b> Reads temp and humidity and prints them on the OLED. Drag the sliders to change the conditions.',
    inputs:{ temp:{type:'slider', label:'Temperature (°C)', min:0, max:50, step:1, value:24}, humidity:{type:'slider', label:'Humidity (%)', min:10, max:100, step:1, value:55} },
    params:{},
    code:p=>[
      txt('#include <DHT.h>\nDHT dht(2, DHT11);\n\n'),
      kw('void '),fn('loop'),txt('() {\n'),
      txt('  '),kw('float '),txt('t = dht.'),fn('readTemperature'),txt('();\n'),
      txt('  '),kw('float '),txt('h = dht.'),fn('readHumidity'),txt('();\n'),
      txt('  display.'),fn('clearDisplay'),txt('();\n  display.'),fn('setCursor'),txt('(0, 0);\n'),
      txt('  display.'),fn('print'),txt('("Temp "); display.'),fn('println'),txt('(t);\n'),
      txt('  display.'),fn('print'),txt('("Hum  "); display.'),fn('println'),txt('(h);\n'),
      txt('  display.'),fn('display'),txt('();\n  '),fn('delay'),txt('(1000);\n}')],
    avr:{ supported:false },
    step(p,t,io){ return {oled:{lines:['Temp '+(io.temp||0)+' C','Hum  '+(io.humidity||0)+' %']}, serial:'T='+(io.temp||0)+'C  H='+(io.humidity||0)+'%'}; } },

  /* 14 ─ OLED SCREEN ───────────────────────── */
  { id:'oled', name:'OLED screen', components:['oledWrap'],
    blurb:'<b>On-screen graphics.</b> Draws text + a counting number on a tiny OLED. The same Adafruit_GFX code runs on a real SSD1306 wired to your Uno R3.',
    params:{ message:{label:'Message on screen',type:'text',value:'TINKER!'}, step:{label:'Count by',min:1,max:25,step:1,value:1}, interval:{label:'Speed (ms per count)',min:100,max:1500,step:50,value:400} },
    code:p=>[
      txt('#include <Adafruit_SSD1306.h>\nAdafruit_SSD1306 display(128, 64);\nint count = 0;\n\n'),
      kw('void '),fn('loop'),txt('() {\n'),
      txt('  display.'),fn('clearDisplay'),txt('();\n  display.'),fn('setCursor'),txt('(0, 0);\n'),
      txt('  display.'),fn('println'),txt('('),str('"'),P('message'),str('"'),txt(');\n'),
      txt('  display.'),fn('setTextSize'),txt('(3);\n  display.'),fn('println'),txt('(count);\n  display.'),fn('display'),txt('();\n'),
      txt('  count += '),P('step'),txt(';\n  '),fn('delay'),txt('('),P('interval'),txt(');\n}')],
    avr:{supported:false},
    step(p,t){ const count=Math.floor(t/p.interval)*p.step; return {oled:{message:(p.message||'').toString().toUpperCase(),count}, serial:'count = '+count}; } }
];

/* Node (build) export — ignored in the browser. */
if (typeof module !== 'undefined' && module.exports) { module.exports = { LESSONS }; }

