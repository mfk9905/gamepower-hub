export const LYRA_VENDOR_ID = 0x32c2;
export const LYRA_PRODUCT_ID = 0x0015;

export const LYRA_FILTERS: HIDDeviceFilter[] = [
  { vendorId: LYRA_VENDOR_ID, productId: LYRA_PRODUCT_ID },
];

export function isLyraKeyboardDevice(device: HIDDevice): boolean {
  return device.vendorId === LYRA_VENDOR_ID && device.productId === LYRA_PRODUCT_ID;
}

export class LyraTransport {
  private device: HIDDevice | null = null;
  private disconnectListeners = new Set<() => void>();

  static isSupported(): boolean {
    return typeof navigator !== 'undefined' && 'hid' in navigator;
  }

  static async findAuthorizedDevice(): Promise<HIDDevice | null> {
    if (!LyraTransport.isSupported()) return null;
    const devices = await navigator.hid.getDevices();
    const matches = devices.filter(isLyraKeyboardDevice);
    if (matches.length === 0) return null;
    return (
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
    navigator.hid.addEventListener('disconnect', this.handleDisconnect);
    return target;
  }

  async disconnect(): Promise<void> {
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

  onDisconnect(cb: () => void): () => void {
    this.disconnectListeners.add(cb);
    return () => this.disconnectListeners.delete(cb);
  }

  private handleDisconnect = (event: HIDConnectionEvent): void => {
    if (this.device && event.device === this.device) {
      this.detachListeners();
      this.device = null;
      this.disconnectListeners.forEach((cb) => cb());
    }
  };

  private detachListeners(): void {
    if (LyraTransport.isSupported()) {
      navigator.hid.removeEventListener('disconnect', this.handleDisconnect);
    }
  }
}
