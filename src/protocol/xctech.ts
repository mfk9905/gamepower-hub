import type {
  ButtonBinding,
  MouseDeviceInfo,
  MouseErrorCode,
  PollingRateHz,
  PowerConfig,
  RgbColor,
  SensorConfig,
  SensorSpec,
  StatusFrame,
} from './types';

export const XCTECH_FILTERS: HIDDeviceFilter[] = [
  { vendorId: 0x249a, productId: 0x5c2f, usagePage: 0xff01, usage: 0x10 },
  { vendorId: 0x248a, productId: 0x5c2e, usagePage: 0xff01, usage: 0x10 },
  { vendorId: 0x248a, productId: 0x5d2e, usagePage: 0xff01, usage: 0x10 },
  { vendorId: 0x248a, productId: 0x5e2e, usagePage: 0xff01, usage: 0x10 },
];

export const CMD = {
  SET_RATE: 0x02,
  SET_DPI: 0x03,
  SET_DPI_COLORS: 0x04,
  SET_SENSOR: 0x06,
  SET_POWER: 0x07,
  SET_BUTTONS: 0x09,
  GET_INFO: 0x10,
  INIT_PING: 0x11,
  GET_RATE: 0x12,
  GET_DPI: 0x13,
  GET_DPI_COLORS: 0x14,
  GET_SENSOR: 0x16,
  GET_POWER: 0x17,
  GET_RECEIVER_FW: 0x20,
  STATUS_FRAME: 0xc0,
} as const;

export const CMD_NAMES: Record<number, string> = {
  [CMD.SET_RATE]: 'SET_RATE',
  [CMD.SET_DPI]: 'SET_DPI',
  [CMD.SET_DPI_COLORS]: 'SET_DPI_COLORS',
  [CMD.SET_SENSOR]: 'SET_SENSOR',
  [CMD.SET_POWER]: 'SET_POWER',
  [CMD.SET_BUTTONS]: 'SET_BUTTONS',
  [CMD.GET_INFO]: 'GET_INFO',
  [CMD.INIT_PING]: 'INIT_PING',
  [CMD.GET_RATE]: 'GET_RATE',
  [CMD.GET_DPI]: 'GET_DPI',
  [CMD.GET_DPI_COLORS]: 'GET_DPI_COLORS',
  [CMD.GET_SENSOR]: 'GET_SENSOR',
  [CMD.GET_POWER]: 'GET_POWER',
  [CMD.GET_RECEIVER_FW]: 'GET_RECEIVER_FW',
  [CMD.STATUS_FRAME]: 'STATUS_FRAME',
};

export interface SleepOption {
  steps: number;
  seconds: number;
}

export const SLEEP_OPTIONS: SleepOption[] = [
  { steps: 1, seconds: 10 },
  { steps: 3, seconds: 30 },
  { steps: 6, seconds: 60 },
  { steps: 12, seconds: 120 },
  { steps: 30, seconds: 300 },
  { steps: 60, seconds: 600 },
  { steps: 120, seconds: 1200 },
  { steps: 180, seconds: 1800 },
];

export const DEFAULT_DPI_COLORS: RgbColor[] = [
  { r: 239, g: 68, b: 68 },   // Red
  { r: 45, g: 212, b: 191 },  // Teal
  { r: 59, g: 130, b: 246 },  // Blue
  { r: 245, g: 158, b: 11 },  // Amber
  { r: 168, g: 85, b: 247 },  // Purple
  { r: 34, g: 197, b: 94 },   // Green
];

export class MouseError extends Error {
  readonly code: MouseErrorCode;

  constructor(code: MouseErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'MouseError';
    this.code = code;
  }
}

export function getCommandName(cmd: number): string {
  return CMD_NAMES[cmd] ?? `CMD_0x${cmd.toString(16).padStart(2, '0').toUpperCase()}`;
}

export function formatHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(' ');
}

export function computeChecksum(buf: Uint8Array): number {
  let sum = 0;
  const end = Math.min(30, buf.length - 1);
  for (let i = 4; i <= end; i++) {
    sum = (sum + buf[i]) & 0xff;
  }
  return sum;
}

export function verifyChecksum(buf: Uint8Array): boolean {
  return buf.length >= 32 && computeChecksum(buf) === buf[31];
}

export function buildPacket(cmd: number, payload?: Uint8Array, isWrite = false): Uint8Array {
  const pkt = new Uint8Array(32);
  pkt[0] = cmd & 0xff;
  pkt[1] = 0x00;
  pkt[2] = isWrite ? 0x01 : 0x00;
  const len = payload ? Math.min(27, payload.length) : 0;
  pkt[3] = len;
  if (payload && len > 0) {
    pkt.set(payload.subarray(0, len), 4);
  }
  pkt[31] = computeChecksum(pkt);
  return pkt;
}

