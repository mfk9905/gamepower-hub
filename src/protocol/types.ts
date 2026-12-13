export type ConnectionMode = 'disconnected' | 'wireless' | 'wired' | 'demo';

export type PollingRateHz = 125 | 250 | 500 | 1000 | 2000 | 4000 | 8000;

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface SensorSpec {
  id: number;
  name: string;
  minDpi: number;
  maxDpi: number;
  step: number;
}

export interface MouseDeviceInfo {
  deviceId: string;
  sensorId: number;
  sensorName: string;
  minDpi: number;
  maxDpi: number;
  dpiStep: number;
  rateCapability: number;
  supportedRates: PollingRateHz[];
  charging: boolean;
  battery: number;
  online: boolean;
  receiverFirmware: string | null;
  mouseFirmware: string | null;
}

export interface DpiConfig {
  activeIndex: number;
  stageCount: number;
  stages: number[];
  colors: RgbColor[];
}

export interface PowerConfig {
  sleepSteps10s: number;
  moveWakeup: boolean;
  moveCloseLight: boolean;
  debounceMs: number;
}

export interface SensorConfig {
  lodMm: 1 | 2;
  motionSync: boolean;
  angleSnap: boolean;
}

export type ButtonKind = 'mouse' | 'wheel' | 'dpi' | 'media' | 'keyboard' | 'disabled';

export interface ButtonBinding {
  kind: ButtonKind;
  b0: number;
  b1: number;
  b2: number;
}

export interface StatusFrame {
  online: boolean;
  battery: number;
}

export interface PacketLogEntry {
  id: number;
  timestamp: number;
  direction: 'TX' | 'RX';
  command: number;
  commandName: string;
  status: number | null;
  checksumValid: boolean;
  hex: string;
  note?: string;
}

export type MouseErrorCode =
  | 'WEBHID_UNSUPPORTED'
  | 'NO_DEVICE_SELECTED'
  | 'INTERFACE_NOT_FOUND'
  | 'IDLE_NO_REPLY'
  | 'ASLEEP'
  | 'TIMEOUT'
  | 'CHECKSUM_ERROR'
  | 'DISCONNECTED';

export interface MouseTransport {
  readonly mode: ConnectionMode;
  connect(): Promise<ConnectionMode>;
  disconnect(): Promise<void>;
  sendCommand(cmd: number, payload?: Uint8Array, isWrite?: boolean): Promise<Uint8Array>;
  sendRawPacket?(packet: Uint8Array): Promise<Uint8Array>;
  onStatusFrame(cb: (frame: StatusFrame) => void): () => void;
  onPacketLog(cb: (entry: PacketLogEntry) => void): () => void;
  onDisconnect(cb: () => void): () => void;
}
