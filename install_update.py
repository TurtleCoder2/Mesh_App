"""Run in the folder with Version 3 index.html and app.js. Safe, repeatable patch."""
from pathlib import Path
import shutil
root=Path.cwd()
index=root/'index.html'
source=Path(__file__).resolve().parent/'api-dashboard.js'
if not index.exists() or not (root/'app.js').exists():
    raise SystemExit('Run from your Version 3 app folder containing index.html and app.js')
html=index.read_text(encoding='utf-8')
if 'api-dashboard.js' not in html:
    shutil.copy2(index,root/'index.before-api-update.html')
    html=html.replace('</body>','<script defer src="./api-dashboard.js"></script></body>')
    if 'api-dashboard.js' not in html:
        raise SystemExit('Could not insert script; index.html was not changed')
    index.write_text(html,encoding='utf-8')
shutil.copy2(source,root/'api-dashboard.js')
print('Installed. Existing BLE and MQTT files were not changed.')
