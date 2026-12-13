export const LYRA_REPORT_ID = 0x0f;
export const LYRA_PAYLOAD_LEN = 31;
export const LYRA_CMD_WRITE_FLASH = 0x10;
export const LYRA_CMD_WRITE_FIFO = 0x11;
export const LYRA_CMD_READ_FLASH = 0x12;
export const LYRA_CMD_DEVICE_INFO = 0x20;
export const LYRA_CUSTOM_LE_ADDR = 0x0e00;
export const LYRA_CUSTOM_LE_LEN = 256;

export interface LyraLedEffect {
  mode: number; // 0..16 (16 = Custom)
  direction: 0 | 1;
  brightness: number; // 0..4
  speed: number; // UI scale: 0 (slow) .. 4 (fast)
  color: number; // 0..7 (7 = Rainbow)
}

export interface LyraDeviceInfo {
  modelId: string;
  firmware: string;
  led: LyraLedEffect;
}

export interface LyraLedModeDef {
  value: number;
  tr: string;
  en: string;
}

export interface LyraLedColorDef {
  value: number;
  tr: string;
  en: string;
  css: string;
}

export const LYRA_LED_MODES: LyraLedModeDef[] = [
  { value: 0, tr: 'Kapalı', en: 'OFF' },
  { value: 1, tr: 'Sabit Parlak', en: 'Ever Bright' },
  { value: 2, tr: 'Nefes Alma', en: 'Breathing' },
  { value: 3, tr: 'Süzülen Parlaklık', en: 'Serpentine' },
  { value: 4, tr: 'Neon Parlaması', en: 'Neon Glowing' },
  { value: 5, tr: 'İzleme', en: 'Tracing' },
  { value: 6, tr: 'Akışkan Işık', en: 'Streaming' },
  { value: 7, tr: 'Türbülans', en: 'Turbulent' },
  { value: 8, tr: 'Kayan Yıldızlar', en: 'Sprinkle Stars' },
  { value: 9, tr: 'Dalgalanma', en: 'Waving' },
  { value: 10, tr: 'Kanat Çırpma', en: 'Wings Spread' },
  { value: 11, tr: 'Yağmur Damlası', en: 'Rain Walking' },
  { value: 12, tr: 'Sakin Nefes', en: 'Still Breathing' },
  { value: 13, tr: 'Kristal Su', en: 'Crystalline' },
  { value: 14, tr: 'Ok', en: 'Arrow' },
  { value: 15, tr: 'Merkez', en: 'Centre' },
];

export const LYRA_LED_COLORS: LyraLedColorDef[] = [
  { value: 0, tr: 'Kırmızı', en: 'Red', css: '#dc2626' },
  { value: 1, tr: 'Yeşil', en: 'Green', css: '#22c55e' },
  { value: 2, tr: 'Mavi', en: 'Blue', css: '#2563eb' },
  { value: 3, tr: 'Mor', en: 'Magenta', css: '#d946ef' },
  { value: 4, tr: 'Sarı', en: 'Yellow', css: '#eab308' },
  { value: 5, tr: 'Camgöbeği', en: 'Cyan', css: '#06b6d4' },
  { value: 6, tr: 'Beyaz', en: 'White', css: '#f4f5f7' },
  {
    value: 7,
    tr: 'Gökkuşağı',
    en: 'Rainbow',
    css: 'linear-gradient(135deg, #ef4444, #f59e0b, #22c55e, #3b82f6, #a855f7)',
  },
];

export const DEFAULT_LYRA_LED: LyraLedEffect = {
  mode: 9,
  direction: 0,
  brightness: 3,
  speed: 3,
  color: 7,
};

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, Math.round(val)));
}

export function buildLyraGetInfoPayload(): Uint8Array<ArrayBuffer> {
  const payload = new Uint8Array(new ArrayBuffer(LYRA_PAYLOAD_LEN));
  payload[0] = LYRA_CMD_DEVICE_INFO;
  return payload;
}

export function buildLyraSetLedPayload(effect: LyraLedEffect): Uint8Array<ArrayBuffer> {
  const payload = new Uint8Array(new ArrayBuffer(LYRA_PAYLOAD_LEN));
  const mode = clampInt(effect.mode, 0, 16);
  const direction = effect.direction === 1 ? 1 : 0;
  const brightness = clampInt(effect.brightness, 0, 4);
  const uiSpeed = clampInt(effect.speed, 0, 4);
  const hwSpeed = 4 - uiSpeed;
  const color = clampInt(effect.color, 0, 7);

  payload[0] = LYRA_CMD_DEVICE_INFO;
  payload[7] = (mode & 0x1f) | ((direction & 0x01) << 5) | 0xc0;
  payload[9] = (brightness & 0x07) | ((hwSpeed & 0x07) << 4) | 0x88;
  payload[10] = (color & 0x07) | 0x08;
  return payload;
}

