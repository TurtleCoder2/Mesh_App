# SENG3240 Mesh Dashboard v3

Static HTML/CSS/JavaScript project for Wio Tracker L1 Pro, Meshtastic firmware 2.7.26, Bluetooth Random PIN, Medium Fast, and channel index 1 named SENG3240.

## Included

- Direct Web Bluetooth, serialized GATT operations, and explicit configuration-complete handshake
- Fixed outgoing text: `Howdy from ed`
- Incoming text log filtered to channel index 1
- Separate read-only MQTT 3.1.1-over-WSS connection with topic subscription
- Sensor cards from recognized JSON fields (temperature, pressure, humidity, soil moisture, light, door, verification key, battery, voltage)
- Diagnostic activity log

## Run on Windows Chrome

Copy these files together into `C:\CENG4200\Mesh_App` (back up existing files first). In PowerShell:

```powershell
cd C:\CENG4200\Mesh_App
py -m http.server 8080 --bind 0.0.0.0
```

Open `http://localhost:8080/` in Chrome. If 8080 is occupied, use 8765 and update the URL. You do not need npm for this version.

## Run on Bluefy (iPhone)

Deploy the static files to GitHub Pages or another HTTPS host. Open the **HTTPS** URL in Bluefy. A LAN HTTP URL does not satisfy Web Bluetooth's secure-context requirement. Disconnect the native Meshtastic app from the Wio before connecting.

## MQTT

The form pre-fills the broker URL, topic root, channel and username from the user's screenshot. Enter the password at runtime. The full Base64 channel key is not stored or transmitted; encrypted Meshtastic MQTT protobuf payload decoding is **not implemented** in this version. The MQTT client subscribes to `msh/US/2/e/SENG3240/#` by default and displays recognized fields in **JSON** messages only. MQTT does not automatically forward or transmit to the radio. Depending on the class broker's topic layout, adjust the topic root/channel or extend the subscription logic.

**Important:** Class sensor API endpoints, response schema, and encrypted MQTT payload format were not available to validate. Dashboard cards populate from actual recognized MQTT JSON data, not synthetic values. If the class broker only publishes encrypted binary Meshtastic ServiceEnvelope messages, cards will remain empty until a proper decoder and decryption layer are added. Do not commit passwords, keys, or real credentials.

## Files

- `index.html` / `styles.css`: interface
- `app.js`: UI and data handling
- `ble.js`: Web Bluetooth radio transport
- `proto.js`: minimal Meshtastic protobuf codec
- `mqtt.js`: minimal MQTT 3.1.1 WebSocket subscribe-only client

## Verification

1. Open the page, connect Wio, verify `SENG3240` at channel index 1.
2. Send `Howdy from ed`; a successful GATT write is **not** proof of LoRa delivery.
3. Connect MQTT; confirm broker CONNACK and SUBACK in activity log.
4. Watch for actual JSON sensor payloads and live cards.
5. Test over HTTPS in Bluefy; this project has not been tested against your physical hardware or live broker here.

Reference: adapted design concepts from the user-supplied `NickTorstenson/mesh-browser-app` discussion. The original uploaded source files were not accessible during this build, so this is a new independent implementation rather than a verified line-for-line port.