export function getSensorSpec(sensorId: number): SensorSpec {
  switch (sensorId) {
    case 0x95:
      return { id: sensorId, name: 'PAW3395', minDpi: 50, maxDpi: 26000, step: 50 };
    case 0x96:
      return { id: sensorId, name: 'PAW3950', minDpi: 50, maxDpi: 32000, step: 50 };
    case 0x11:
      return { id: sensorId, name: 'PAW3311', minDpi: 50, maxDpi: 18000, step: 50 };
    case 0x05:
      return { id: sensorId, name: 'PAW3311 / 12K', minDpi: 50, maxDpi: 12000, step: 50 };
    case 0x35:
      return { id: sensorId, name: 'PAW3335', minDpi: 100, maxDpi: 16000, step: 100 };
    case 0x25:
      return { id: sensorId, name: 'PAW3325 / 3327', minDpi: 100, maxDpi: 10000, step: 100 };
    case 0x26:
      return { id: sensorId, name: 'PMW3327', minDpi: 200, maxDpi: 10000, step: 100 };
    case 0x04:
      return { id: sensorId, name: 'Sensor 0x04', minDpi: 100, maxDpi: 8000, step: 100 };
    case 0x10:
    case 0x12:
      return { id: sensorId, name: `Sensor 0x${sensorId.toString(16)}`, minDpi: 100, maxDpi: 4800, step: 100 };
    default:
      return {
        id: sensorId,
        name: `Sensor 0x${sensorId.toString(16).padStart(2, '0')}`,
        minDpi: 50,
        maxDpi: 26000,
        step: 50,
      };
  }
}

export function clampDpi(sensorId: number, dpi: number): number {
  const spec = getSensorSpec(sensorId);
  const clamped = Math.min(spec.maxDpi, Math.max(spec.minDpi, dpi));
  return Math.round(clamped / spec.step) * spec.step;
}

export function encodeDpi(sensorId: number, dpi: number): number {
  const d = clampDpi(sensorId, dpi);
  switch (sensorId) {
    case 0x96:
      return d <= 26000 ? Math.round(d / 50) - 1 : 519 + Math.round((d - 26000) / 1000);
    case 0x11:
      if (d <= 10000) return Math.round(d / 50);
      if (d < 13000) return 200 + Math.round((d - 10000) / 100);
      return 221 + Math.round((d - 13000) / 1000);
    case 0x05:
      return d <= 6400 ? Math.round(d / 50) : 128 + Math.round((d - 6400) / 100);
    case 0x25:
      return d <= 5000 ? Math.round(d / 100) : 50 + Math.round((d - 5000) / 500);
    case 0x26:
      return d <= 5000 ? Math.round(d / 100) - 1 : 50 + Math.round((d - 5000) / 500);
    case 0x04:
    case 0x10:
    case 0x12:
    case 0x35:
      return Math.round(d / 100);
    case 0x95:
    default:
      return Math.max(0, Math.round(d / 50) - 1);
  }
}

export function decodeDpi(sensorId: number, raw: number): number {
  let dpi: number;
  switch (sensorId) {
    case 0x96:
      dpi = raw >= 521 ? (raw - 494) * 1000 : (raw + 1) * 50;
      break;
    case 0x11:
      if (raw <= 200) dpi = raw * 50;
      else if (raw < 221) dpi = 10000 + (raw - 200) * 100;
      else dpi = 13000 + (raw - 221) * 1000;
      break;
    case 0x05:
      dpi = raw <= 128 ? raw * 50 : 6400 + (raw - 128) * 100;
      break;
    case 0x25:
      dpi = raw <= 50 ? raw * 100 : 5000 + (raw - 50) * 500;
      break;
    case 0x26:
      dpi = raw < 50 ? (raw + 1) * 100 : 5000 + (raw - 50) * 500;
      break;
    case 0x04:
    case 0x10:
    case 0x12:
    case 0x35:
      dpi = raw * 100;
      break;
    case 0x95:
    default:
      dpi = (raw + 1) * 50;
      break;
  }
  const spec = getSensorSpec(sensorId);
  return Math.min(spec.maxDpi, Math.max(spec.minDpi, dpi));
}

