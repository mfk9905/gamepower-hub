import { useCallback, useEffect, useRef, useState } from 'react';
import { LYRA_CUSTOM_PRESETS, LYRA_ROWS } from '../keyboard/lyraLayout';
import {
  DEFAULT_LYRA_LED,
  type LyraDeviceInfo,
  type LyraLedEffect,
} from '../keyboard/lyraProtocol';
import { LyraTransport, isLyraKeyboardDevice } from '../keyboard/lyraTransport';

const VALID_CODES = new Set(LYRA_ROWS.flat().map((k) => k.code));

function resolveKeyCode(e: KeyboardEvent): string {
  if (VALID_CODES.has(e.code)) return e.code;
  if (e.key === ' ') return 'Space';
  return e.code;
}

export function useKeyboardController(isActiveView: boolean) {
  const transportRef = useRef<LyraTransport | null>(null);
  const unsubDisconnectRef = useRef<(() => void) | null>(null);
  const pressTimesRef = useRef<Map<string, number>>(new Map());

  const [connected, setConnected] = useState(false);
  const [productName, setProductName] = useState<string>('GamePower Lyra 60M');
  const [deviceInfo, setDeviceInfo] = useState<LyraDeviceInfo | null>(null);
  const [ledEffect, setLedEffect] = useState<LyraLedEffect>(DEFAULT_LYRA_LED);
  const [savingLed, setSavingLed] = useState(false);
  const [ledToastSeq, setLedToastSeq] = useState(0);
  const [customColors, setCustomColors] = useState<Record<number, string>>(() => ({
    ...LYRA_CUSTOM_PRESETS.fps,
  }));
  const [loadingCustom, setLoadingCustom] = useState(false);
  const [savingCustom, setSavingCustom] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [activeCodes, setActiveCodes] = useState<Set<string>>(() => new Set());
  const [testedCodes, setTestedCodes] = useState<Set<string>>(() => new Set());
  const [peakNkro, setPeakNkro] = useState(0);
  const [lastKeyLabel, setLastKeyLabel] = useState<string | null>(null);
  const [lastPressMs, setLastPressMs] = useState<number | null>(null);

  const cleanup = useCallback(async () => {
    if (unsubDisconnectRef.current) {
      unsubDisconnectRef.current();
      unsubDisconnectRef.current = null;
    }
    const t = transportRef.current;
    transportRef.current = null;
    if (t) {
      await t.disconnect();
    }
  }, []);

  const syncDeviceInfo = useCallback(async (t: LyraTransport) => {
    try {
      const info = await t.getDeviceInfo();
      setDeviceInfo(info);
      setLedEffect(info.led);
    } catch {
      // Ignore if device is busy or interface differs
    }
  }, []);

  const attachDevice = useCallback(
    async (existing?: HIDDevice) => {
      await cleanup();
      setErrorMsg(null);
      const t = new LyraTransport();
      unsubDisconnectRef.current = t.onDisconnect(() => {
        setConnected(false);
        setDeviceInfo(null);
      });
      transportRef.current = t;
      try {
        const dev = existing ? await t.connectExisting(existing) : await t.connect();
        setConnected(true);
        if (dev.productName) {
          setProductName(dev.productName);
        }
        await syncDeviceInfo(t);
      } catch (err) {
        await cleanup();
        setConnected(false);
        setDeviceInfo(null);
        if (err instanceof Error && err.message !== 'NO_DEVICE_SELECTED') {
          setErrorMsg(err.message);
        }
      }
    },
    [cleanup, syncDeviceInfo]
  );

  const connect = useCallback(async () => {
    await attachDevice();
  }, [attachDevice]);

  const disconnect = useCallback(async () => {
    await cleanup();
    setConnected(false);
    setDeviceInfo(null);
    setErrorMsg(null);
  }, [cleanup]);

  const refreshInfo = useCallback(async () => {
    const t = transportRef.current;
    if (!t) return;
    setErrorMsg(null);
    await syncDeviceInfo(t);
  }, [syncDeviceInfo]);

  const applyLedEffect = useCallback(async (next: LyraLedEffect) => {
    const t = transportRef.current;
    if (!t) return;
    setLedEffect(next);
    setSavingLed(true);
    setErrorMsg(null);
    try {
      const confirmed = await t.setLedEffect(next);
      setDeviceInfo(confirmed);
      setLedEffect(confirmed.led);
      setLedToastSeq((n) => n + 1);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setSavingLed(false);
    }
  }, []);

  const loadCustomColors = useCallback(async () => {
    const t = transportRef.current;
    if (!t) return;
    setLoadingCustom(true);
    setErrorMsg(null);
    try {
      const decoded = await t.readCustomLe();
      if (Object.keys(decoded).length > 0) {
        setCustomColors(decoded);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingCustom(false);
    }
  }, []);

  const applyCustomColors = useCallback(
    async (colors: Record<number, string>, brightness?: number) => {
      const t = transportRef.current;
      if (!t) return;
      setSavingCustom(true);
      setErrorMsg(null);
      try {
        await t.writeCustomLe(colors);
        setCustomColors(colors);
        const confirmed = await t.setLedEffect({
          ...ledEffect,
          mode: 16,
          brightness: brightness ?? ledEffect.brightness,
        });
        setDeviceInfo(confirmed);
        setLedEffect(confirmed.led);
        setLedToastSeq((n) => n + 1);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : String(err));
      } finally {
        setSavingCustom(false);
      }
    },
    [ledEffect]
  );

  const applyCustomBrightness = useCallback(
    async (brightness: number) => {
      const next = { ...ledEffect, mode: 16, brightness };
      setLedEffect(next);
      const t = transportRef.current;
      if (!t) return;
      setSavingCustom(true);
      setErrorMsg(null);
      try {
        const confirmed = await t.setLedEffect(next);
        setDeviceInfo(confirmed);
        setLedEffect(confirmed.led);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : String(err));
      } finally {
        setSavingCustom(false);
      }
    },
    [ledEffect]
  );

  useEffect(() => {
    if (!LyraTransport.isSupported()) return;

    let cancelled = false;
    void (async () => {
      const existing = await LyraTransport.findAuthorizedDevice();
      if (!cancelled && existing && !transportRef.current) {
        await attachDevice(existing);
      }
    })();

    const onConnect = (event: HIDConnectionEvent) => {
      if (isLyraKeyboardDevice(event.device)) {
        void attachDevice(event.device);
      }
    };

    navigator.hid.addEventListener('connect', onConnect);
    return () => {
      cancelled = true;
      navigator.hid.removeEventListener('connect', onConnect);
    };
  }, [attachDevice]);

  useEffect(() => {
    if (!isActiveView) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const code = resolveKeyCode(e);
      if (!VALID_CODES.has(code)) return;

      if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) {
        e.preventDefault();
      }

      if (!pressTimesRef.current.has(code)) {
        pressTimesRef.current.set(code, performance.now());
      }

      setActiveCodes((prev) => {
        if (prev.has(code)) return prev;
        const next = new Set(prev);
        next.add(code);
        setPeakNkro((p) => Math.max(p, next.size));
        return next;
      });

      setTestedCodes((prev) => {
        if (prev.has(code)) return prev;
        const next = new Set(prev);
        next.add(code);
        return next;
      });

      const keyDef = LYRA_ROWS.flat().find((k) => k.code === code);
      if (keyDef) {
        setLastKeyLabel(keyDef.label);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const code = resolveKeyCode(e);
      const started = pressTimesRef.current.get(code);
      if (started !== undefined) {
        setLastPressMs(Math.max(1, Math.round(performance.now() - started)));
        pressTimesRef.current.delete(code);
      }

      setActiveCodes((prev) => {
        if (!prev.has(code)) return prev;
        const next = new Set(prev);
        next.delete(code);
        return next;
      });
    };

    const handleBlur = () => {
      pressTimesRef.current.clear();
      setActiveCodes(new Set());
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [isActiveView]);

  const toggleManualTest = useCallback((code: string) => {
    setTestedCodes((prev) => {
      const next = new Set(prev);
      if (next.has(code)) {
        next.delete(code);
      } else {
        next.add(code);
      }
      return next;
    });
    const keyDef = LYRA_ROWS.flat().find((k) => k.code === code);
    if (keyDef) {
      setLastKeyLabel(keyDef.label);
    }
  }, []);

  const resetTester = useCallback(() => {
    pressTimesRef.current.clear();
    setActiveCodes(new Set());
    setTestedCodes(new Set());
    setPeakNkro(0);
    setLastKeyLabel(null);
    setLastPressMs(null);
  }, []);

  useEffect(() => {
    return () => {
      void cleanup();
    };
  }, [cleanup]);

  return {
    connected,
    productName,
    deviceInfo,
    ledEffect,
    savingLed,
    ledToastSeq,
    customColors,
    loadingCustom,
    savingCustom,
    errorMsg,
    activeCodes,
    testedCodes,
    peakNkro,
    lastKeyLabel,
    lastPressMs,
    connect,
    disconnect,
    refreshInfo,
    applyLedEffect,
    loadCustomColors,
    applyCustomColors,
    applyCustomBrightness,
    toggleManualTest,
    resetTester,
  };
}
