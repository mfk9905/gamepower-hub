import {
  LYRA_CMD_DEVICE_INFO,
  LYRA_REPORT_ID,
  type LyraDeviceInfo,
  type LyraLedEffect,
  buildLyraGetInfoPayload,
  buildLyraSetLedPayload,
  parseLyraDeviceInfo,
} from './lyraProtocol';

export const LYRA_VENDOR_ID = 0x32c2;
export const LYRA_PRODUCT_ID = 0x0015;
const REPLY_TIMEOUT_MS = 2500;

export const LYRA_FILTERS: HIDDeviceFilter[] = [
  { vendorId: LYRA_VENDOR_ID, productId: LYRA_PRODUCT_ID, usagePage: 0xff0f, usage: 0x01 },
  { vendorId: LYRA_VENDOR_ID, productId: LYRA_PRODUCT_ID },
];

export function isLyraKeyboardDevice(device: HIDDevice): boolean {
  if (device.vendorId !== LYRA_VENDOR_ID || device.productId !== LYRA_PRODUCT_ID) {
    return false;
  }
  return device.collections.some((c) => c.usagePage === 0xff0f);
}

export class LyraTransport {
  private device: HIDDevice | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private disconnectListeners = new Set<() => void>();

  private pendingResolve: ((buf: Uint8Array) => void) | null = null;
  private pendingReject: ((err: Error) => void) | null = null;
  private pendingTimer: ReturnType<typeof setTimeout> | null = null;

  static isSupported(): boolean {
    return typeof navigator !== 'undefined' && 'hid' in navigator;
  }

  static async findAuthorizedDevice(): Promise<HIDDevice | null> {
    if (!LyraTransport.isSupported()) return null;
    const devices = await navigator.hid.getDevices();
    const matches = devices.filter(
      (d) => d.vendorId === LYRA_VENDOR_ID && d.productId === LYRA_PRODUCT_ID
    );
    if (matches.length === 0) return null;
    return (
      matches.find((d) =>
        d.collections.some((c) => c.usagePage === 0xff0f && c.usage === 0x01)
      ) ??
      matches.find((d) => d.collections.some((c) => c.usagePage === 0xff0f)) ??
      matches[0]
    );
  }

  async connect(): Promise<HIDDevice> {
    if (!LyraTransport.isSupported()) {
      throw new Error('WEBHID_UNSUPPORTED');
    }
    const devices = await navigator.hid.requestDevice({ filters: LYRA_FILTERS });
    if (!devices || devices.length === 0) {
      throw new Error('NO_DEVICE_SELECTED');
    }
    const target =
      devices.find((d) =>
        d.collections.some((c) => c.usagePage === 0xff0f && c.usage === 0x01)
      ) ??
      devices.find((d) => d.collections.some((c) => c.usagePage === 0xff0f)) ??
      devices[0];
    return this.connectExisting(target);
  }

  async connectExisting(target: HIDDevice): Promise<HIDDevice> {
    if (!target.opened) {
      await target.open();
    }
    this.detachListeners();
    this.device = target;
    target.addEventListener('inputreport', this.handleInputReport);
    navigator.hid.addEventListener('disconnect', this.handleDisconnect);
    return target;
  }

  async disconnect(): Promise<void> {
    this.clearPending(new Error('DISCONNECTED'));
    const dev = this.device;
    this.detachListeners();
    this.device = null;
    if (dev && dev.opened) {
      try {
        await dev.close();
      } catch {
        // Ignore close errors
      }
    }
  }

  getDeviceInfo(): Promise<LyraDeviceInfo> {
    return this.enqueue(async () => {
      const reply = await this.sendAndWait(buildLyraGetInfoPayload());
      const info = parseLyraDeviceInfo(reply);
      if (!info) {
        throw new Error('INVALID_DEVICE_INFO');
      }
      return info;
    });
  }

  setLedEffect(effect: LyraLedEffect): Promise<LyraDeviceInfo> {
    return this.enqueue(async () => {
      const reply = await this.sendAndWait(buildLyraSetLedPayload(effect));
      const info = parseLyraDeviceInfo(reply);
      if (info) return info;
      // Fallback read-back if reply was short
      const confirm = await this.sendAndWait(buildLyraGetInfoPayload());
      const parsed = parseLyraDeviceInfo(confirm);
      if (!parsed) {
        throw new Error('INVALID_LED_REPLY');
      }
      return parsed;
    });
  }

  onDisconnect(cb: () => void): () => void {
    this.disconnectListeners.add(cb);
    return () => this.disconnectListeners.delete(cb);
  }

  private enqueue<T>(fn: () => Promise<T>): Promise<T> {
    const task = this.queue.then(fn);
    this.queue = task.catch(() => undefined);
    return task;
  }

  private async sendAndWait(payload: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
    if (!this.device || !this.device.opened) {
      throw new Error('DISCONNECTED');
    }

    const replyPromise = new Promise<Uint8Array>((resolve, reject) => {
      this.pendingResolve = resolve;
      this.pendingReject = reject;
      this.pendingTimer = setTimeout(() => {
        this.clearPending(new Error('TIMEOUT'));
      }, REPLY_TIMEOUT_MS);
    });

    await this.device.sendReport(LYRA_REPORT_ID, payload);
    return replyPromise;
  }

  private handleInputReport = (event: HIDInputReportEvent): void => {
    if (event.reportId !== LYRA_REPORT_ID) return;
    const view = event.data;
    const raw = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    if (raw.length === 0 || raw[0] !== LYRA_CMD_DEVICE_INFO) return;

    if (this.pendingResolve) {
      const resolve = this.pendingResolve;
      this.clearPending();
      resolve(raw);
    }
  };

  private handleDisconnect = (event: HIDConnectionEvent): void => {
    if (this.device && event.device === this.device) {
      this.clearPending(new Error('DISCONNECTED'));
      this.detachListeners();
      this.device = null;
      this.disconnectListeners.forEach((cb) => cb());
    }
  };

  private clearPending(err?: Error): void {
    if (this.pendingTimer) {
      clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }
    const reject = this.pendingReject;
    this.pendingResolve = null;
    this.pendingReject = null;
    if (err && reject) {
      reject(err);
    }
  }

  private detachListeners(): void {
    if (this.device) {
      this.device.removeEventListener('inputreport', this.handleInputReport);
    }
    if (LyraTransport.isSupported()) {
      navigator.hid.removeEventListener('disconnect', this.handleDisconnect);
    }
  }
}