export function parseDeviceInfo(buf: Uint8Array, receiverFirmware: string | null = null): MouseDeviceInfo {
  const idBytes = buf.subarray(4, 8);
  const deviceId = Array.from(idBytes)
    .filter((b) => b >= 0x20 && b <= 0x7e)
    .map((b) => String.fromCharCode(b))
    .join('')
    .trim() || 'XCTECH';

  const fwMajor = buf[8];
  const fwMinor = buf[9];
  const mouseFirmware =
    fwMajor !== 0 || fwMinor !== 0
      ? `${fwMajor.toString(16)}.${fwMinor.toString(16).padStart(2, '0')}`
      : null;

  const sensorId = buf[10];
  const spec = getSensorSpec(sensorId);
  const rateCapability = buf[11];
  const supportedRates: PollingRateHz[] = [125, 250, 500, 1000];
  if (rateCapability === 0x20) {
    supportedRates.push(2000, 4000);
  } else if (rateCapability === 0x40) {
    supportedRates.push(2000, 4000, 8000);
  }

  return {
    deviceId,
    sensorId,
    sensorName: spec.name,
    minDpi: spec.minDpi,
    maxDpi: spec.maxDpi,
    dpiStep: spec.step,
    rateCapability,
    supportedRates,
    charging: buf[12] === 1,
    battery: Math.min(100, Math.max(0, buf[13])),
    online: buf[14] !== 0,
    receiverFirmware,
    mouseFirmware,
  };
}

const RATE_TO_BYTE_MAP: Record<PollingRateHz, number> = {
  125: 0x08,
  250: 0x04,
  500: 0x02,
  1000: 0x01,
  2000: 0x10,
  4000: 0x20,
  8000: 0x40,
};

const BYTE_TO_RATE_MAP: Record<number, PollingRateHz> = {
  0x08: 125,
  0x04: 250,
  0x02: 500,
  0x01: 1000,
  0x10: 2000,
  0x20: 4000,
  0x40: 8000,
};

export function rateToByte(hz: PollingRateHz): number {
  return RATE_TO_BYTE_MAP[hz] ?? 0x01;
}

export function byteToRate(byte: number): PollingRateHz {
  return BYTE_TO_RATE_MAP[byte] ?? 1000;
}

export function parsePollingRate(buf: Uint8Array): PollingRateHz {
  return byteToRate(buf[4]);
}

export function buildSetRatePayload(hz: PollingRateHz): Uint8Array {
  return new Uint8Array([rateToByte(hz)]);
}

export function parseDpi(buf: Uint8Array, sensorId: number): {
  activeIndex: number;
  stageCount: number;
  stages: number[];
} {
  const packed = buf[4];
  const stageCount = Math.max(1, Math.min(6, packed & 0x0f));
  const activeIndex = Math.max(0, Math.min(stageCount - 1, (packed >> 4) & 0x0f));
  const stages: number[] = [];

  for (let i = 0; i < 6; i++) {
    const lo = buf[5 + i * 4];
    const hi = buf[6 + i * 4];
    const raw = lo | (hi << 8);
    stages.push(decodeDpi(sensorId, raw));
  }

  return { activeIndex, stageCount, stages };
}

export function buildSetDpiPayload(
  activeIndex: number,
  stageCount: number,
  stages: number[],
  sensorId: number
): Uint8Array {
  const safeCount = Math.max(1, Math.min(6, stageCount));
  const safeActive = Math.max(0, Math.min(safeCount - 1, activeIndex));
  const payload = new Uint8Array(25); // 1 + 6 * 4 = 25 bytes (0x19)
  payload[0] = ((safeActive & 0x0f) << 4) | (safeCount & 0x0f);

  for (let i = 0; i < 6; i++) {
    const dpi = stages[i] ?? stages[safeCount - 1] ?? 800;
    const raw = encodeDpi(sensorId, dpi);
    const lo = raw & 0xff;
    const hi = (raw >> 8) & 0xff;
    const offset = 1 + i * 4;
    payload[offset] = lo;
    payload[offset + 1] = hi;
    payload[offset + 2] = lo;
    payload[offset + 3] = hi;
  }

  return payload;
}

export function parseDpiColors(buf: Uint8Array): RgbColor[] {
  const colors: RgbColor[] = [];
  for (let i = 0; i < 6; i++) {
    colors.push({
      r: buf[4 + i * 3] ?? 0,
      g: buf[5 + i * 3] ?? 0,
      b: buf[6 + i * 3] ?? 0,
    });
  }
  return colors;
}

