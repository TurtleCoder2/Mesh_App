# SENG3240 Mesh Dashboard v4

This revision uses the uploaded Nick Torstenson reference implementation as the foundation for Bluetooth, protobuf parsing, MQTT encryption/decryption, TX diagnostics and the channel message log. It adds the independent REST dashboard and a random Ed light-level generator.

## Test locally

```powershell
cd C:\CENG4200\Mesh_App
py -m http.server 8080 --bind 0.0.0.0
```

Open `http://localhost:8080` in desktop Chrome. For Bluefy on iPhone, deploy the files over HTTPS (GitHub Pages, Netlify, etc.). A LAN HTTP URL does not enable Web Bluetooth on iPhone.

## What to expect

- API dashboard GETs `https://nodered.nicktorstenson.com/sensor-api` on load, and refreshes every 15 seconds. It is independent of BLE and MQTT. Response schema and CORS have not been validated against the live endpoint; the UI shows an error if fetching fails.
- Connect Wio Tracker L1 Pro using Bluetooth. Channel 1 `SENG3240` should populate from radio configuration. The radio's node ID is extracted from `my_info` when supplied.
- Click **Generate Random Light Level (Ed)**, then **Send**. Payload follows the reference schema: `{"node_id":"!xxxxxxxx","timestamp":"...","data_packs":[{"variable":"light_level","value":42}]}`.
- Send mode also supports custom text and the full set of class variables. It enforces a 233-byte UTF-8 payload limit.
- TX Debug tracks GATT write, radio queue status, routing ACK/NAK and MQTT publish separately.
- MQTT is optional. Broker URL and username are prefilled. Enter the password and Base64 PSK **each session**. Credentials are intentionally not saved to localStorage or committed in code. The reference code had hardcoded secrets, which were removed.
- MQTT supports RX/TX using encrypted Meshtastic ServiceEnvelope, unlike the previous JSON-only MQTT client.
- Incoming messages include sender, channel, LoRa signal metadata, and duplicate suppression.

## Notes

The original uploaded code included references to `manifest.webmanifest`, `icon.svg`, and a service worker; these were not included among the supplied files. This build omits their references and does not register the service worker, preventing missing-asset and stale-cache issues. BLE and MQTT behavior have not been hardware-tested in this environment. Back up your existing files before replacing them.
