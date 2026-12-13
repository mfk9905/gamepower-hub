import type {
  ConnectionMode,
  MouseTransport,
  PacketLogEntry,
  StatusFrame,
} from './types';
import {
  CMD,
  MouseError,
  XCTECH_FILTERS,
  buildPacket,
  formatHex,
  getCommandName,
  parseStatusFrame,
  verifyChecksum,
} from './xctech';

const REPLY_TIMEOUT_MS = 3500;
const WIRED_PRODUCT_IDS = [0x5c2e, 0x5d2e, 0x5e2e];

export function isXctechMouseDevice(device: HIDDevice): boolean {
  const isWireless = device.vendorId === 0x249a && device.productId === 0x5c2f;
  const isWired =
    device.vendorId === 0x248a && WIRED_PRODUCT_IDS.includes(device.productId);
  if (!isWireless && !isWired) return false;
  return device.collections.some((c) => c.usagePage === 0xff01);
}

export class WebHidTransport implements MouseTransport {
  private device: HIDDevice | null = null;
  private _mode: ConnectionMode = 'disconnected';
  private queue: Promise<unknown> = Promise.resolve();
  private logCounter = 1;

  private statusListeners = new Set<(frame: StatusFrame) => void>();
  private logListeners = new Set<(entry: PacketLogEntry) => void>();
  private disconnectListeners = new Set<() => void>();

  private pendingCmd: number | null = null;
  private pendingResolve: ((buf: Uint8Array) => void) | null = null;
  private pendingReject: ((err: Error) => void) | null = null;
  private pendingTimer: ReturnType<typeof setTimeout> | null = null;

  get mode(): ConnectionMode {
    return this._mode;
  }

  static isSupported(): boolean {
    return typeof navigator !== 'undefined' && 'hid' in navigator;
  }

  static async findAuthorizedDevice(): Promise<HIDDevice | null> {
    if (!WebHidTransport.isSupported()) return null;
    const devices = await navigator.hid.getDevices();
    const matches = devices.filter(isXctechMouseDevice);
    if (matches.length === 0) return null;

    // Prefer wired cable if both or cable attached, otherwise wireless receiver
    const wired = matches.find(
      (d) => d.vendorId === 0x248a && d.collections.some((c) => c.usagePage === 0xff01 && c.usage === 0x10)
    );
    if (wired) return wired;

    return (
      matches.find((d) =>
        d.collections.some((c) => c.usagePage === 0xff01 && c.usage === 0x10)
      ) ?? matches[0]
    );
  }

  async connect(): Promise<ConnectionMode> {
    if (!WebHidTransport.isSupported()) {
      throw new MouseError('WEBHID_UNSUPPORTED');
    }

    const devices = await navigator.hid.requestDevice({ filters: XCTECH_FILTERS });
    if (!devices || devices.length === 0) {
      throw new MouseError('NO_DEVICE_SELECTED');
    }

    const target =
      devices.find((d) =>
        d.collections.some((c) => c.usagePage === 0xff01 && c.usage === 0x10)
      ) ??
      devices.find((d) => d.collections.some((c) => c.usagePage === 0xff01)) ??
      devices[0];

    if (!target) {
      throw new MouseError('INTERFACE_NOT_FOUND');
    }

    return this.connectExisting(target);
  }

  async connectExisting(target: HIDDevice): Promise<ConnectionMode> {
    if (!WebHidTransport.isSupported()) {
      throw new MouseError('WEBHID_UNSUPPORTED');
    }

    if (!target.opened) {
      await target.open();
    }

    this.detachDeviceListeners();
    this.device = target;
    this._mode = target.vendorId === 0x249a ? 'wireless' : 'wired';

    target.addEventListener('inputreport', this.handleInputReport);
    navigator.hid.addEventListener('disconnect', this.handleHidDisconnect);

    return this._mode;
  }

  async disconnect(): Promise<void> {
    this.clearPending(new MouseError('DISCONNECTED'));
    const dev = this.device;
    this.detachDeviceListeners();
    this.device = null;
    this._mode = 'disconnected';
    if (dev && dev.opened) {
      try {
        await dev.close();
      } catch {
        // Ignore close errors
      }
    }
  }

  sendCommand(cmd: number, payload?: Uint8Array, isWrite = false): Promise<Uint8Array> {
    const packet = buildPacket(cmd, payload, isWrite);
    return this.sendRawPacket(packet);
  }

  sendRawPacket(packet: Uint8Array): Promise<Uint8Array> {
    const task = this.queue.then(() => this.executePacket(packet));
    this.queue = task.catch(() => undefined);
    return task;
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

  private async executePacket(packet: Uint8Array): Promise<Uint8Array> {
    if (!this.device || !this.device.opened) {
      throw new MouseError('DISCONNECTED');
    }

    const cmd = packet[0];
    this.emitLog('TX', packet);

    const replyPromise = new Promise<Uint8Array>((resolve, reject) => {
      this.pendingCmd = cmd;
      this.pendingResolve = resolve;
      this.pendingReject = reject;
      this.pendingTimer = setTimeout(() => {
        this.clearPending(new MouseError('TIMEOUT'));
      }, REPLY_TIMEOUT_MS);
    });

    const report = new Uint8Array(new ArrayBuffer(packet.length));
    report.set(packet);
    await this.device.sendReport(0, report);
    const reply = await replyPromise;

    if (reply[1] === 0x01) {
      throw new MouseError('IDLE_NO_REPLY');
    }
    if (reply[1] === 0x02) {
      throw new MouseError('ASLEEP');
    }

    return reply;
  }

  private handleInputReport = (event: HIDInputReportEvent): void => {
    const view = event.data;
    const raw = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    const buf = new Uint8Array(Math.max(32, raw.length));
    buf.set(raw);

    if (buf[0] === CMD.STATUS_FRAME) {
      this.emitLog('RX', buf.subarray(0, 32), 'Async status');
      const status = parseStatusFrame(buf);
      if (status) {
        this.statusListeners.forEach((cb) => cb(status));
      }
      return;
    }

    this.emitLog('RX', buf.subarray(0, 32));

    if (this.pendingCmd !== null && buf[0] === this.pendingCmd && this.pendingResolve) {
      const resolve = this.pendingResolve;
      this.clearPending();
      resolve(buf.subarray(0, 32));
    }
  };

  private handleHidDisconnect = (event: HIDConnectionEvent): void => {
    if (this.device && event.device === this.device) {
      this.clearPending(new MouseError('DISCONNECTED'));
      this.detachDeviceListeners();
      this.device = null;
      this._mode = 'disconnected';
      this.disconnectListeners.forEach((cb) => cb());
    }
  };

  private detachDeviceListeners(): void {
    if (this.device) {
      this.device.removeEventListener('inputreport', this.handleInputReport);
    }
    if (WebHidTransport.isSupported()) {
      navigator.hid.removeEventListener('disconnect', this.handleHidDisconnect);
    }
  }

  private clearPending(err?: Error): void {
    if (this.pendingTimer) {
      clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }
    const reject = this.pendingReject;
    this.pendingCmd = null;
    this.pendingResolve = null;
    this.pendingReject = null;
    if (err && reject) {
      reject(err);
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
