// Standalone REST sensor dashboard. Does not depend on Bluetooth or MQTT.
(() => {
  'use strict';
  const KEY='seng3240.sensorApiUrl';
  const INTERVAL=15000;
  const root=document.createElement('section');
  root.className='card';
  root.id='api-dashboard';
  root.innerHTML=`<h2>Class sensor API</h2>
    <p class="hint">Independent of Bluetooth and MQTT. Automatically refreshes every 15 seconds after the API URL is saved.</p>
    <label for="api-url">Sensor API endpoint (HTTPS URL)</label>
    <div class="api-row"><input id="api-url" type="url" placeholder="https://your-class-api.example/sensors" autocomplete="url"><button id="api-save" type="button">Save &amp; fetch</button><button id="api-refresh" type="button">Refresh</button></div>
    <p id="api-status" role="status" aria-live="polite">Enter your class sensor API URL to begin.</p>
    <p class="hint">If the API needs a token, or returns an unusual JSON structure, its endpoint and response format will be needed for full integration.</p>
    <div id="api-readings" class="api-cards"></div>`;
  const style=document.createElement('style');
  style.textContent=`#api-dashboard .api-row{display:flex;flex-wrap:wrap;gap:8px;align-items:end}#api-dashboard .api-row input{flex:1;min-width:200px}#api-dashboard .api-row button{flex:0 0 auto}#api-dashboard .api-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-top:14px}#api-dashboard .api-card{background:#eef5fa;border:1px solid #dce8f1;border-radius:10px;padding:13px;overflow-wrap:anywhere}#api-dashboard .api-card strong{display:block;font-size:.85rem;color:#345}#api-dashboard .api-value{font-size:1.35rem;font-weight:750;margin:8px 0}#api-dashboard .api-meta{font-size:.74rem;color:#60758b}#api-dashboard #api-status{font-size:.86rem;color:#3e5871}`;
  document.head.append(style);
  const right=document.querySelector('.right');
  if(right)right.prepend(root);else (document.querySelector('main')||document.body).append(root);
  const $=id=>document.getElementById(id);
  const urlInput=$('api-url'),status=$('api-status'),cards=$('api-readings');
  urlInput.value=localStorage.getItem(KEY)||'';
  let controller=null,request=0;
  function normalize(data){
    const records=Array.isArray(data)?data:
      Array.isArray(data?.readings)?data.readings:
      Array.isArray(data?.sensors)?data.sensors:
      Array.isArray(data?.data)?data.data:
      Array.isArray(data?.results)?data.results:
      Array.isArray(data?.items)?data.items:
      (data&&typeof data==='object'?[data]:[]);
    const out=[];
    for(const row of records){
      if(!row||typeof row!=='object')continue;
      const source=String(row.sensorId??row.nodeId??row.deviceId??row.name??row.sender??'Class API');
      const time=row.timestamp??row.measuredAt??row.receivedAt??row.time??row.created_at??null;
      const sourceFields=row.values&&typeof row.values==='object'?row.values:row.measurements&&typeof row.measurements==='object'?row.measurements:row;
      for(const [key,value] of Object.entries(sourceFields)){
        if(['id','sensorId','nodeId','deviceId','name','sender','timestamp','measuredAt','receivedAt','time','created_at','values','measurements'].includes(key))continue;
        if(value===null||value===undefined||typeof value==='object')continue;
        if(typeof value!=='number'&&typeof value!=='string'&&typeof value!=='boolean')continue;
        out.push({label:key.replace(/[_-]/g,' ').replace(/\b\w/g,c=>c.toUpperCase()),value:String(value),source,time});
      }
    }
    return out.slice(0,100);
  }
  function render(readings){cards.replaceChildren();if(!readings.length){status.textContent='API responded, but no scalar readings were recognized. Check the JSON response structure.';return;}
    for(const reading of readings){const article=document.createElement('article');article.className='api-card';const title=document.createElement('strong');title.textContent=reading.label;const val=document.createElement('div');val.className='api-value';val.textContent=reading.value;const meta=document.createElement('div');meta.className='api-meta';meta.textContent=reading.source+(reading.time?' · '+reading.time:'');article.append(title,val,meta);cards.append(article);}
  }
  async function refresh(){const raw=urlInput.value.trim();if(!raw){status.textContent='Enter an API URL and click Save & fetch.';return;}
    let u;try{u=new URL(raw);if(u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))throw Error('Use HTTPS (or localhost for desktop testing).');}catch(e){status.textContent='Invalid API URL: '+e.message;return;}
    controller?.abort();const c=new AbortController();controller=c;const seq=++request;const timeout=setTimeout(()=>c.abort(),12000);status.textContent='Fetching sensor data...';
    try{const response=await fetch(u.href,{method:'GET',headers:{Accept:'application/json'},cache:'no-store',signal:c.signal,credentials:'omit'});
      if(!response.ok)throw Error('HTTP '+response.status+' '+response.statusText);
      const json=await response.json();if(seq!==request)return;const readings=normalize(json);render(readings);if(readings.length)status.textContent=`Updated ${new Date().toLocaleTimeString()} · ${readings.length} values`;}
    catch(e){if(seq!==request)return;status.textContent=e.name==='AbortError'?'API request timed out after 12 seconds.':`API fetch failed: ${e.message}. Check URL, CORS, and authentication.`;}
    finally{clearTimeout(timeout);}
  }
  $('api-save').addEventListener('click',()=>{const value=urlInput.value.trim();if(value)localStorage.setItem(KEY,value);else localStorage.removeItem(KEY);void refresh();});
  $('api-refresh').addEventListener('click',()=>void refresh());
  setInterval(()=>{if(!document.hidden&&urlInput.value.trim())void refresh();},INTERVAL);
  if(urlInput.value.trim())void refresh();
})();
