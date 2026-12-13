import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type BatteryViewModel,
  type WirelessBatterySnapshot,
  computeBatteryViewModel,
  loadLastWirelessBattery,
  saveLastWirelessBattery,
} from '../protocol/charging';
import type {
  ButtonBinding,
  ConnectionMode,
  DpiConfig,
  MouseDeviceInfo,
  MouseErrorCode,
  PollingRateHz,
  PowerConfig,
  RgbColor,
  SensorConfig,
} from '../protocol/types';
import { WebHidTransport, isXctechMouseDevice } from '../protocol/webhidTransport';
import {
  CMD,
  DEFAULT_DPI_COLORS,
  FACTORY_BUTTONS,
  MouseError,
  buildSetButtonsPacket,
  buildSetDpiColorsPayload,
  buildSetDpiPayload,
  buildSetPowerPayload,
  buildSetRatePayload,
  buildSetSensorPayload,
  parseDeviceInfo,
  parseDpi,
  parseDpiColors,
  parsePollingRate,
  parsePower,
  parseReceiverFw,
  parseSensor,
} from '../protocol/xctech';

const WIRED_POLL_INTERVAL_MS = 15_000;
const BUTTONS_STORAGE_KEY = 'gamepower-hub:radus-buttons';

function loadSavedButtons(): ButtonBinding[] {
  try {
    const raw = localStorage.getItem(BUTTONS_STORAGE_KEY);
    if (!raw) return FACTORY_BUTTONS.map((b) => ({ ...b }));
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length === 6) {
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return FACTORY_BUTTONS.map((b) => ({ ...b }));
}

function saveButtons(buttons: ButtonBinding[]): void {
  try {
    localStorage.setItem(BUTTONS_STORAGE_KEY, JSON.stringify(buttons));
  } catch {
    // Ignore storage errors
  }
}

export interface MouseControllerState {
  mode: ConnectionMode;
  busy: boolean;
  savingSection: 'dpi' | 'rate' | 'power' | 'sensor' | 'buttons' | null;
  deviceInfo: MouseDeviceInfo | null;
  batteryView: BatteryViewModel | null;
  pollingRate: PollingRateHz;
  dpi: DpiConfig;
  power: PowerConfig;
  sensor: SensorConfig;
  buttons: ButtonBinding[];
  errorCode: MouseErrorCode | null;
  errorDetail: string | null;
  toastSeq: number;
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

const DEFAULT_SENSOR: SensorConfig = {
  lodMm: 2,
  motionSync: false,
  angleSnap: false,
};

export function useMouseController() {
  const transportRef = useRef<WebHidTransport | null>(null);
  const unsubsRef = useRef<Array<() => void>>([]);
  const syncInFlightRef = useRef(false);

  const [mode, setMode] = useState<ConnectionMode>('disconnected');
  const [busy, setBusy] = useState(false);
  const [savingSection, setSavingSection] = useState<
    'dpi' | 'rate' | 'power' | 'sensor' | 'buttons' | null
  >(null);
  const [deviceInfo, setDeviceInfo] = useState<MouseDeviceInfo | null>(null);
  const [pollingRate, setPollingRate] = useState<PollingRateHz>(1000);
  const [dpi, setDpi] = useState<DpiConfig>(DEFAULT_DPI);
  const [power, setPower] = useState<PowerConfig>(DEFAULT_POWER);
  const [sensor, setSensor] = useState<SensorConfig>(DEFAULT_SENSOR);
  const [buttons, setButtons] = useState<ButtonBinding[]>(() => loadSavedButtons());
  const [errorCode, setErrorCode] = useState<MouseErrorCode | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [toastSeq, setToastSeq] = useState(0);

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
        setChargingStartedAt((prev) => prev ?? Date.now());
      } else if (activeMode !== 'wired' || !info.charging) {
        if (activeMode !== 'wired') {
          setChargingStartedAt(null);
        }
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

        const rateReply = await transport.sendCommand(CMD.GET_RATE);
        setPollingRate(parsePollingRate(rateReply));

        const dpiReply = await transport.sendCommand(CMD.GET_DPI);
        const parsedDpi = parseDpi(dpiReply, info.sensorId);

        let colors = DEFAULT_DPI_COLORS.map((c) => ({ ...c }));
        try {
          const colorsReply = await transport.sendCommand(CMD.GET_DPI_COLORS);
          colors = parseDpiColors(colorsReply);
        } catch {
          // Fallback to default colors
        }

        setDpi({
          activeIndex: parsedDpi.activeIndex,
          stageCount: parsedDpi.stageCount,
          stages: parsedDpi.stages,
          colors,
        });

        const powerReply = await transport.sendCommand(CMD.GET_POWER);
        setPower(parsePower(powerReply));

        try {
          const sensorReply = await transport.sendCommand(CMD.GET_SENSOR);
          setSensor(parseSensor(sensorReply));
        } catch {
          // Optional on older variants
        }
      } catch (err) {
        handleError(err);
      } finally {
        syncInFlightRef.current = false;
        setBusy(false);
      }
    },
    [clearError, handleError, updateBatterySnapshot]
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
      // Switch automatically to the newly plugged cable or wireless receiver
      void attachAndConnect(event.device);
    };

    navigator.hid.addEventListener('connect', onHidConnect);
    return () => {
      cancelled = true;
      navigator.hid.removeEventListener('connect', onHidConnect);
    };
  }, [attachAndConnect]);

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
        await t.sendCommand(CMD.SET_RATE, buildSetRatePayload(nextRate), true);
        const verify = await t.sendCommand(CMD.GET_RATE);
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
        await t.sendCommand(CMD.SET_DPI, payload, true);
        await t.sendCommand(CMD.SET_DPI_COLORS, buildSetDpiColorsPayload(nextColors), true);

        const dpiReply = await t.sendCommand(CMD.GET_DPI);
        const parsedDpi = parseDpi(dpiReply, deviceInfo.sensorId);
        let verifiedColors = nextColors;
        try {
          const colorsReply = await t.sendCommand(CMD.GET_DPI_COLORS);
          verifiedColors = parseDpiColors(colorsReply);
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
        await t.sendCommand(CMD.SET_POWER, buildSetPowerPayload(nextPower), true);
        const verify = await t.sendCommand(CMD.GET_POWER);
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

  const applySensor = useCallback(
    async (nextSensor: SensorConfig) => {
      const t = transportRef.current;
      if (!t || t.mode === 'disconnected') return;
      setSavingSection('sensor');
      clearError();
      try {
        await t.sendCommand(CMD.SET_SENSOR, buildSetSensorPayload(nextSensor), true);
        const verify = await t.sendCommand(CMD.GET_SENSOR);
        setSensor(parseSensor(verify));
        setToastSeq((n) => n + 1);
      } catch (err) {
        handleError(err);
      } finally {
        setSavingSection(null);
      }
    },
    [clearError, handleError]
  );

  const applyButtons = useCallback(
    async (nextButtons: ButtonBinding[]) => {
      const t = transportRef.current;
      if (!t || t.mode === 'disconnected') return;
      setSavingSection('buttons');
      clearError();
      try {
        const pkt = buildSetButtonsPacket(nextButtons);
        await t.sendRawPacket(pkt);
        setButtons(nextButtons);
        saveButtons(nextButtons);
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
      sensor,
      buttons,
      errorCode,
      errorDetail,
      toastSeq,
    } satisfies MouseControllerState,
    connect,
    disconnect,
    refreshAll,
    applyPollingRate,
    applyDpi,
    applyPower,
    applySensor,
    applyButtons,
    clearError,
  };
}