export function buildSetDpiColorsPayload(colors: RgbColor[]): Uint8Array {
  const payload = new Uint8Array(18);
  for (let i = 0; i < 6; i++) {
    const c = colors[i] ?? DEFAULT_DPI_COLORS[i];
    payload[i * 3] = Math.min(255, Math.max(0, Math.round(c.r)));
    payload[i * 3 + 1] = Math.min(255, Math.max(0, Math.round(c.g)));
    payload[i * 3 + 2] = Math.min(255, Math.max(0, Math.round(c.b)));
  }
  return payload;
}

export function parsePower(buf: Uint8Array): PowerConfig {
  return {
    sleepSteps10s: Math.max(1, buf[4] || 30),
    moveWakeup: buf[5] !== 0,
    moveCloseLight: buf[6] !== 0,
    debounceMs: Math.min(20, Math.max(0, buf[7] ?? 8)),
  };
}

export function buildSetPowerPayload(power: PowerConfig): Uint8Array {
  return new Uint8Array([
    Math.min(255, Math.max(1, Math.round(power.sleepSteps10s))),
    power.moveWakeup ? 1 : 0,
    power.moveCloseLight ? 1 : 0,
    Math.min(20, Math.max(0, Math.round(power.debounceMs))),
  ]);
}

export function parseReceiverFw(buf: Uint8Array): string {
  return `${buf[4].toString(16)}.${buf[5].toString(16).padStart(2, '0')}`;
}

export function parseStatusFrame(buf: Uint8Array): StatusFrame | null {
  if (buf.length < 3 || buf[0] !== CMD.STATUS_FRAME) return null;
  return {
    online: buf[1] === 1,
    battery: Math.min(100, Math.max(0, buf[2])),
  };
}

export function parseSensor(buf: Uint8Array): SensorConfig {
  return {
    lodMm: buf[4] === 1 ? 1 : 2,
    motionSync: buf[5] !== 0,
    angleSnap: buf[6] !== 0,
  };
}

export function buildSetSensorPayload(cfg: SensorConfig): Uint8Array {
  return new Uint8Array([
    cfg.lodMm === 1 ? 1 : 2,
    cfg.motionSync ? 1 : 0,
    cfg.angleSnap ? 1 : 0,
    0,
    0,
  ]);
}

export const FACTORY_BUTTONS: ButtonBinding[] = [
  { kind: 'mouse', b0: 0x10, b1: 0x01, b2: 0x00 }, // Left
  { kind: 'mouse', b0: 0x10, b1: 0x02, b2: 0x00 }, // Right
  { kind: 'mouse', b0: 0x10, b1: 0x04, b2: 0x00 }, // Middle
  { kind: 'mouse', b0: 0x10, b1: 0x08, b2: 0x00 }, // Back
  { kind: 'mouse', b0: 0x10, b1: 0x10, b2: 0x00 }, // Forward
  { kind: 'dpi', b0: 0x40, b1: 0x01, b2: 0x00 },   // DPI Loop
];

export interface ButtonPresetDef {
  id: string;
  tr: string;
  en: string;
  binding: ButtonBinding;
}

