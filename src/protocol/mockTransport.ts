import type {
  ConnectionMode,
  MouseTransport,
  PacketLogEntry,
  PollingRateHz,
  PowerConfig,
  RgbColor,
  StatusFrame,
} from './types';
import {
  CMD,
  DEFAULT_DPI_COLORS,
  FACTORY_BUTTONS,
  MouseError,
  buildPacket,
  buildSetDpiColorsPayload,
  buildSetDpiPayload,
  buildSetPowerPayload,
  buildSetRatePayload,
  buildSetSensorPayload,
  computeChecksum,
  formatHex,
  getCommandName,
  parseDpi,
  parseDpiColors,
  parsePower,
  parseSensor,
  rateToByte,
  verifyChecksum,
} from './xctech';

export class MockMouseTransport implements MouseTransport {
  private _mode: ConnectionMode = 'disconnected';
  private logCounter = 1;

  private statusListeners = new Set<(frame: StatusFrame) => void>();
  private logListeners = new Set<(entry: PacketLogEntry) => void>();
  private disconnectListeners = new Set<() => void>();

  private sensorId = 0x11; // PAW3311
  private rate: PollingRateHz = 1000;
  private activeIndex = 1;
  private stageCount = 4;
  private stages = [400, 800, 1600, 3200, 6400, 12000];
  private colors: RgbColor[] = DEFAULT_DPI_COLORS.map((c) => ({ ...c }));
  private power: PowerConfig = {
    sleepSteps10s: 30,
    moveWakeup: true,
    moveCloseLight: false,
    debounceMs: 8,
  };
  private sensor = { lodMm: 2 as 1 | 2, motionSync: true, angleSnap: false };
  private buttons = FACTORY_BUTTONS.map((b) => ({ ...b }));
  private battery = 84;
  private charging = false;
  private online = true;

  get mode(): ConnectionMode {
    return this._mode;
  }

  async connect(): Promise<ConnectionMode> {
    this._mode = 'demo';
    return this._mode;
  }

  async disconnect(): Promise<void> {
    this._mode = 'disconnected';
    this.disconnectListeners.forEach((cb) => cb());
  }

  onStatusFrame(cb: (frame: StatusFrame) => void): () => void {
    this.statusListeners.add(cb);
    return () => this.statusListeners.delete(cb);
  }

  onPacketLog(cb: (entry: PacketLogEntry) => void): () => void {
    this.logListeners.add(cb);
    return () => this.logListeners.delete(cb);
  }

  onDisconnect(cb: () => void): () => void {
    this.disconnectListeners.add(cb);
    return () => this.disconnectListeners.delete(cb);
  }

  async sendCommand(cmd: number, payload?: Uint8Array, isWrite = false): Promise<Uint8Array> {
    const tx = buildPacket(cmd, payload, isWrite);
    return this.sendRawPacket(tx);
  }

  async sendRawPacket(tx: Uint8Array): Promise<Uint8Array> {
    if (this._mode === 'disconnected') {
      throw new MouseError('DISCONNECTED');
    }

    this.emitLog('TX', tx, 'Demo');

    await new Promise((r) => setTimeout(r, 25));

    const rx = this.buildReply(tx[0], tx);
    this.emitLog('RX', rx, 'Demo');
    return rx;
  }

  private buildReply(cmd: number, tx: Uint8Array): Uint8Array {
    switch (cmd) {
      case CMD.GET_INFO: {
        // RADS, fw 41.01, sensor 0x11 (PAW3311), rateCap 0x10
        const p = new Uint8Array([
          0x52, 0x41, 0x44, 0x53, // RADS
          0x41, 0x01,             // fw 41.01
          this.sensorId,          // sensor
          0x10,                   // 125-1000 Hz
          this.charging ? 1 : 0,  // charging
          this.battery,           // battery %
          this.online ? 1 : 0,    // online
        ]);
        return buildPacket(cmd, p, true);
      }
      case CMD.GET_RECEIVER_FW:
        return buildPacket(cmd, new Uint8Array([0x41, 0x01]), true);
      case CMD.GET_RATE:
        return buildPacket(cmd, new Uint8Array([rateToByte(this.rate)]), true);
      case CMD.SET_RATE: {
        const nextRate = tx[4];
        const map: Record<number, PollingRateHz> = {
          0x08: 125,
          0x04: 250,
          0x02: 500,
          0x01: 1000,
          0x10: 2000,
          0x20: 4000,
          0x40: 8000,
        };
        if (map[nextRate]) {
          this.rate = map[nextRate];
        }
        return buildPacket(cmd, buildSetRatePayload(this.rate), true);
      }
      case CMD.GET_DPI:
        return buildPacket(
          cmd,
          buildSetDpiPayload(this.activeIndex, this.stageCount, this.stages, this.sensorId),
          true
        );
      case CMD.SET_DPI: {
        const parsed = parseDpi(tx, this.sensorId);
        this.activeIndex = parsed.activeIndex;
        this.stageCount = parsed.stageCount;
        this.stages = parsed.stages;
        return buildPacket(
          cmd,
          buildSetDpiPayload(this.activeIndex, this.stageCount, this.stages, this.sensorId),
          true
        );
      }
      case CMD.GET_DPI_COLORS:
        return buildPacket(cmd, buildSetDpiColorsPayload(this.colors), true);
      case CMD.SET_DPI_COLORS: {
        this.colors = parseDpiColors(tx);
        return buildPacket(cmd, buildSetDpiColorsPayload(this.colors), true);
      }
      case CMD.GET_POWER:
        return buildPacket(cmd, buildSetPowerPayload(this.power), true);
      case CMD.SET_POWER: {
        this.power = parsePower(tx);
        return buildPacket(cmd, buildSetPowerPayload(this.power), true);
      }
      case CMD.GET_SENSOR:
        return buildPacket(cmd, buildSetSensorPayload(this.sensor), true);
      case CMD.SET_SENSOR: {
        this.sensor = parseSensor(tx);
        return buildPacket(cmd, buildSetSensorPayload(this.sensor), true);
      }
      case CMD.SET_BUTTONS: {
        for (let i = 0; i < 6; i++) {
          this.buttons[i] = {
            ...this.buttons[i],
            b0: tx[4 + i * 3],
            b1: tx[5 + i * 3],
            b2: tx[6 + i * 3],
          };
        }
        return buildPacket(cmd, new Uint8Array([0]), true);
      }
      default: {
        const rx = new Uint8Array(32);
        rx[0] = cmd;
        rx[31] = computeChecksum(rx);
        return rx;
      }
    }
  }

  private emitLog(direction: 'TX' | 'RX', buf: Uint8Array, note?: string): void {
    const entry: PacketLogEntry = {
      id: this.logCounter++,
      timestamp: Date.now(),
      direction,
      command: buf[0],
      commandName: getCommandName(buf[0]),
      status: direction === 'RX' ? buf[1] : null,
      checksumValid: verifyChecksum(buf),
      hex: formatHex(buf),
      note,
    };
    this.logListeners.forEach((cb) => cb(entry));
  }
}