export function parseLyraDeviceInfo(reply: Uint8Array): LyraDeviceInfo | null {
  if (reply.length < 19 || reply[0] !== LYRA_CMD_DEVICE_INFO) {
    return null;
  }

  const mode = clampInt(reply[7] & 0x1f, 0, 16);
  const direction: 0 | 1 = ((reply[7] >> 5) & 0x01) === 1 ? 1 : 0;
  const brightness = clampInt(reply[9] & 0x07, 0, 4);
  const hwSpeed = clampInt((reply[9] >> 4) & 0x07, 0, 4);
  const speed = clampInt(4 - hwSpeed, 0, 4);
  const color = clampInt(reply[10] & 0x07, 0, 7);

  const modelNum =
    (reply[13] | (reply[14] << 8) | (reply[15] << 16) | (reply[16] << 24)) >>> 0;
  const modelId = `0x${modelNum.toString(16).toUpperCase().padStart(8, '0')}`;

  const fwMajor = reply[17];
  const fwMinor = reply[18];
  const firmware = `${fwMajor.toString(16).toUpperCase()}.${fwMinor
    .toString(16)
    .toUpperCase()
    .padStart(2, '0')}`;

  return {
    modelId,
    firmware,
    led: {
      mode,
      direction,
      brightness,
      speed,
      color,
    },
  };
}

function parseHexColor(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return [0, 0, 0];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return [0, 0, 0];
  return [r, g, b];
}

function toHexColor(r: number, g: number, b: number): string {
  const h = (v: number) => Math.min(255, Math.max(0, v)).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

export function encodeLyraCustomLe(colorMap: Record<number, string>): Uint8Array {
  const buf = new Uint8Array(LYRA_CUSTOM_LE_LEN);
  for (const [k, hex] of Object.entries(colorMap)) {
    const idx = Number(k);
    if (!Number.isInteger(idx) || idx < 0 || idx >= 120) continue;
    const [r, g, b] = parseHexColor(hex);
    const val = ((r >> 3) & 0x1f) | (((g >> 3) & 0x1f) << 5) | (((b >> 3) & 0x1f) << 10);
    buf[idx * 2] = val & 0xff;
    buf[idx * 2 + 1] = (val >> 8) & 0xff;
  }

  let xor = 0x5a;
  for (let i = 0; i < 0xfe; i++) {
    xor ^= buf[i];
  }
  buf[0xfe] = xor & 0xff;
  buf[0xff] = 0xa5;
  return buf;
}

export function decodeLyraCustomLe(buf: Uint8Array): Record<number, string> | null {
  if (buf.length < LYRA_CUSTOM_LE_LEN || buf[0xff] !== 0xa5) return null;
  let xor = 0x5a;
  for (let i = 0; i < 0xfe; i++) {
    xor ^= buf[i];
  }
  if ((xor & 0xff) !== buf[0xfe]) return null;

  const out: Record<number, string> = {};
  for (let idx = 0; idx < 120; idx++) {
    const val = buf[idx * 2] | (buf[idx * 2 + 1] << 8);
    if (val === 0) {
      out[idx] = '#000000';
      continue;
    }
    const r5 = val & 0x1f;
    const g5 = (val >> 5) & 0x1f;
    const b5 = (val >> 10) & 0x1f;
    const expand = (c5: number) => (c5 << 3) | (c5 >> 2);
    out[idx] = toHexColor(expand(r5), expand(g5), expand(b5));
  }
  return out;
}

export function calcLyraChecksum16(page: Uint8Array): number {
  let sum = 0xfa21;
  const half = page.length >> 1;
  for (let i = 0; i < half; i++) {
    const word = page[i] | (page[i + 1] << 8);
    sum = (sum + word) & 0xffff;
  }
  return sum;
}

export function buildLyraReadFlashPayload(
  flashAddr: number,
  length: number
): Uint8Array<ArrayBuffer> {
  const payload = new Uint8Array(new ArrayBuffer(LYRA_PAYLOAD_LEN));
  payload[0] = LYRA_CMD_READ_FLASH;
  payload[1] = flashAddr & 0xff;
  payload[2] = (flashAddr >> 8) & 0xff;
  payload[3] = length & 0xff;
  return payload;
}

export function buildLyraWriteFifoPayload(
  fifoOffset: number,
  chunk: Uint8Array
): Uint8Array<ArrayBuffer> {
  const payload = new Uint8Array(new ArrayBuffer(LYRA_PAYLOAD_LEN));
  const len = Math.min(28, chunk.length);
  payload[0] = LYRA_CMD_WRITE_FIFO;
  payload[1] = fifoOffset & 0xff;
  payload[2] = len & 0xff;
  payload.set(chunk.subarray(0, len), 3);
  return payload;
}

export function buildLyraWriteFlashPayload(
  flashAddr: number,
  length: number,
  checksum16: number
): Uint8Array<ArrayBuffer> {
  const payload = new Uint8Array(new ArrayBuffer(LYRA_PAYLOAD_LEN));
  payload[0] = LYRA_CMD_WRITE_FLASH;
  payload[1] = flashAddr & 0xff;
  payload[2] = (flashAddr >> 8) & 0xff;
  payload[3] = length & 0xff;
  payload[4] = 0xa5;
  payload[5] = checksum16 & 0xff;
  payload[6] = (checksum16 >> 8) & 0xff;
  return payload;
}
