import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type BatteryViewModel,
  type WirelessBatterySnapshot,
  computeBatteryViewModel,
  loadLastWirelessBattery,
  saveLastWirelessBattery,
} from '../protocol/charging';
import type {
  ConnectionMode,
  DpiConfig,
  MouseDeviceInfo,
  MouseErrorCode,
  PollingRateHz,
  PowerConfig,
  RgbColor,
} from '../protocol/types';
import { WebHidTransport, isXctechMouseDevice } from '../protocol/webhidTransport';
import {
  CMD,
  DEFAULT_DPI_COLORS,
  MouseError,
  buildSetDpiColorsPayload,
  buildSetDpiPayload,
  buildSetPowerPayload,
  buildSetRatePayload,
  parseDeviceInfo,
  parseDpi,
  parseDpiColors,
  parsePollingRate,
  parsePower,
  parseReceiverFw,
} from '../protocol/xctech';

const WIRED_POLL_INTERVAL_MS = 15_000;
const WIRELESS_WAKE_POLL_MS = 2_000;
const WIRELESS_BATTERY_POLL_MS = 30_000;
const DPI_CACHE_STORAGE_KEY = 'gamepower-hub:radus-dpi-cache';

function loadCachedDpiStages(): number[] | undefined {
  try {
    const raw = localStorage.getItem(DPI_CACHE_STORAGE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length === 6) {
      return parsed.map((n) => Number(n));
    }
  } catch {
    // Ignore storage errors
  }
  return undefined;
}

function saveCachedDpiStages(stages: number[]): void {
  try {
    localStorage.setItem(DPI_CACHE_STORAGE_KEY, JSON.stringify(stages));
  } catch {
    // Ignore storage errors
  }
}

async function sendWithWirelessRetry(
  transport: WebHidTransport,
  activeMode: ConnectionMode,
  cmd: number,
  payload?: Uint8Array,
  isWrite = false
): Promise<Uint8Array> {
  try {
    return await transport.sendCommand(cmd, payload, isWrite);
  } catch (err) {
    if (activeMode === 'wireless' && err instanceof MouseError && err.code === 'IDLE_NO_REPLY') {
      await new Promise((r) => setTimeout(r, 250));
      return await transport.sendCommand(cmd, payload, isWrite);
    }
    throw err;
  }
}

export interface MouseControllerState {
  mode: ConnectionMode;
  busy: boolean;
  savingSection: 'dpi' | 'rate' | 'power' | null;
  deviceInfo: MouseDeviceInfo | null;
  batteryView: BatteryViewModel | null;
  pollingRate: PollingRateHz;
  dpi: DpiConfig;
  power: PowerConfig;
  errorCode: MouseErrorCode | null;
  errorDetail: string | null;
  toastSeq: number;
  chargeCompleteSeq: number;
}

const DEFAULT_DPI: DpiConfig = {
  activeIndex: 1,
  stageCount: 4,
  stages: [400, 800, 1600, 3200, 6400, 12000],
  colors: DEFAULT_DPI_COLORS.map((c) => ({ ...c })),
};

const DEFAULT_POWER: PowerConfig = {
  sleepSteps10s: 30,
  moveWakeup: true,
  moveCloseLight: false,
  debounceMs: 8,
};

