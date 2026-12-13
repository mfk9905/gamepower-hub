import { useCallback, useEffect, useState } from 'react';

export interface LauncherInfo {
  app: string;
  local: boolean;
  os: 'linux' | 'windows' | 'macos';
  udevInstalled: boolean;
  version: string;
}

export interface LauncherBridgeState {
  info: LauncherInfo | null;
  installingUdev: boolean;
  udevError: string | null;
  udevSuccess: boolean;
  installUdev: () => Promise<void>;
}

const PING_INTERVAL_MS = 3000;

export function useLauncherBridge(): LauncherBridgeState {
  const [info, setInfo] = useState<LauncherInfo | null>(null);
  const [installingUdev, setInstallingUdev] = useState(false);
  const [udevError, setUdevError] = useState<string | null>(null);
  const [udevSuccess, setUdevSuccess] = useState(false);

  const fetchInfo = useCallback(async (): Promise<LauncherInfo | null> => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1200);
      const res = await fetch('./api/launcher/info', {
        cache: 'no-store',
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) return null;
      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) return null;
      const data = (await res.json()) as Partial<LauncherInfo>;
      if (data.local === true && data.app === 'gamepower-hub') {
        const normalized: LauncherInfo = {
          app: data.app,
          local: true,
          os: data.os ?? 'linux',
          udevInstalled: Boolean(data.udevInstalled),
          version: data.version ?? '2.0.0',
        };
        setInfo(normalized);
        return normalized;
      }
    } catch {
      // Not running inside the local launcher (e.g. GitHub Pages or Vite dev)
    }
    return null;
  }, []);

  useEffect(() => {
    let cancelled = false;
    let pingTimer: ReturnType<typeof setInterval> | null = null;
    let listenersAttached = false;

    const sendBye = () => {
      if (typeof navigator.sendBeacon === 'function') {
        navigator.sendBeacon('./api/launcher/bye');
      }
    };

    void (async () => {
      const detected = await fetchInfo();
      if (cancelled || !detected?.local) return;

      const sendPing = () => {
        fetch('./api/launcher/ping', { method: 'POST', keepalive: true }).catch(() => undefined);
      };

      sendPing();
      pingTimer = setInterval(sendPing, PING_INTERVAL_MS);

      window.addEventListener('pagehide', sendBye);
      window.addEventListener('beforeunload', sendBye);
      listenersAttached = true;
    })();

    return () => {
      cancelled = true;
      if (pingTimer) clearInterval(pingTimer);
      if (listenersAttached) {
        window.removeEventListener('pagehide', sendBye);
        window.removeEventListener('beforeunload', sendBye);
      }
    };
  }, [fetchInfo]);

  const installUdev = useCallback(async () => {
    setInstallingUdev(true);
    setUdevError(null);
    setUdevSuccess(false);
    try {
      const res = await fetch('./api/launcher/install-udev', { method: 'POST' });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setUdevError(data.error ?? 'Permission setup cancelled or failed.');
        return;
      }
      setUdevSuccess(true);
      await fetchInfo();
    } catch (err) {
      setUdevError(err instanceof Error ? err.message : 'Unexpected error');
    } finally {
      setInstallingUdev(false);
    }
  }, [fetchInfo]);

  return {
    info,
    installingUdev,
    udevError,
    udevSuccess,
    installUdev,
  };
}
