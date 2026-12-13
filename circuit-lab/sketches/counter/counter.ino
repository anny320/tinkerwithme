#include <Wire.h>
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
  if (cm < 40 && !inFront) { inFront = true; count++; }
  if (cm >= 40) inFront = false;
  display.clearDisplay();
  display.setCursor(0, 0);
  display.setTextSize(1); display.println("People:");
  display.setTextSize(3); display.println(count);
  display.display();
  delay(80);
}
