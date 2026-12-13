import { describe, expect, it } from 'vitest';
import { LYRA_ROWS, LYRA_TOTAL_KEYS } from './lyraLayout';
import {
  LYRA_CMD_DEVICE_INFO,
  LYRA_CMD_READ_FLASH,
  LYRA_CMD_WRITE_FIFO,
  LYRA_CMD_WRITE_FLASH,
  LYRA_CUSTOM_LE_LEN,
  LYRA_LED_COLORS,
  LYRA_LED_MODES,
  LYRA_PAYLOAD_LEN,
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

describe('GamePower Lyra 60M (0x0F) RGB protocol', () => {
  it('exposes 16 built-in modes (0..15) and 8 color presets (0..7)', () => {
    expect(LYRA_LED_MODES.length).toBe(16);
    expect(LYRA_LED_COLORS.length).toBe(8);
  });

  it('assigns unique valid LED indices to all 62 keys', () => {
    const flat = LYRA_ROWS.flat();
    expect(flat.length).toBe(LYRA_TOTAL_KEYS);
    const ledIndices = new Set(flat.map((k) => k.ledIndex));
    expect(ledIndices.size).toBe(62);
    for (const idx of ledIndices) {
      expect(idx).toBeGreaterThanOrEqual(0);
      expect(idx).toBeLessThan(120);
    }
  });

  it('builds 31-byte GET_DEVICE_INFO payload starting with 0x20', () => {
    const pkt = buildLyraGetInfoPayload();
    expect(pkt.length).toBe(LYRA_PAYLOAD_LEN);
    expect(pkt[0]).toBe(LYRA_CMD_DEVICE_INFO);
    expect(pkt.slice(1).every((b) => b === 0)).toBe(true);
  });

  it('encodes LED flags/inverted speed including mode 16 (Custom) and round-trips', () => {
    const pkt = buildLyraSetLedPayload({
      mode: 16,
      direction: 1,
      brightness: 3,
      speed: 4, // fastest UI speed -> hwSpeed = 0
      color: 7, // Rainbow
    });

    expect(pkt.length).toBe(31);
    expect(pkt[0]).toBe(0x20);
    expect(pkt[7]).toBe(0xf0); // (16 & 0x1F) | (1 << 5) | 0xC0
    expect(pkt[9]).toBe(0x8b);
    expect(pkt[10]).toBe(0x0f);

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
        mode: 16,
        direction: 1,
        brightness: 3,
        speed: 4,
        color: 7,
      },
    });
  });

  it('encodes and decodes 256-byte CustomLE RGB555 block with 0x5A/0xA5 checksum', () => {
    const buf = encodeLyraCustomLe({
      4: '#ff0000',
      13: '#ffffff',
      30: '#00ff00',
      69: '#0000ff',
    });
    expect(buf.length).toBe(LYRA_CUSTOM_LE_LEN);
    expect(buf[0xff]).toBe(0xa5);

    const decoded = decodeLyraCustomLe(buf);
    expect(decoded).not.toBeNull();
    expect(decoded?.[4]).toBe('#ff0000');
    expect(decoded?.[13]).toBe('#ffffff');
    expect(decoded?.[30]).toBe('#00ff00');
    expect(decoded?.[69]).toBe('#0000ff');
    expect(decoded?.[0]).toBe('#000000');

    // Corrupting checksum should fail validation
    const broken = new Uint8Array(buf);
    broken[0xfe] ^= 0x01;
    expect(decodeLyraCustomLe(broken)).toBeNull();
  });

  it('computes 16-bit flash checksum (0xFA21 seed) and builds flash/FIFO payloads', () => {
    const zeroPage = new Uint8Array(128);
    expect(calcLyraChecksum16(zeroPage)).toBe(0xfa21);

    const readPkt = buildLyraReadFlashPayload(0x0e00, 27);
    expect(readPkt[0]).toBe(LYRA_CMD_READ_FLASH);
    expect(readPkt[1]).toBe(0x00);
    expect(readPkt[2]).toBe(0x0e);
    expect(readPkt[3]).toBe(27);

    const fifoPkt = buildLyraWriteFifoPayload(28, new Uint8Array([1, 2, 3]));
    expect(fifoPkt[0]).toBe(LYRA_CMD_WRITE_FIFO);
    expect(fifoPkt[1]).toBe(28);
    expect(fifoPkt[2]).toBe(3);
    expect(fifoPkt[3]).toBe(1);
    expect(fifoPkt[5]).toBe(3);

    const flashPkt = buildLyraWriteFlashPayload(0x0e80, 128, 0x1234);
    expect(flashPkt[0]).toBe(LYRA_CMD_WRITE_FLASH);
    expect(flashPkt[1]).toBe(0x80);
    expect(flashPkt[2]).toBe(0x0e);
    expect(flashPkt[3]).toBe(0x80);
    expect(flashPkt[4]).toBe(0xa5);
    expect(flashPkt[5]).toBe(0x34);
    expect(flashPkt[6]).toBe(0x12);
  });
});
