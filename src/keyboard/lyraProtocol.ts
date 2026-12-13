export const LYRA_REPORT_ID = 0x0f;
export const LYRA_PAYLOAD_LEN = 31;
export const LYRA_CMD_DEVICE_INFO = 0x20;

export interface LyraLedEffect {
  mode: number;
  direction: 0 | 1;
  brightness: number;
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
  const mode = clampInt(effect.mode, 0, 15);
  const direction = effect.direction === 1 ? 1 : 0;
  const brightness = clampInt(effect.brightness, 0, 4);
  const uiSpeed = clampInt(effect.speed, 0, 4);
  const hwSpeed = 4 - uiSpeed;
  const color = clampInt(effect.color, 0, 7);

  // KBDriver offsets shifted by -1 because WebHID sends Report ID 0x0F separately:
  // buf[8] -> payload[7], buf[10] -> payload[9], buf[11] -> payload[10]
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

  const mode = clampInt(reply[7] & 0x1f, 0, 15);
  const direction: 0 | 1 = ((reply[7] >> 5) & 0x01) === 1 ? 1 : 0;
  const brightness = clampInt(reply[9] & 0x07, 0, 4);
  const hwSpeed = clampInt((reply[9] >> 4) & 0x07, 0, 4);
  const speed = clampInt(4 - hwSpeed, 0, 4);
  const color = clampInt(reply[10] & 0x07, 0, 7);

  // ModelID uint32 LE at reply[13..16] (Go buf[14..17])
  const modelNum =
    (reply[13] | (reply[14] << 8) | (reply[15] << 16) | (reply[16] << 24)) >>> 0;
  const modelId = `0x${modelNum.toString(16).toUpperCase().padStart(8, '0')}`;

  // Firmware uint16 BE at reply[17..18] (Go buf[18..19])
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
