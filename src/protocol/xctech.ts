import type {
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
  { vendorId: 0x248a, productId: 0x5c2f, usagePage: 0xff01, usage: 0x10 },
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

export function parseDpi(
  buf: Uint8Array,
  sensorId: number,
  fallbackStages?: number[]
): {
  activeIndex: number;
  stageCount: number;
  stages: number[];
} {
  const packed = buf[4];
  const stageCount = Math.max(1, Math.min(6, packed & 0x0f));
  const activeIndex = Math.max(0, Math.min(stageCount - 1, (packed >> 4) & 0x0f));
  const stages: number[] = [];

  // Wireless 2.4G offset-12 replies deliver bytes [0..19] of 0x13 (stages 1..4 intact; bytes >= 20 zero-padded)
  const payloadLen = buf[3];
  const truncated20 = payloadLen >= 0x19 && buf.subarray(20, 32).every((b) => b === 0);

  for (let i = 0; i < 6; i++) {
    const lo = buf[5 + i * 4];
    const hi = buf[6 + i * 4];
    const raw = lo | (hi << 8);
    if (truncated20 && i >= 4 && raw === 0) {
      const fb = fallbackStages?.[i] ?? (i === 4 ? 6400 : 12000);
      stages.push(clampDpi(sensorId, fb));
    } else {
      stages.push(decodeDpi(sensorId, raw));
    }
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

export function parseDpiColors(buf: Uint8Array, fallbackColors?: RgbColor[]): RgbColor[] {
  const colors: RgbColor[] = [];
  const truncated20 = buf[3] >= 0x12 && buf.subarray(20, 32).every((b) => b === 0);
  for (let i = 0; i < 6; i++) {
    if (truncated20 && i === 5) {
      const fb = fallbackColors?.[5] ?? DEFAULT_DPI_COLORS[5];
      colors.push({ ...fb });
    } else {
      colors.push({
        r: buf[4 + i * 3] ?? 0,
        g: buf[5 + i * 3] ?? 0,
        b: buf[6 + i * 3] ?? 0,
      });
    }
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
    angleSnap: buf[5] !== 0,
    rippleControl: buf[6] !== 0,
    extraByte3: buf[7] ?? 0,
    extraByte4: buf[8] ?? 0,
  };
}

export function buildSetSensorPayload(cfg: SensorConfig): Uint8Array {
  return new Uint8Array([
    cfg.lodMm === 1 ? 1 : 2,
    cfg.angleSnap ? 1 : 0,
    cfg.rippleControl ? 1 : 0,
    cfg.extraByte3 ?? 0,
    cfg.extraByte4 ?? 0,
  ]);
}
