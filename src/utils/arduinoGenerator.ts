import type {HardwareConfig, TopicMap} from '../types/smartHome';

export const DEFAULT_HARDWARE_CONFIG: Record<'esp32' | 'esp8266', HardwareConfig> = {
  esp32: {
    board: 'esp32',
    sensor: 'DHT11',
    wifiMode: 'STA',
    ssid: 'WiFi_Rumah',
    password: 'password_wifi',
    pinLamp1: '2',
    pinLamp2: '4',
    pinDht: '5',
  },
  esp8266: {
    board: 'esp8266',
    sensor: 'DHT11',
    wifiMode: 'STA',
    ssid: 'WiFi_Rumah',
    password: 'password_wifi',
    pinLamp1: 'D1',
    pinLamp2: 'D2',
    pinDht: 'D4',
  },
};

function sanitizeCString(value: string, fallback: string): string {
  const cleaned = value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').trim();
  return cleaned || fallback;
}

function sanitizePin(value: string, fallback: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_]/g, '').trim();
  return cleaned || fallback;
}

export function generateArduinoSketch(config: HardwareConfig, topics: TopicMap): string {
  const isEsp32 = config.board === 'esp32';
  const wifiInclude = isEsp32 ? '#include <WiFi.h>' : '#include <ESP8266WiFi.h>';
  const safeSsid = sanitizeCString(config.ssid, 'WiFi_Rumah');
  const safePassword = sanitizeCString(config.password, 'password_wifi');
  const pin1 = sanitizePin(config.pinLamp1, isEsp32 ? '2' : 'D1');
  const pin2 = sanitizePin(config.pinLamp2, isEsp32 ? '4' : 'D2');
  const pinDht = sanitizePin(config.pinDht, isEsp32 ? '5' : 'D4');

  const wifiSetupBlock =
    config.wifiMode === 'AP_STA'
      ? `  WiFi.mode(WIFI_AP_STA);
  WiFi.softAP("SmartHome_Setup", "12345678");
  WiFi.begin(WIFI_SSID, WIFI_PASS);`
      : `  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);`;

  return `${wifiInclude}
#include <PubSubClient.h>
#include <DHT.h>

// Kredensial Jaringan WiFi
const char* WIFI_SSID = "${safeSsid}";
const char* WIFI_PASS = "${safePassword}";

// Konfigurasi Broker MQTT (Sinkron dengan Dasbor Web)
const char* MQTT_BROKER = "broker.hivemq.com";
const int MQTT_PORT = 1883;

const char* TOPIC_LAMPU1 = "${topics.lampu1}";
const char* TOPIC_LAMPU2 = "${topics.lampu2}";
const char* TOPIC_SUHU   = "${topics.suhu}";

// Konfigurasi Pin & Sensor (${config.board.toUpperCase()})
#define PIN_LAMPU1 ${pin1}
#define PIN_LAMPU2 ${pin2}
#define PIN_DHT    ${pinDht}
#define DHT_TYPE   ${config.sensor}

// Ubah menjadi LOW/HIGH sesuai tipe modul relay (Active-Low umum dipakai)
#define RELAY_ON  LOW
#define RELAY_OFF HIGH

WiFiClient wifiClient;
PubSubClient mqtt(wifiClient);
DHT dht(PIN_DHT, DHT_TYPE);

unsigned long lastTempSentAt = 0;
const unsigned long TEMP_INTERVAL_MS = 3000;

void handleMqttMessage(char* topic, byte* payload, unsigned int length) {
  String msg;
  for (unsigned int i = 0; i < length; i++) {
    msg += (char)payload[i];
  }
  msg.trim();
  msg.toUpperCase();

  String topicStr = String(topic);
  if (topicStr == TOPIC_LAMPU1) {
    digitalWrite(PIN_LAMPU1, msg == "ON" ? RELAY_ON : RELAY_OFF);
  } else if (topicStr == TOPIC_LAMPU2) {
    digitalWrite(PIN_LAMPU2, msg == "ON" ? RELAY_ON : RELAY_OFF);
  }
}

void ensureConnections() {
  if (WiFi.status() != WL_CONNECTED) {
    while (WiFi.status() != WL_CONNECTED) {
      delay(500);
    }
  }

  while (!mqtt.connected()) {
    String clientId = "smarthome_${config.board}_" + String(random(0xffff), HEX);
    if (mqtt.connect(clientId.c_str())) {
      mqtt.subscribe(TOPIC_LAMPU1, 1);
      mqtt.subscribe(TOPIC_LAMPU2, 1);
    } else {
      delay(3000);
    }
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_LAMPU1, OUTPUT);
  pinMode(PIN_LAMPU2, OUTPUT);
  digitalWrite(PIN_LAMPU1, RELAY_OFF);
  digitalWrite(PIN_LAMPU2, RELAY_OFF);

  dht.begin();
${wifiSetupBlock}

  mqtt.setServer(MQTT_BROKER, MQTT_PORT);
  mqtt.setCallback(handleMqttMessage);
}

void loop() {
  ensureConnections();
  mqtt.loop();

  unsigned long now = millis();
  if (now - lastTempSentAt >= TEMP_INTERVAL_MS) {
    lastTempSentAt = now;
    float tempC = dht.readTemperature();
    if (!isnan(tempC)) {
      char buf[10];
      dtostrf(tempC, 4, 1, buf);
      mqtt.publish(TOPIC_SUHU, buf, true);
    }
  }
}
`;
}
