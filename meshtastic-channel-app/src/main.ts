import { MeshDevice } from "@meshtastic/core";
import { TransportWebBluetooth } from "@meshtastic/transport-web-bluetooth";


const TARGET_NAME = "SENG3240";
const TARGET_INDEX = 1;
const FIXED_MESSAGE = "Howdy from ed";
const BROADCAST = 0xffffffff;

type ChannelOption = { index: number; name: string };
type Subscription = { unsubscribe?: () => void };

const el = {
  connect: document.querySelector<HTMLButtonElement>("#connect")!,
  disconnect: document.querySelector<HTMLButtonElement>("#disconnect")!,
  send: document.querySelector<HTMLButtonElement>("#send")!,
  clear: document.querySelector<HTMLButtonElement>("#clear")!,
  channel: document.querySelector<HTMLSelectElement>("#channel")!,
  status: document.querySelector<HTMLElement>("#status")!,
  notice: document.querySelector<HTMLElement>("#notice")!,
  deviceName: document.querySelector<HTMLElement>("#device-name")!,
  log: document.querySelector<HTMLOListElement>("#log")!,
};

let device: any = null;
let transport: any = null;
let subscriptions: Subscription[] = [];
let channels = new Map<number, ChannelOption>();

function setNotice(text = "", kind: "" | "error" | "success" = "") {
  el.notice.textContent = text;
  el.notice.className = `notice ${kind}`;
}

function setStatus(state: "disconnected" | "connecting" | "connected", label: string) {
  el.status.className = `status ${state}`;
  el.status.textContent = label;
  el.connect.disabled = state !== "disconnected";
  el.disconnect.disabled = state === "disconnected";
  const ready = state === "connected";
  el.channel.disabled = !ready;
  el.send.disabled = !ready || !el.channel.value;
}

function subscribe(event: any, handler: (value: any) => void) {
  if (event?.subscribe) subscriptions.push(event.subscribe(handler));
}

function getPayload(packet: any): any {
  return packet?.decoded ?? packet?.payloadVariant?.value?.decoded ?? packet?.data?.decoded ?? packet;
}

function getChannelIndex(value: any): number {
  return Number(value?.channel ?? value?.channelIndex ?? value?.index ?? value?.packet?.channel ?? 0);
}

function decodeText(value: any): string {
  const payload = getPayload(value);
  const text = payload?.text ?? payload?.payload ?? value?.text;

  if (typeof text === "string") {
    return text;
  }

  if (text instanceof Uint8Array) {
    return new TextDecoder().decode(text);
  }

  if (Array.isArray(text)) {
    return new TextDecoder().decode(new Uint8Array(text));
  }

  return "";
}

function senderOf(value: any): string {
  const raw = value?.from ?? value?.packet?.from ?? value?.nodeId ?? value?.sender;
  if (typeof raw === "number") return `!${raw.toString(16).padStart(8, "0")}`;
  return raw ? String(raw) : "unknown";
}

function addMessage(value: any) {
  const text = decodeText(value);
  if (!text) return;
  const packetChannel = getChannelIndex(value);
  const selected = Number(el.channel.value);
  if (packetChannel !== selected) return;

  el.log.querySelector(".empty")?.remove();
  const item = document.createElement("li");
  const channelName = channels.get(packetChannel)?.name ?? `Channel ${packetChannel}`;
  for (const content of [new Date().toLocaleTimeString(), senderOf(value), channelName, text]) {
    const span = document.createElement("span");
    span.textContent = content;
    item.append(span);
  }
  el.log.prepend(item);
}

function channelFromEvent(value: any) {
  const cfg = value?.settings ?? value?.channel?.settings ?? value;
  const index = getChannelIndex(value);
  const name = cfg?.name || value?.name || (index === 0 ? "Primary" : `Channel ${index}`);
  channels.set(index, { index, name });
  renderChannels();
}

