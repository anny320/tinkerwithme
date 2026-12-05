#include <Wire.h>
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
}
