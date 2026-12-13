import { describe, expect, it } from 'vitest';
import { LYRA_ROWS, LYRA_TOTAL_KEYS } from '../keyboard/lyraLayout';
import { computeBatteryViewModel, formatElapsedMMSS } from './charging';

describe('Smart charging view model', () => {
  it('flags USB voltage-elevated 100% when last wireless battery was lower', () => {
    const start = 1_000_000;
    const vm = computeBatteryViewModel({
      mode: 'wired',
      battery: 100,
      charging: true,
      online: true,
      lastWireless: { battery: 42, timestamp: start - 10_000 },
      chargingStartedAt: start,
      now: start + 402_000, // 06:42
    });

    expect(vm.state).toBe('charging');
    expect(vm.isVoltageElevated).toBe(true);
    expect(vm.isIndeterminate).toBe(false);
    expect(vm.displayPercent).toBeNull();
    expect(vm.lastWirelessBattery).toBe(42);
    expect(vm.elapsedSeconds).toBe(402);
    expect(formatElapsedMMSS(vm.elapsedSeconds)).toBe('06:42');
    expect(vm.progressWidth).toBe(46); // 42 + floor(402/90)
  });

  it('uses indeterminate charging bar when battery=100 has no lower wireless baseline', () => {
    const start = 1_000_000;
    const noBaseline = computeBatteryViewModel({
      mode: 'wired',
      battery: 100,
      charging: true,
      online: true,
      lastWireless: null,
      chargingStartedAt: start,
      now: start + 125_000,
    });
    expect(noBaseline.state).toBe('charging');
    expect(noBaseline.isVoltageElevated).toBe(true);
    expect(noBaseline.isIndeterminate).toBe(true);
    expect(noBaseline.displayPercent).toBeNull();

    const highBaseline = computeBatteryViewModel({
      mode: 'wired',
      battery: 100,
      charging: true,
      online: true,
      lastWireless: { battery: 98, timestamp: start - 5_000 },
      chargingStartedAt: start,
      now: start + 125_000,
    });
    expect(highBaseline.isIndeterminate).toBe(true);
    expect(highBaseline.displayPercent).toBeNull();
  });

  it('keeps bar width and percentage exact for sub-99% wired charging reads', () => {
    const start = 1_000_000;
    const vm = computeBatteryViewModel({
      mode: 'wired',
      battery: 72,
      charging: true,
      online: true,
      lastWireless: { battery: 60, timestamp: start - 5_000 },
      chargingStartedAt: start,
      now: start + 60_000,
    });
    expect(vm.state).toBe('charging');
    expect(vm.isVoltageElevated).toBe(false);
    expect(vm.isIndeterminate).toBe(false);
    expect(vm.displayPercent).toBe(72);
    expect(vm.progressWidth).toBe(72);
  });

  it('transitions to full state when wired charging finishes (charging=false)', () => {
    const vm = computeBatteryViewModel({
      mode: 'wired',
      battery: 100,
      charging: false,
      online: true,
      lastWireless: { battery: 42, timestamp: 1000 },
      chargingStartedAt: 2000,
      now: 500_000,
    });

    expect(vm.state).toBe('full');
    expect(vm.displayPercent).toBe(100);
    expect(vm.progressWidth).toBe(100);
    expect(vm.isIndeterminate).toBe(false);
    expect(vm.isLowBattery).toBe(false);
  });

  it('handles wireless active, low battery (<=20%), and sleeping states cleanly', () => {
    const active = computeBatteryViewModel({
      mode: 'wireless',
      battery: 76,
      charging: false,
      online: true,
      lastWireless: null,
      chargingStartedAt: null,
    });
    expect(active.state).toBe('wireless');
    expect(active.displayPercent).toBe(76);
    expect(active.progressWidth).toBe(76);
    expect(active.isLowBattery).toBe(false);

    const low = computeBatteryViewModel({
      mode: 'wireless',
      battery: 18,
      charging: false,
      online: true,
      lastWireless: null,
      chargingStartedAt: null,
    });
    expect(low.state).toBe('wireless');
    expect(low.displayPercent).toBe(18);
    expect(low.progressWidth).toBe(18);
    expect(low.isLowBattery).toBe(true);

    const sleeping = computeBatteryViewModel({
      mode: 'wireless',
      battery: 63,
      charging: false,
      online: false,
      lastWireless: null,
      chargingStartedAt: null,
    });
    expect(sleeping.state).toBe('sleeping');
    expect(sleeping.displayPercent).toBe(63);
  });
});

describe('Lyra 60M 62-key layout integrity', () => {
  it('contains exactly 62 unique keys and every row spans 60 columns', () => {
    const flat = LYRA_ROWS.flat();
    expect(flat.length).toBe(LYRA_TOTAL_KEYS);
    expect(LYRA_TOTAL_KEYS).toBe(62);

    const codes = new Set(flat.map((k) => k.code));
    expect(codes.size).toBe(62);

    for (const row of LYRA_ROWS) {
      const sum = row.reduce((acc, k) => acc + k.span, 0);
      expect(sum).toBe(60);
    }
  });
});
