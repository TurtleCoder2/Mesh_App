// Minimal Meshtastic PhoneAPI protobuf codec. Unknown fields are skipped.
const te=new TextEncoder(),td=new TextDecoder();
function varint(n){let x=BigInt(n>>>0),a=[];do{let b=Number(x&127n);x>>=7n;a.push(b|(x?128:0));}while(x);return a;}
function key(f,w){return varint((f<<3)|w)}
function num(f,n){return [...key(f,0),...varint(n)]}
function fixed(f,n){return [...key(f,5),n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255]}
function bytes(f,v){return [...key(f,2),...varint(v.length),...v]}
function parse(input){const b=input instanceof Uint8Array?input:new Uint8Array(input);let p=0,out=[];function read(){let v=0n,s=0n;for(let i=0;i<10;i++){if(p>=b.length)throw Error('Truncated varint');const x=b[p++];v|=BigInt(x&127)<<s;if(!(x&128))return Number(v);s+=7n;}throw Error('Varint too long');}while(p<b.length){const tag=read(),f=tag>>>3,w=tag&7;if(!f)throw Error('Invalid protobuf tag');let v;if(w===0)v=read();else if(w===2){const len=read();if(len>b.length-p)throw Error('Truncated bytes');v=b.slice(p,p+len);p+=len;}else if(w===5){if(p+4>b.length)throw Error('Truncated fixed32');v=new DataView(b.buffer,b.byteOffset+p,4).getUint32(0,true);p+=4;}else if(w===1){p+=8;if(p>b.length)throw Error('Truncated fixed64');continue;}else throw Error('Unsupported protobuf wire type '+w);out.push({f,w,v});}return out;}
const field=(items,f)=>items.find(x=>x.f===f)?.v;
const nested=(items,f)=>{const b=field(items,f);return b instanceof Uint8Array?parse(b):[]};
export function encodeWantConfig(id){return new Uint8Array(num(3,id));}
export function encodeDisconnect(){return new Uint8Array(num(4,1));}
export function encodeTextMessage(text,channel,id){const data=[...num(1,1),...bytes(2,te.encode(text))];const packet=[...fixed(2,0xffffffff),...num(3,channel),...bytes(4,data),...fixed(6,id),...num(9,3),...num(10,1)];return new Uint8Array(bytes(1,packet));}
export function decodeFromRadio(raw){const r=parse(raw),o={};const cc=field(r,7);if(cc!==undefined)o.configCompleteId=cc;const ch=nested(r,10);if(ch.length){const settings=nested(ch,2);o.channel={index:field(ch,1)??0,role:field(ch,3)??0,name:td.decode(field(settings,1)??new Uint8Array())};}const my=nested(r,3);if(my.length)o.myNodeNum=field(my,1);const pkt=nested(r,2);if(pkt.length){const data=nested(pkt,4);o.packet={from:field(pkt,1)??0,to:field(pkt,2)??0,channel:field(pkt,3)??0,id:field(pkt,6)??0,decoded:data.length?{portnum:field(data,1)??0,payload:field(data,2)??new Uint8Array(),requestId:field(data,6)??0}:null};}return o;}
export function nodeId(n){return '!'+(n>>>0).toString(16).padStart(8,'0');}
export const TEXT_MESSAGE_APP=1;