export const BUTTON_PRESETS: ButtonPresetDef[] = [
  { id: 'left', tr: 'Sol Tık', en: 'Left Click', binding: { kind: 'mouse', b0: 0x10, b1: 0x01, b2: 0x00 } },
  { id: 'right', tr: 'Sağ Tık', en: 'Right Click', binding: { kind: 'mouse', b0: 0x10, b1: 0x02, b2: 0x00 } },
  { id: 'middle', tr: 'Orta Tık', en: 'Middle Click', binding: { kind: 'mouse', b0: 0x10, b1: 0x04, b2: 0x00 } },
  { id: 'back', tr: 'Geri', en: 'Back', binding: { kind: 'mouse', b0: 0x10, b1: 0x08, b2: 0x00 } },
  { id: 'forward', tr: 'İleri', en: 'Forward', binding: { kind: 'mouse', b0: 0x10, b1: 0x10, b2: 0x00 } },
  { id: 'scroll_up', tr: 'Yukarı Kaydır', en: 'Scroll Up', binding: { kind: 'wheel', b0: 0x20, b1: 0x01, b2: 0x00 } },
  { id: 'scroll_down', tr: 'Aşağı Kaydır', en: 'Scroll Down', binding: { kind: 'wheel', b0: 0x20, b1: 0xff, b2: 0x00 } },
  { id: 'scroll_left', tr: 'Sola Kaydır', en: 'Scroll Left', binding: { kind: 'mouse', b0: 0x10, b1: 0x00, b2: 0xf5 } },
  { id: 'scroll_right', tr: 'Sağa Kaydır', en: 'Scroll Right', binding: { kind: 'mouse', b0: 0x10, b1: 0x00, b2: 0xf6 } },
  { id: 'dpi_loop', tr: 'DPI Döngü', en: 'DPI Loop', binding: { kind: 'dpi', b0: 0x40, b1: 0x01, b2: 0x00 } },
  { id: 'dpi_up', tr: 'DPI Artır (+)', en: 'DPI Up (+)', binding: { kind: 'dpi', b0: 0x40, b1: 0x02, b2: 0x00 } },
  { id: 'dpi_down', tr: 'DPI Azalt (-)', en: 'DPI Down (-)', binding: { kind: 'dpi', b0: 0x40, b1: 0x03, b2: 0x00 } },
  { id: 'play_pause', tr: 'Medya: Oynat / Duraklat', en: 'Media: Play / Pause', binding: { kind: 'media', b0: 0x80, b1: 0xcd, b2: 0x00 } },
  { id: 'next_track', tr: 'Medya: Sonraki Parça', en: 'Media: Next Track', binding: { kind: 'media', b0: 0x80, b1: 0xb5, b2: 0x00 } },
  { id: 'prev_track', tr: 'Medya: Önceki Parça', en: 'Media: Previous Track', binding: { kind: 'media', b0: 0x80, b1: 0xb6, b2: 0x00 } },
  { id: 'vol_up', tr: 'Ses Artır (+)', en: 'Volume Up', binding: { kind: 'media', b0: 0x80, b1: 0xe9, b2: 0x00 } },
  { id: 'vol_down', tr: 'Ses Azalt (-)', en: 'Volume Down', binding: { kind: 'media', b0: 0x80, b1: 0xea, b2: 0x00 } },
  { id: 'mute', tr: 'Sesi Kapat (Mute)', en: 'Mute Audio', binding: { kind: 'media', b0: 0x80, b1: 0xe2, b2: 0x00 } },
  { id: 'calc', tr: 'Hesap Makinesi', en: 'Calculator', binding: { kind: 'media', b0: 0x80, b1: 0x92, b2: 0x01 } },
  { id: 'browser', tr: 'Tarayıcı', en: 'Web Browser', binding: { kind: 'media', b0: 0x80, b1: 0x23, b2: 0x02 } },
  { id: 'disabled', tr: 'Devre Dışı', en: 'Disabled', binding: { kind: 'disabled', b0: 0x60, b1: 0x00, b2: 0x00 } },
];

export interface HidKeyOption {
  usage: number;
  label: string;
}

export const HID_KEY_OPTIONS: HidKeyOption[] = [
  ...Array.from({ length: 26 }, (_, i) => ({
    usage: 0x04 + i,
    label: String.fromCharCode(65 + i),
  })),
  ...Array.from({ length: 9 }, (_, i) => ({
    usage: 0x1e + i,
    label: String(i + 1),
  })),
  { usage: 0x27, label: '0' },
  { usage: 0x28, label: 'Enter' },
  { usage: 0x29, label: 'Esc' },
  { usage: 0x2a, label: 'Backspace' },
  { usage: 0x2b, label: 'Tab' },
  { usage: 0x2c, label: 'Space' },
  { usage: 0x3a, label: 'F1' },
  { usage: 0x3b, label: 'F2' },
  { usage: 0x3c, label: 'F3' },
  { usage: 0x3d, label: 'F4' },
  { usage: 0x3e, label: 'F5' },
  { usage: 0x3f, label: 'F6' },
  { usage: 0x40, label: 'F7' },
  { usage: 0x41, label: 'F8' },
  { usage: 0x42, label: 'F9' },
  { usage: 0x43, label: 'F10' },
  { usage: 0x44, label: 'F11' },
  { usage: 0x45, label: 'F12' },
  { usage: 0x4f, label: '→' },
  { usage: 0x50, label: '←' },
  { usage: 0x51, label: '↓' },
  { usage: 0x52, label: '↑' },
];

export function buildSetButtonsPacket(buttons: ButtonBinding[]): Uint8Array {
  const pkt = new Uint8Array(32);
  pkt[0] = CMD.SET_BUTTONS;
  pkt[1] = 0x00;
  pkt[2] = 0x01;
  // Vendor quirk verified in docs/PROTOCOL.md: length byte MUST be 0x0F even though 18 bytes follow
  pkt[3] = 0x0f;
  for (let i = 0; i < 6; i++) {
    const b = buttons[i] ?? FACTORY_BUTTONS[i];
    pkt[4 + i * 3] = b.b0 & 0xff;
    pkt[5 + i * 3] = b.b1 & 0xff;
    pkt[6 + i * 3] = b.b2 & 0xff;
  }
  pkt[31] = computeChecksum(pkt);
  return pkt;
}
