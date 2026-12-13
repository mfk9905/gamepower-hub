import { useCallback, useEffect, useRef, useState } from 'react';
import { LYRA_ROWS } from '../keyboard/lyraLayout';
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

  const attachDevice = useCallback(
    async (existing?: HIDDevice) => {
      await cleanup();
      setErrorMsg(null);
      const t = new LyraTransport();
      unsubDisconnectRef.current = t.onDisconnect(() => {
        setConnected(false);
      });
      transportRef.current = t;
      try {
        const dev = existing ? await t.connectExisting(existing) : await t.connect();
        setConnected(true);
        if (dev.productName) {
          setProductName(dev.productName);
        }
      } catch (err) {
        await cleanup();
        setConnected(false);
        if (err instanceof Error && err.message !== 'NO_DEVICE_SELECTED') {
          setErrorMsg(err.message);
        }
      }
    },
    [cleanup]
  );

  const connect = useCallback(async () => {
    await attachDevice();
  }, [attachDevice]);

  const disconnect = useCallback(async () => {
    await cleanup();
    setConnected(false);
    setErrorMsg(null);
  }, [cleanup]);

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
    errorMsg,
    activeCodes,
    testedCodes,
    peakNkro,
    lastKeyLabel,
    lastPressMs,
    connect,
    disconnect,
    toggleManualTest,
    resetTester,
  };
}
