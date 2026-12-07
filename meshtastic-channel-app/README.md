# SENG3240 Meshtastic Channel App

A small Vite + TypeScript web app for Chrome that connects to a Wio Tracker L1 Pro over Web Bluetooth, selects Meshtastic channel index 1 (`SENG3240`), sends the fixed message `Howdy from ed`, and logs received messages from that selected channel.

## Requirements

- Wio Tracker L1 Pro running Meshtastic firmware with Bluetooth enabled
- Channel index 1 configured as `SENG3240` on the radio
- Desktop Google Chrome with Bluetooth enabled
- Node.js 20 or newer and npm
- The radio must not already be connected to the Meshtastic mobile app or another BLE client

## Run locally

1. Open this folder in Visual Studio or VS Code.
2. Open a terminal in the project folder.
3. Install packages:

   ```bash
   npm install
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open the localhost URL printed by Vite, normally `http://localhost:5173`.

`localhost` is allowed as a secure context for Web Bluetooth. A deployed copy must use HTTPS.

## Use the app

1. Power on the Wio Tracker L1 Pro and make sure Bluetooth is enabled.
2. Close any Meshtastic phone app that is connected to the tracker.
3. Click **Connect Wio Tracker**.
4. Select the tracker in Chrome's Bluetooth picker.
5. Wait for the status to change to **Connected**.
6. Confirm the dropdown shows `1: SENG3240`.
7. Click **Send message** to broadcast `Howdy from ed` on that channel.
8. Incoming text messages on the selected channel appear in the received-message log with time, sender, channel, and message. Direction is intentionally omitted.

## Production build

```bash
npm run build
npm run preview
```

The deployable output is created in `dist/`. Host it on HTTPS for Web Bluetooth.

## Git setup

```bash
git init
git add .
git commit -m "Initial Meshtastic SENG3240 channel app"
```

Then create an empty remote repository and follow its instructions to add `origin` and push.

## Bluefy note

Bluefy is an iOS browser that supplies Web Bluetooth support. It is not needed for the requested Chrome target. If the app is later hosted on HTTPS, it can be tested in Bluefy on iPhone/iPad. Treat that as a separate compatibility test because iOS BLE/browser behavior can differ from desktop Chrome.

## Troubleshooting

- **No device picker:** Use Chrome, enable Bluetooth, and access the app through `localhost` or HTTPS.
- **Tracker not listed:** Disconnect it from the Meshtastic app or another computer, then restart Bluetooth on the tracker.
- **Connected but no channels:** The app falls back after 2.5 seconds to channel index 1 named `SENG3240`.
- **Message fails:** Verify both nodes use the same channel name, PSK, LoRa region, and modem preset.
- **Messages do not appear:** Only text packets whose channel index matches the selected dropdown value are displayed.

## SDK maintenance note

This MVP uses the Meshtastic JavaScript core and Web Bluetooth packages from JSR. Meshtastic has since moved its newest official web client to a Kotlin Multiplatform SDK built inside the main web repository. Pin and test SDK upgrades before deploying them.
