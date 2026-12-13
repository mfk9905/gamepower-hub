import {
  LYRA_CMD_DEVICE_INFO,
  LYRA_CMD_READ_FLASH,
  LYRA_CMD_WRITE_FIFO,
  LYRA_CMD_WRITE_FLASH,
  LYRA_CUSTOM_LE_ADDR,
  LYRA_CUSTOM_LE_LEN,
  LYRA_REPORT_ID,
  type LyraDeviceInfo,
  type LyraLedEffect,
  buildLyraGetInfoPayload,
  buildLyraReadFlashPayload,
  buildLyraSetLedPayload,
  buildLyraWriteFifoPayload,
  buildLyraWriteFlashPayload,
  calcLyraChecksum16,
  decodeLyraCustomLe,
  encodeLyraCustomLe,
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

interface PendingWaiter {
  cmd: number;
  match?: (reply: Uint8Array) => boolean;
  resolve: (buf: Uint8Array) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

export class LyraTransport {
  private device: HIDDevice | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private disconnectListeners = new Set<() => void>();
  private pending: PendingWaiter | null = null;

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
      const reply = await this.sendAndWait(buildLyraGetInfoPayload(), LYRA_CMD_DEVICE_INFO);
      const info = parseLyraDeviceInfo(reply);
      if (!info) {
        throw new Error('INVALID_DEVICE_INFO');
      }
      return info;
    });
  }

  setLedEffect(effect: LyraLedEffect): Promise<LyraDeviceInfo> {
    return this.enqueue(async () => {
      const reply = await this.sendAndWait(buildLyraSetLedPayload(effect), LYRA_CMD_DEVICE_INFO);
      const info = parseLyraDeviceInfo(reply);
      if (info) return info;
      const confirm = await this.sendAndWait(buildLyraGetInfoPayload(), LYRA_CMD_DEVICE_INFO);
      const parsed = parseLyraDeviceInfo(confirm);
      if (!parsed) {
        throw new Error('INVALID_LED_REPLY');
      }
      return parsed;
    });
  }

  readCustomLe(): Promise<Record<number, string>> {
    return this.enqueue(async () => {
      const out = new Uint8Array(LYRA_CUSTOM_LE_LEN);
      let offset = 0;
      const chunkMax = 27;

      while (offset < LYRA_CUSTOM_LE_LEN) {
        const chunkLen = Math.min(chunkMax, LYRA_CUSTOM_LE_LEN - offset);
        const addr = LYRA_CUSTOM_LE_ADDR + offset;
        const req = buildLyraReadFlashPayload(addr, chunkLen);
        const reply = await this.sendAndWait(
          req,
          LYRA_CMD_READ_FLASH,
          (r) => r.length >= 4 + chunkLen && r[1] === req[1] && r[2] === req[2] && r[3] === req[3]
        );
        out.set(reply.subarray(4, 4 + chunkLen), offset);
        offset += chunkLen;
      }

      return decodeLyraCustomLe(out) ?? {};
    });
  }

  writeCustomLe(colorMap: Record<number, string>): Promise<void> {
    return this.enqueue(async () => {
      const full = encodeLyraCustomLe(colorMap);
      const pageSize = 128;

      for (let pageOffset = 0; pageOffset < LYRA_CUSTOM_LE_LEN; pageOffset += pageSize) {
        const page = full.subarray(pageOffset, pageOffset + pageSize);
        let fifoOff = 0;
        while (fifoOff < page.length) {
          const chunk = page.subarray(fifoOff, Math.min(page.length, fifoOff + 28));
          const fifoReq = buildLyraWriteFifoPayload(fifoOff, chunk);
          await this.sendAndWait(
            fifoReq,
            LYRA_CMD_WRITE_FIFO,
            (r) => r.length >= 3 && r[1] === fifoReq[1] && r[2] === fifoReq[2]
          );
          fifoOff += chunk.length;
        }

        const flashAddr = LYRA_CUSTOM_LE_ADDR + pageOffset;
        const cs = calcLyraChecksum16(page);
        const flashReq = buildLyraWriteFlashPayload(flashAddr, page.length, cs);
        await this.sendAndWait(
          flashReq,
          LYRA_CMD_WRITE_FLASH,
          (r) =>
            r.length >= 4 &&
            r[1] === flashReq[1] &&
            r[2] === flashReq[2] &&
            r[3] === flashReq[3]
        );
      }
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

  private async sendAndWait(
    payload: Uint8Array<ArrayBuffer>,
    expectedCmd: number,
    match?: (reply: Uint8Array) => boolean
  ): Promise<Uint8Array> {
    if (!this.device || !this.device.opened) {
      throw new Error('DISCONNECTED');
    }

    const replyPromise = new Promise<Uint8Array>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.clearPending(new Error('TIMEOUT'));
      }, REPLY_TIMEOUT_MS);
      this.pending = {
        cmd: expectedCmd,
        match,
        resolve,
        reject,
        timer,
      };
    });

    await this.device.sendReport(LYRA_REPORT_ID, payload);
    return replyPromise;
  }

  private handleInputReport = (event: HIDInputReportEvent): void => {
    if (event.reportId !== LYRA_REPORT_ID || !this.pending) return;
    const view = event.data;
    const raw = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    if (raw.length === 0 || raw[0] !== this.pending.cmd) return;
    if (this.pending.match && !this.pending.match(raw)) return;

    const resolve = this.pending.resolve;
    this.clearPending();
    resolve(raw);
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
    if (!this.pending) return;
    clearTimeout(this.pending.timer);
    const reject = this.pending.reject;
    this.pending = null;
    if (err) {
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