function renderChannels() {
  const items = [...channels.values()].sort((a, b) => a.index - b.index);
  el.channel.replaceChildren();
  for (const item of items) {
    const option = new Option(`${item.index}: ${item.name}`, String(item.index));
    el.channel.add(option);
  }
  const preferred = items.find((c) => c.index === TARGET_INDEX && c.name.toLowerCase() === TARGET_NAME.toLowerCase())
    ?? items.find((c) => c.name.toLowerCase() === TARGET_NAME.toLowerCase())
    ?? items.find((c) => c.index === TARGET_INDEX)
    ?? items[0];
  if (preferred) el.channel.value = String(preferred.index);
  el.send.disabled = !device || !preferred;
}

async function connect() {
  if (!("bluetooth" in navigator)) {
    setNotice("Web Bluetooth is unavailable. Use desktop Chrome on localhost or an HTTPS site.", "error");
    return;
  }
  setNotice("Choose your Wio Tracker L1 Pro in Chrome's Bluetooth picker.");
  setStatus("connecting", "Connecting...");
  try {
    transport = await TransportWebBluetooth.create();
    device = new MeshDevice(transport);

    const events = device.events ?? {};
    subscribe(events.onChannelConfig, channelFromEvent);
    subscribe(events.onMessagePacket, addMessage);
    subscribe(events.onMeshPacket, addMessage);
    subscribe(events.onDeviceStatus, (status) => {
      const label = String(status?.status ?? status ?? "");
      if (/disconnect/i.test(label)) void disconnect(false);
    });

    await device.configure();
    const bluetoothDevice = transport.device ?? transport.bluetoothDevice;
    el.deviceName.textContent = bluetoothDevice?.name || "Meshtastic device connected";
    setStatus("connected", "Connected");
    setNotice(`Connected. Looking for channel ${TARGET_INDEX} named ${TARGET_NAME}.`, "success");

    window.setTimeout(() => {
      if (channels.size === 0) {
        channels.set(TARGET_INDEX, { index: TARGET_INDEX, name: TARGET_NAME });
        renderChannels();
        setNotice(`Connected. Channel events were not exposed, so the app is using configured index ${TARGET_INDEX} (${TARGET_NAME}).`);
      }
    }, 2500);
  } catch (error) {
    console.error(error);
    device = null;
    transport = null;
    setStatus("disconnected", "Disconnected");
    setNotice(error instanceof Error ? error.message : "Bluetooth connection failed or was cancelled.", "error");
  }
}

async function disconnect(showMessage = true) {
  for (const sub of subscriptions) sub?.unsubscribe?.();
  subscriptions = [];
  try { await device?.disconnect?.(); } catch { /* device may already be gone */ }
  try { transport?.device?.gatt?.disconnect?.(); } catch { /* ignore */ }
  device = null;
  transport = null;
  channels.clear();
  el.channel.innerHTML = '<option value="">Connect to load channels</option>';
  el.deviceName.textContent = "No Bluetooth device selected.";
  setStatus("disconnected", "Disconnected");
  if (showMessage) setNotice("Disconnected.");
}

async function sendMessage() {
  const channel = Number(el.channel.value);
  if (!device || !Number.isInteger(channel)) return;
  el.send.disabled = true;
  setNotice(`Sending “${FIXED_MESSAGE}” on channel ${channel}...`);
  try {
    await device.sendText(FIXED_MESSAGE, BROADCAST, true, channel);
    setNotice(`Sent “${FIXED_MESSAGE}” on ${channels.get(channel)?.name ?? `channel ${channel}`}.`, "success");
  } catch (error) {
    console.error(error);
    setNotice(error instanceof Error ? error.message : "Message send failed.", "error");
  } finally {
    el.send.disabled = false;
  }
}

el.connect.addEventListener("click", connect);
el.disconnect.addEventListener("click", () => void disconnect());
el.send.addEventListener("click", sendMessage);
el.clear.addEventListener("click", () => {
  el.log.innerHTML = '<li class="empty">Messages received on the selected channel will appear here.</li>';
});
el.channel.addEventListener("change", () => { el.send.disabled = !device || !el.channel.value; });
window.addEventListener("beforeunload", () => { transport?.device?.gatt?.disconnect?.(); });
