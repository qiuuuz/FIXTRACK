/*
 * FIXTRACK — UNO Q priority indicator (MCU sketch, Arduino App Lab)
 *
 * Copy this file into the Sketch section of an App Lab application.
 * The Linux side (python/app_lab_main.py) calls set_priority over Bridge RPC.
 * No serial port is opened by the web backend: Arduino Router owns the MCU link.
 *
 * Demo behavior:
 * - green: no non-done report is marked priority
 * - red: at least one report is marked priority
 * - both LEDs stay off only for an instant during a state change
 */

#include <Arduino_RouterBridge.h>

// On UNO Q the on-board MCU LEDs are active-low.
volatile bool priorityActive = false;

void set_priority(bool active) {
  priorityActive = active;
}

bool get_device_status() {
  return priorityActive;
}

void applyIndicator();

void setup() {
  pinMode(LED3_R, OUTPUT);
  pinMode(LED3_G, OUTPUT);

  // Start in green / standby state.
  priorityActive = false;
  applyIndicator();

  Bridge.begin();
  Bridge.provide_safe("set_priority", set_priority);
  Bridge.provide_safe("get_device_status", get_device_status);
}

void applyIndicator() {
  if (priorityActive) {
    digitalWrite(LED3_R, LOW);   // red on
    digitalWrite(LED3_G, HIGH);  // green off
  } else {
    digitalWrite(LED3_R, HIGH);  // red off
    digitalWrite(LED3_G, LOW);   // green on
  }
}

void loop() {
  // Non-blocking: only reflect the latest requested state.
  applyIndicator();
  delay(20);
}
