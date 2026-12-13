import type { ConnectionMode } from './types';

const LAST_WIRELESS_STORAGE_KEY = 'gamepower-hub:last-wireless-battery';

export interface WirelessBatterySnapshot {
  battery: number;
  timestamp: number;
}

export type BatteryVisualState = 'charging' | 'full' | 'wireless' | 'sleeping';

export interface BatteryViewModel {
  state: BatteryVisualState;
  displayPercent: number | null;
  progressWidth: number;
  isVoltageElevated: boolean;
  elapsedSeconds: number;
  lastWirelessBattery: number | null;
}

export function loadLastWirelessBattery(): WirelessBatterySnapshot | null {
  try {
    const raw = localStorage.getItem(LAST_WIRELESS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WirelessBatterySnapshot>;
    if (
      typeof parsed.battery === 'number' &&
      Number.isFinite(parsed.battery) &&
      parsed.battery >= 0 &&
      parsed.battery <= 100 &&
      typeof parsed.timestamp === 'number'
    ) {
      return { battery: parsed.battery, timestamp: parsed.timestamp };
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

export function saveLastWirelessBattery(battery: number, timestamp = Date.now()): void {
  if (!Number.isFinite(battery) || battery < 0 || battery > 100) return;
  try {
    localStorage.setItem(
      LAST_WIRELESS_STORAGE_KEY,
      JSON.stringify({ battery: Math.round(battery), timestamp })
    );
  } catch {
    // Ignore storage errors
  }
}

export function formatElapsedMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computeBatteryViewModel(params: {
  mode: ConnectionMode;
  battery: number;
  charging: boolean;
  online: boolean;
  lastWireless: WirelessBatterySnapshot | null;
  chargingStartedAt: number | null;
  now?: number;
}): BatteryViewModel {
  const { mode, battery, charging, online, lastWireless, chargingStartedAt } = params;
  const now = params.now ?? Date.now();
  const safeBattery = Math.min(100, Math.max(0, Math.round(battery)));
  const elapsedSeconds =
    chargingStartedAt !== null ? Math.max(0, Math.floor((now - chargingStartedAt) / 1000)) : 0;

  if (mode === 'wired') {
    if (charging) {
      const hasLowerBaseline = lastWireless !== null && lastWireless.battery < 95;
      const isVoltageElevated = safeBattery >= 99 && hasLowerBaseline;

      if (isVoltageElevated && lastWireless) {
        const estimated = Math.min(
          92,
          Math.max(18, lastWireless.battery + Math.floor(elapsedSeconds / 90))
        );
        return {
          state: 'charging',
          displayPercent: null,
          progressWidth: estimated,
          isVoltageElevated: true,
          elapsedSeconds,
          lastWirelessBattery: lastWireless.battery,
        };
      }

      return {
        state: 'charging',
        displayPercent: safeBattery,
        progressWidth: Math.max(12, Math.min(96, safeBattery)),
        isVoltageElevated: false,
        elapsedSeconds,
        lastWirelessBattery: lastWireless ? lastWireless.battery : null,
      };
    }

    return {
      state: 'full',
      displayPercent: 100,
      progressWidth: 100,
      isVoltageElevated: false,
      elapsedSeconds,
      lastWirelessBattery: lastWireless ? lastWireless.battery : null,
    };
  }

  return {
    state: online ? 'wireless' : 'sleeping',
    displayPercent: safeBattery,
    progressWidth: safeBattery,
    isVoltageElevated: false,
    elapsedSeconds: 0,
    lastWirelessBattery: safeBattery,
  };
}
