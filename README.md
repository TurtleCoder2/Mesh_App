# Add independent REST API dashboard to Version 3

This is a drop-in update for the existing Version 3 HTML/JS app. It does **not** modify `app.js`, `ble.js`, `proto.js`, `mqtt.js`, or your existing MQTT settings.

## Install in PowerShell

1. Extract this ZIP to a temporary folder, e.g. `C:\Users\coredwj\Downloads\mesh_api_update`.
2. Open PowerShell in your active app directory:

```powershell
cd C:\CENG4200\Mesh_App
py C:\Users\coredwj\Downloads\mesh_api_update\install_update.py
py -m http.server 8080 --bind 0.0.0.0
```

3. Open `http://localhost:8080` in Chrome. The new **Class sensor API** section appears at the top of the dashboard.
4. Paste the **actual sensor REST API URL** (not the MQTT `wss://` URL) and click **Save & fetch**.
5. The URL is saved in this browser's localStorage; the dashboard fetches automatically on future page loads and every 15 seconds while the tab is visible.

## Requirements / limitations

- The endpoint must return JSON and allow browser requests via CORS.
- Supports arrays, and arrays under `readings`, `sensors`, `data`, `results`, or `items`, or one flat JSON object.
- Does not include an API key or other authentication headers; if required, supply the endpoint's authentication specification before adding it.
- Uses HTTPS URLs (or HTTP localhost for desktop testing). A URL pointing to the MQTT WebSocket endpoint will not work.
- The sensor cards reflect actual API data, not synthetic examples.
- If the class API uses a different response structure, provide a sample JSON response for exact field mapping.
