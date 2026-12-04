int R=13, Y=12, G=11;

void setup() {
  pinMode(R,OUTPUT); pinMode(Y,OUTPUT); pinMode(G,OUTPUT);
}

void loop() {
  set(HIGH,LOW,LOW);  // red
  delay(2000);
  set(LOW,LOW,HIGH);  // green
  delay(2000);
  set(LOW,HIGH,LOW);  // yellow
  delay(600);
}

void set(int r,int y,int g) {
  digitalWrite(R,r); digitalWrite(Y,y); digitalWrite(G,g);
}