export function useMouseController() {
  const transportRef = useRef<WebHidTransport | null>(null);
  const unsubsRef = useRef<Array<() => void>>([]);
  const syncInFlightRef = useRef(false);
  const wasWiredChargingRef = useRef(false);
  const notifiedFullRef = useRef(false);

  const [mode, setMode] = useState<ConnectionMode>('disconnected');
  const [busy, setBusy] = useState(false);
  const [savingSection, setSavingSection] = useState<'dpi' | 'rate' | 'power' | null>(null);
  const [deviceInfo, setDeviceInfo] = useState<MouseDeviceInfo | null>(null);
  const [pollingRate, setPollingRate] = useState<PollingRateHz>(1000);
  const [dpi, setDpi] = useState<DpiConfig>(DEFAULT_DPI);
  const [power, setPower] = useState<PowerConfig>(DEFAULT_POWER);
  const [errorCode, setErrorCode] = useState<MouseErrorCode | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [toastSeq, setToastSeq] = useState(0);
  const [chargeCompleteSeq, setChargeCompleteSeq] = useState(0);

  const [lastWireless, setLastWireless] = useState<WirelessBatterySnapshot | null>(() =>
    loadLastWirelessBattery()
  );
  const [chargingStartedAt, setChargingStartedAt] = useState<number | null>(null);
  const [clockTick, setClockTick] = useState(() => Date.now());

  const handleError = useCallback((err: unknown) => {
    if (err instanceof MouseError) {
      setErrorCode(err.code);
      setErrorDetail(err.message);
    } else if (err instanceof Error) {
      setErrorCode(null);
      setErrorDetail(err.message);
    } else {
      setErrorCode(null);
      setErrorDetail(String(err));
    }
  }, []);

  const clearError = useCallback(() => {
    setErrorCode(null);
    setErrorDetail(null);
  }, []);

  const cleanupTransport = useCallback(async () => {
    unsubsRef.current.forEach((fn) => fn());
    unsubsRef.current = [];
    const current = transportRef.current;
    transportRef.current = null;
    if (current) {
      await current.disconnect();
    }
  }, []);

  const updateBatterySnapshot = useCallback(
    (activeMode: ConnectionMode, info: MouseDeviceInfo) => {
      if (activeMode === 'wireless' && info.battery > 0) {
        const now = Date.now();
        saveLastWirelessBattery(info.battery, now);
        setLastWireless({ battery: info.battery, timestamp: now });
      }
      if (activeMode === 'wired' && info.charging) {
        wasWiredChargingRef.current = true;
        notifiedFullRef.current = false;
        setChargingStartedAt((prev) => prev ?? Date.now());
      } else if (activeMode === 'wired' && !info.charging) {
        if (wasWiredChargingRef.current && !notifiedFullRef.current) {
          notifiedFullRef.current = true;
          setChargeCompleteSeq((n) => n + 1);
        }
      } else {
        wasWiredChargingRef.current = false;
        notifiedFullRef.current = false;
        setChargingStartedAt(null);
      }
    },
    []
  );

  const syncFromMouse = useCallback(
    async (transport: WebHidTransport, activeMode: ConnectionMode) => {
      if (syncInFlightRef.current) return;
      syncInFlightRef.current = true;
      setBusy(true);
      clearError();

      try {
        let receiverFw: string | null = null;
        if (activeMode === 'wireless') {
          try {
            const fwReply = await transport.sendCommand(CMD.GET_RECEIVER_FW);
            receiverFw = parseReceiverFw(fwReply);
          } catch {
            // Receiver FW query is optional
          }
        }

        const infoReply = await transport.sendCommand(CMD.GET_INFO);
        const info = parseDeviceInfo(infoReply, receiverFw);
        setDeviceInfo(info);
        updateBatterySnapshot(activeMode, info);

        if (!info.online) {
          setErrorCode('ASLEEP');
          return;
        }

        try {
          await transport.sendCommand(CMD.INIT_PING);
        } catch {
          // Optional init ping
        }

        const rateReply = await sendWithWirelessRetry(transport, activeMode, CMD.GET_RATE);
        setPollingRate(parsePollingRate(rateReply));

        const dpiReply = await sendWithWirelessRetry(transport, activeMode, CMD.GET_DPI);
        const cachedStages = loadCachedDpiStages() ?? dpi.stages;
        const parsedDpi = parseDpi(dpiReply, info.sensorId, cachedStages);
        saveCachedDpiStages(parsedDpi.stages);

        let colors = DEFAULT_DPI_COLORS.map((c) => ({ ...c }));
        try {
          const colorsReply = await sendWithWirelessRetry(
            transport,
            activeMode,
            CMD.GET_DPI_COLORS
          );
          colors = parseDpiColors(colorsReply, dpi.colors);
        } catch {
          // Fallback to default colors
        }

        setDpi({
          activeIndex: parsedDpi.activeIndex,
          stageCount: parsedDpi.stageCount,
          stages: parsedDpi.stages,
          colors,
        });

        const powerReply = await sendWithWirelessRetry(transport, activeMode, CMD.GET_POWER);
        setPower(parsePower(powerReply));
      } catch (err) {
        handleError(err);
      } finally {
        syncInFlightRef.current = false;
        setBusy(false);
      }
    },
    [clearError, dpi.colors, dpi.stages, handleError, updateBatterySnapshot]
  );

  const attachAndConnect = useCallback(
    async (existingDevice?: HIDDevice) => {
      await cleanupTransport();
      clearError();

      const transport = new WebHidTransport();

      const unsubStatus = transport.onStatusFrame((frame) => {
        setDeviceInfo((prev) => {
          if (!prev) return prev;
          const wasOffline = !prev.online;
          const updated = { ...prev, online: frame.online, battery: frame.battery };
          if (transport.mode === 'wireless' && frame.battery > 0) {
            const now = Date.now();
            saveLastWirelessBattery(frame.battery, now);
            setLastWireless({ battery: frame.battery, timestamp: now });
          }
          if (wasOffline && frame.online && transportRef.current) {
            void syncFromMouse(transportRef.current, transportRef.current.mode);
          }
          return updated;
        });
      });

      const unsubDisconnect = transport.onDisconnect(() => {
        wasWiredChargingRef.current = false;
        notifiedFullRef.current = false;
        setMode('disconnected');
        setDeviceInfo(null);
        setChargingStartedAt(null);
      });

      unsubsRef.current = [unsubStatus, unsubDisconnect];
      transportRef.current = transport;

      try {
        const connectedMode = existingDevice
          ? await transport.connectExisting(existingDevice)
          : await transport.connect();
        setMode(connectedMode);
        if (connectedMode === 'wired') {
          setChargingStartedAt(Date.now());
        } else {
          setChargingStartedAt(null);
        }
        await syncFromMouse(transport, connectedMode);
      } catch (err) {
        await cleanupTransport();
        setMode('disconnected');
        setDeviceInfo(null);
        setChargingStartedAt(null);
        handleError(err);
      }
    },
    [cleanupTransport, clearError, handleError, syncFromMouse]
  );

  const connect = useCallback(async () => {
    await attachAndConnect();
  }, [attachAndConnect]);

  const disconnect = useCallback(async () => {
    wasWiredChargingRef.current = false;
    notifiedFullRef.current = false;
    await cleanupTransport();
    setMode('disconnected');
    setDeviceInfo(null);
    setChargingStartedAt(null);
    clearError();
  }, [cleanupTransport, clearError]);

  const refreshAll = useCallback(async () => {
    const t = transportRef.current;
    if (!t || t.mode === 'disconnected') return;
    await syncFromMouse(t, t.mode);
  }, [syncFromMouse]);

  // Auto-connect authorized device on load & seamlessly switch dongle <-> USB cable
  useEffect(() => {
    if (!WebHidTransport.isSupported()) return;

    let cancelled = false;
    void (async () => {
      const device = await WebHidTransport.findAuthorizedDevice();
      if (!cancelled && device && !transportRef.current) {
        await attachAndConnect(device);
      }
    })();

    const onHidConnect = (event: HIDConnectionEvent) => {
      if (!isXctechMouseDevice(event.device)) return;
      const currentDev = transportRef.current?.hidDevice;
      if (
        currentDev &&
        currentDev.vendorId === event.device.vendorId &&
        currentDev.productId === event.device.productId &&
        transportRef.current?.mode !== 'disconnected'
      ) {
        return;
      }
      // Switch automatically to the newly plugged cable or wireless receiver
      void attachAndConnect(event.device);
    };

    navigator.hid.addEventListener('connect', onHidConnect);
    return () => {
      cancelled = true;
      navigator.hid.removeEventListener('connect', onHidConnect);
    };
  }, [attachAndConnect]);

  // Auto-wake poll while wireless receiver is connected but mouse is asleep or idle
  useEffect(() => {
    if (mode !== 'wireless') return;
    const needsWakePoll =
      !deviceInfo || !deviceInfo.online || errorCode === 'ASLEEP' || errorCode === 'IDLE_NO_REPLY';
    if (!needsWakePoll) return;

    const timer = setInterval(() => {
      const t = transportRef.current;
      if (!t || t.mode !== 'wireless' || syncInFlightRef.current) return;
      void (async () => {
        try {
          const infoReply = await t.sendCommand(CMD.GET_INFO);
          const info = parseDeviceInfo(infoReply, deviceInfo?.receiverFirmware ?? null);
          if (info.online) {
            await syncFromMouse(t, 'wireless');
          } else {
            setDeviceInfo(info);
            updateBatterySnapshot('wireless', info);
          }
        } catch {
          // Wait for next wake poll
        }
      })();
    }, WIRELESS_WAKE_POLL_MS);

    return () => clearInterval(timer);
  }, [mode, deviceInfo, errorCode, syncFromMouse, updateBatterySnapshot]);

  // Poll GET_INFO every 30s while wireless and online for live battery updates
  useEffect(() => {
    if (mode !== 'wireless' || !deviceInfo?.online) return;

    const timer = setInterval(() => {
      const t = transportRef.current;
      if (!t || t.mode !== 'wireless' || syncInFlightRef.current) return;
      void (async () => {
        try {
          const infoReply = await t.sendCommand(CMD.GET_INFO);
          const info = parseDeviceInfo(infoReply, deviceInfo.receiverFirmware ?? null);
          setDeviceInfo((prev) => ({
            ...info,
            receiverFirmware: prev?.receiverFirmware ?? info.receiverFirmware,
          }));
          updateBatterySnapshot('wireless', info);
        } catch {
          // Ignore transient wireless battery poll errors
        }
      })();
    }, WIRELESS_BATTERY_POLL_MS);

    return () => clearInterval(timer);
  }, [mode, deviceInfo?.online, deviceInfo?.receiverFirmware, updateBatterySnapshot]);

  // Poll GET_INFO every 15s while wired to track charging completion & battery changes
  useEffect(() => {
    if (mode !== 'wired') return;

    const timer = setInterval(() => {
      const t = transportRef.current;
      if (!t || t.mode !== 'wired' || syncInFlightRef.current) return;
      void (async () => {
        try {
          const infoReply = await t.sendCommand(CMD.GET_INFO);
          const info = parseDeviceInfo(infoReply, null);
          setDeviceInfo((prev) => ({
            ...info,
            receiverFirmware: prev?.receiverFirmware ?? info.receiverFirmware,
          }));
          updateBatterySnapshot('wired', info);
        } catch {
          // Ignore transient poll errors
        }
      })();
    }, WIRED_POLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [mode, updateBatterySnapshot]);

  // 1-second timer for live MM:SS charging duration display
  useEffect(() => {
    if (mode !== 'wired' || !deviceInfo?.charging) return;
    const tick = setInterval(() => setClockTick(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [mode, deviceInfo?.charging]);

  const applyPollingRate = useCallback(
    async (nextRate: PollingRateHz) => {
      const t = transportRef.current;
      if (!t || t.mode === 'disconnected') return;
      setSavingSection('rate');
      clearError();
      try {
        await sendWithWirelessRetry(
          t,
          t.mode,
          CMD.SET_RATE,
          buildSetRatePayload(nextRate),
          true
        );
        const verify = await sendWithWirelessRetry(t, t.mode, CMD.GET_RATE);
        setPollingRate(parsePollingRate(verify));
        setToastSeq((n) => n + 1);
      } catch (err) {
        handleError(err);
      } finally {
        setSavingSection(null);
      }
    },
    [clearError, handleError]
  );

  const applyDpi = useCallback(
    async (
      nextActiveIndex: number,
      nextStageCount: number,
      nextStages: number[],
      nextColors: RgbColor[]
    ) => {
      const t = transportRef.current;
      if (!t || t.mode === 'disconnected' || !deviceInfo) return;
      setSavingSection('dpi');
      clearError();
      try {
        const payload = buildSetDpiPayload(
          nextActiveIndex,
          nextStageCount,
          nextStages,
          deviceInfo.sensorId
        );
        await sendWithWirelessRetry(t, t.mode, CMD.SET_DPI, payload, true);
        await sendWithWirelessRetry(
          t,
          t.mode,
          CMD.SET_DPI_COLORS,
          buildSetDpiColorsPayload(nextColors),
          true
        );

        const dpiReply = await sendWithWirelessRetry(t, t.mode, CMD.GET_DPI);
        const parsedDpi = parseDpi(dpiReply, deviceInfo.sensorId, nextStages);
        saveCachedDpiStages(parsedDpi.stages);
        let verifiedColors = nextColors;
        try {
          const colorsReply = await sendWithWirelessRetry(t, t.mode, CMD.GET_DPI_COLORS);
          verifiedColors = parseDpiColors(colorsReply, nextColors);
        } catch {
          // Ignore if color readback unsupported
        }

        setDpi({
          activeIndex: parsedDpi.activeIndex,
          stageCount: parsedDpi.stageCount,
          stages: parsedDpi.stages,
          colors: verifiedColors,
        });
        setToastSeq((n) => n + 1);
      } catch (err) {
        handleError(err);
      } finally {
        setSavingSection(null);
      }
    },
    [clearError, deviceInfo, handleError]
  );

  const applyPower = useCallback(
    async (nextPower: PowerConfig) => {
      const t = transportRef.current;
      if (!t || t.mode === 'disconnected') return;
      setSavingSection('power');
      clearError();
      try {
        await sendWithWirelessRetry(
          t,
          t.mode,
          CMD.SET_POWER,
          buildSetPowerPayload(nextPower),
          true
        );
        const verify = await sendWithWirelessRetry(t, t.mode, CMD.GET_POWER);
        setPower(parsePower(verify));
        setToastSeq((n) => n + 1);
      } catch (err) {
        handleError(err);
      } finally {
        setSavingSection(null);
      }
    },
    [clearError, handleError]
  );

  useEffect(() => {
    return () => {
      void cleanupTransport();
    };
  }, [cleanupTransport]);

  const batteryView = useMemo<BatteryViewModel | null>(() => {
    if (!deviceInfo || mode === 'disconnected') return null;
    return computeBatteryViewModel({
      mode,
      battery: deviceInfo.battery,
      charging: deviceInfo.charging,
      online: deviceInfo.online,
      lastWireless,
      chargingStartedAt,
      now: clockTick,
    });
  }, [deviceInfo, mode, lastWireless, chargingStartedAt, clockTick]);

  return {
    state: {
      mode,
      busy,
      savingSection,
      deviceInfo,
      batteryView,
      pollingRate,
      dpi,
      power,
      errorCode,
      errorDetail,
      toastSeq,
      chargeCompleteSeq,
    } satisfies MouseControllerState,
    connect,
    disconnect,
    refreshAll,
    applyPollingRate,
    applyDpi,
    applyPower,
    clearError,
  };
}
