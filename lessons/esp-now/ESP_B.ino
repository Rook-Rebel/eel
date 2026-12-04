#include <WiFi.h>
#include <esp_now.h>

#define LED_PIN 23
#define BUTTON_PIN 18

uint8_t peerMac[] = {0xAA, 0xAA, 0xAA, 0xAA, 0xAA, 0xAA};

struct Data {
  int number;
  float seconds;
  bool button;
};

Data myData;
Data peerData;
unsigned long lastSend = 0;

void onReceive(const esp_now_recv_info_t *info, const uint8_t *data, int len) {
  memcpy(&peerData, data, sizeof(peerData));
  digitalWrite(LED_PIN, peerData.button);

  Serial.print("From A -> number: ");
  Serial.print(peerData.number);
  Serial.print("  seconds: ");
  Serial.print(peerData.seconds);
  Serial.print("  button: ");
  Serial.println(peerData.button);
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUTTON_PIN, INPUT_PULLUP);

  WiFi.mode(WIFI_STA);
  delay(100);
  Serial.print("ESP B  MAC: ");
  Serial.println(WiFi.macAddress());

  esp_now_init();

  esp_now_peer_info_t peer = {};
  memcpy(peer.peer_addr, peerMac, 6);
  esp_now_add_peer(&peer);

  esp_now_register_recv_cb(onReceive);
}

void loop() {
  bool pressed = digitalRead(BUTTON_PIN) == LOW;

  if (pressed != myData.button || millis() - lastSend > 1000) {
    myData.number++;
    myData.seconds = millis() / 1000.0;
    myData.button = pressed;
    esp_now_send(peerMac, (uint8_t *)&myData, sizeof(myData));
    lastSend = millis();
  }

  delay(20);
}
