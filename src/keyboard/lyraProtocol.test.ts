import { describe, expect, it } from 'vitest';
import {
  LYRA_CMD_DEVICE_INFO,
  LYRA_LED_COLORS,
  LYRA_LED_MODES,
  LYRA_PAYLOAD_LEN,
  buildLyraGetInfoPayload,
  buildLyraSetLedPayload,
  parseLyraDeviceInfo,
} from './lyraProtocol';

describe('GamePower Lyra 60M (0x0F) RGB protocol', () => {
  it('exposes 16 built-in modes (0..15) and 8 color presets (0..7)', () => {
    expect(LYRA_LED_MODES.length).toBe(16);
    expect(LYRA_LED_COLORS.length).toBe(8);
  });

  it('builds 31-byte GET_DEVICE_INFO payload starting with 0x20', () => {
    const pkt = buildLyraGetInfoPayload();
    expect(pkt.length).toBe(LYRA_PAYLOAD_LEN);
    expect(pkt[0]).toBe(LYRA_CMD_DEVICE_INFO);
    expect(pkt.slice(1).every((b) => b === 0)).toBe(true);
  });

  it('encodes LED flags/inverted speed and round-trips via parseLyraDeviceInfo', () => {
    const pkt = buildLyraSetLedPayload({
      mode: 9,
      direction: 1,
      brightness: 3,
      speed: 4, // fastest UI speed -> hwSpeed = 0
      color: 7, // Rainbow
    });

    expect(pkt.length).toBe(31);
    expect(pkt[0]).toBe(0x20);
    // byte 7: (9 & 0x1F) | (1 << 5) | 0xC0 = 0x09 | 0x20 | 0xC0 = 0xE9
    expect(pkt[7]).toBe(0xe9);
    // byte 9: (3 & 0x07) | (0 << 4) | 0x88 = 0x8B
    expect(pkt[9]).toBe(0x8b);
    // byte 10: (7 & 0x07) | 0x08 = 0x0F
    expect(pkt[10]).toBe(0x0f);

    // Inject modelId 0x00920018 (LE) and firmware 0x0102 (BE)
    pkt[13] = 0x18;
    pkt[14] = 0x00;
    pkt[15] = 0x92;
    pkt[16] = 0x00;
    pkt[17] = 0x01;
    pkt[18] = 0x02;

    const info = parseLyraDeviceInfo(pkt);
    expect(info).toEqual({
      modelId: '0x00920018',
      firmware: '1.02',
      led: {
        mode: 9,
        direction: 1,
        brightness: 3,
        speed: 4,
        color: 7,
      },
    });
  });

  it('clamps out-of-range LED parameters safely', () => {
    const pkt = buildLyraSetLedPayload({
      mode: 99,
      direction: 0,
      brightness: 9,
      speed: -2, // clamped to 0 -> hwSpeed = 4
      color: 15,
    });
    const info = parseLyraDeviceInfo(pkt);
    expect(info?.led).toEqual({
      mode: 15,
      direction: 0,
      brightness: 4,
      speed: 0,
      color: 7,
    });
  });
});
