int LED = 13, BUZZER = 8;
const char* MSG = "SOS";
int UNIT = 250;   // dot length (ms)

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
}
