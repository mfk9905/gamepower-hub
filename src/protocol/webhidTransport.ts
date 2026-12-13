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
const WIRELESS_VENDOR_IDS = [0x249a, 0x248a];
const WIRELESS_PRODUCT_ID = 0x5c2f;
const WIRED_PRODUCT_IDS = [0x5c2e, 0x5d2e, 0x5e2e];

export function isWirelessDevice(device: HIDDevice): boolean {
  return WIRELESS_VENDOR_IDS.includes(device.vendorId) && device.productId === WIRELESS_PRODUCT_ID;
}

export function isXctechMouseDevice(device: HIDDevice): boolean {
  const wireless = isWirelessDevice(device);
  const wired = device.vendorId === 0x248a && WIRED_PRODUCT_IDS.includes(device.productId);
  if (!wireless && !wired) return false;
  return (
    device.collections.some((c) => c.usagePage === 0xff01 && c.usage === 0x10) ||
    device.collections.some((c) => c.usagePage === 0xff01)
  );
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

  get hidDevice(): HIDDevice | null {
    return this.device;
  }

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

    // Prefer wired cable if attached, otherwise wireless receiver
    const wired = matches.find(
      (d) =>
        !isWirelessDevice(d) &&
        d.collections.some((c) => c.usagePage === 0xff01 && c.usage === 0x10)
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
    this._mode = isWirelessDevice(target) ? 'wireless' : 'wired';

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

    // Standard frame at offset 0 (wired USB, receiver-local 0x10, and write ACKs)
    if (this.pendingCmd !== null && buf[0] === this.pendingCmd && this.pendingResolve) {
      const normalized = buf.subarray(0, 32);
      this.emitLog('RX', normalized);
      const resolve = this.pendingResolve;
      this.clearPending();
      resolve(normalized);
      return;
    }

    // 2.4 GHz receiver (249A:5C2F / 248A:5C2F) shifts relayed read replies by +12 bytes:
    // bytes [0..7] carry the tail of the previous RF reply and [12..31] carry reply[0..19].
    if (
      this.pendingCmd !== null &&
      buf[12] === this.pendingCmd &&
      (buf[13] === 0x00 || buf[13] === 0x01 || buf[13] === 0x02) &&
      this.pendingResolve
    ) {
      const aligned = new Uint8Array(32);
      aligned.set(buf.subarray(12, 32), 0);
      this.emitLog('RX', aligned, 'RF offset-12 aligned');
      const resolve = this.pendingResolve;
      this.clearPending();
      resolve(aligned);
      return;
    }

    this.emitLog('RX', buf.subarray(0, 32));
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
