import {encodeWantConfig,encodeDisconnect,encodeTextMessage,decodeFromRadio} from './proto.js';
const SERVICE='6ba1b218-15a8-461f-9fa8-5dcae273eafd',TO='f75c76d2-129e-4dad-a1dd-7866124401e7',FROM='2c55e69e-4993-11ed-b878-0242ac120002',NUM='ed9da18c-a800-4f66-a670-aa7547e34453';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export class Radio {
 constructor(h={}){this.h=h;this.q=Promise.resolve();this.device=null;this.ready=false;this.draining=false;this.pending=false;this.waiter=null;this.configTimer=null;this.changed=()=>this.scheduleDrain();this.disconnected=()=>this.h.disconnect?.();}
 log(s){this.h.log?.(s)}
 queue(fn){const p=this.q.then(fn,fn);this.q=p.catch(()=>{});return p}
 async write(b){return this.queue(async()=>{if(!this.to)throw Error('No write characteristic');if(this.to.writeValueWithResponse)await this.to.writeValueWithResponse(b);else await this.to.writeValue(b);});}
 async read(){return this.queue(async()=>{const v=await this.from.readValue();return new Uint8Array(v.buffer,v.byteOffset,v.byteLength).slice();});}
 scheduleDrain(){this.pending=true;if(!this.draining)void this.drain();}
 async drain(){this.draining=true;try{do{this.pending=false;let empty=0;while(this.device?.gatt?.connected){const b=await this.read();if(!b.length){if(++empty>=2)break;await sleep(45);continue;}empty=0;const msg=decodeFromRadio(b);this.h.packet?.(msg);if(msg.configCompleteId===this.waiter?.id)this.waiter.resolve();}}while(this.pending&&this.device?.gatt?.connected);}catch(e){this.h.log?.('Read error: '+e.message);}finally{this.draining=false;}}
 async connect(){if(!navigator.bluetooth)throw Error('Web Bluetooth unavailable: use HTTPS in Bluefy');this.log('Opening Bluetooth picker');try{
 this.device=await navigator.bluetooth.requestDevice({filters:[{services:[SERVICE]}]});this.device.addEventListener('gattserverdisconnected',this.disconnected);this.log('Selected '+this.device.name);
 const server=await this.device.gatt.connect();this.log('GATT connected');await sleep(250);
 const service=await server.getPrimaryService(SERVICE);this.log('Meshtastic service discovered');
 this.to=await service.getCharacteristic(TO);this.from=await service.getCharacteristic(FROM);this.num=await service.getCharacteristic(NUM);this.log('GATT characteristics discovered');
 this.num.addEventListener('characteristicvaluechanged',this.changed);await this.num.startNotifications();this.log('Notifications enabled');
 const id=(Math.floor(Math.random()*0x7ffffffe)+1)>>>0;
 const completion=new Promise((resolve,reject)=>{this.configTimer=setTimeout(()=>reject(Error('Configuration response timed out (20 seconds)')),20000);this.waiter={id,resolve:()=>{clearTimeout(this.configTimer);this.configTimer=null;resolve();}};});
 this.log('Writing want_config_id '+id);await this.write(encodeWantConfig(id));this.scheduleDrain();await completion;this.ready=true;this.log('Configuration completed');return this.device.name||'Meshtastic radio';
 }catch(e){clearTimeout(this.configTimer);await this.disconnect();throw e;}finally{this.waiter=null;this.configTimer=null;}}
 async send(text,channel){if(!this.ready)throw Error('Radio not configured');const id=(Math.random()*0xffffffff)>>>0;await this.write(encodeTextMessage(text,channel,id));this.scheduleDrain();return id;}
 async disconnect(){this.ready=false;try{if(this.device?.gatt?.connected&&this.to)await this.write(encodeDisconnect());}catch{}try{this.num?.removeEventListener('characteristicvaluechanged',this.changed);this.device?.removeEventListener('gattserverdisconnected',this.disconnected);this.device?.gatt?.disconnect();}catch{}this.to=null;this.from=null;this.num=null;this.device=null;}
}
