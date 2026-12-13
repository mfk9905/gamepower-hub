import { describe, expect, it } from 'vitest';
import { MockMouseTransport } from './mockTransport';
import {
  CMD,
  buildPacket,
  buildSetDpiColorsPayload,
  buildSetDpiPayload,
  buildSetPowerPayload,
  buildSetRatePayload,
  buildSetSensorPayload,
  byteToRate,
  computeChecksum,
  decodeDpi,
  encodeDpi,
  parseDeviceInfo,
  parseDpi,
  parseDpiColors,
  parsePollingRate,
  parsePower,
  parseReceiverFw,
  parseSensor,
  parseStatusFrame,
  rateToByte,
  verifyChecksum,
} from './xctech';

describe('XCTECH 32-byte protocol codec', () => {
  it('matches captured 0x10 device info packet checksum (0xD6)', () => {
    // Live capture from docs/PROTOCOL.md:
    // 10 00 01 0b 4d 31 37 39 00 00 95 01 00 51 01 00 ... 00 d6
    const captured = new Uint8Array(32);
    captured.set([0x10, 0x00, 0x01, 0x0b, 0x4d, 0x31, 0x37, 0x39, 0x00, 0x00, 0x95, 0x01, 0x00, 0x51, 0x01]);
    captured[31] = 0xd6;

    expect(computeChecksum(captured)).toBe(0xd6);
    expect(verifyChecksum(captured)).toBe(true);

    const info = parseDeviceInfo(captured, '41.01');
    expect(info.deviceId).toBe('M179');
    expect(info.sensorId).toBe(0x95);
    expect(info.sensorName).toBe('PAW3395');
    expect(info.battery).toBe(81);
    expect(info.charging).toBe(false);
    expect(info.online).toBe(true);
    expect(info.receiverFirmware).toBe('41.01');
  });

  it('round-trips DPI values across supported sensors', () => {
    const cases: Array<{ sensorId: number; values: number[] }> = [
      { sensorId: 0x11, values: [50, 400, 800, 1600, 3200, 10000, 12000, 18000] },
      { sensorId: 0x05, values: [50, 400, 1600, 6400, 9600, 12000] },
      { sensorId: 0x95, values: [50, 400, 800, 1600, 3200, 26000] },
      { sensorId: 0x96, values: [50, 1600, 26000] },
      { sensorId: 0x25, values: [100, 800, 5000, 7500, 10000] },
      { sensorId: 0x35, values: [100, 800, 3200, 16000] },
    ];

    for (const { sensorId, values } of cases) {
      for (const dpi of values) {
        const raw = encodeDpi(sensorId, dpi);
        const decoded = decodeDpi(sensorId, raw);
        expect(decoded).toBe(dpi);
      }
    }

    // 0x96 vendor off-by-one above 26000 DPI (documented in PROTOCOL.md)
    const raw30k = encodeDpi(0x96, 30000);
    expect(raw30k).toBe(523);
    expect(decodeDpi(0x96, raw30k)).toBe(29000);
  });

  it('builds 25-byte (0x19) DPI payload and parses it back cleanly', () => {
    const stages = [400, 800, 1600, 3200, 6400, 12000];
    const payload = buildSetDpiPayload(2, 5, stages, 0x11);
    expect(payload.length).toBe(25);

    const pkt = buildPacket(CMD.SET_DPI, payload, true);
    expect(pkt.length).toBe(32);
    expect(pkt[0]).toBe(CMD.SET_DPI);
    expect(pkt[2]).toBe(0x01);
    expect(pkt[3]).toBe(0x19);
    expect(verifyChecksum(pkt)).toBe(true);

    const parsed = parseDpi(pkt, 0x11);
    expect(parsed.activeIndex).toBe(2);
    expect(parsed.stageCount).toBe(5);
    expect(parsed.stages).toEqual(stages);

    // Offset-12 aligned wireless 0x13 (bytes 20..31 zero-padded) preserves cached stages 5 & 6
    const truncated = new Uint8Array(32);
    truncated.set(pkt.subarray(0, 20), 0);
    const parsedWireless = parseDpi(truncated, 0x11, [400, 800, 1600, 3200, 8000, 12000]);
    expect(parsedWireless.stages).toEqual([400, 800, 1600, 3200, 8000, 12000]);
  });

  it('encodes and decodes all polling rates', () => {
    const rates = [125, 250, 500, 1000, 2000, 4000, 8000] as const;
    for (const rate of rates) {
      const byte = rateToByte(rate);
      expect(byteToRate(byte)).toBe(rate);
      const pkt = buildPacket(CMD.SET_RATE, buildSetRatePayload(rate), true);
      expect(parsePollingRate(pkt)).toBe(rate);
    }
  });

  it('clamps debounce to 0..20 ms and preserves sleep & wake flags', () => {
    const payload = buildSetPowerPayload({
      sleepSteps10s: 60,
      moveWakeup: true,
      moveCloseLight: false,
      debounceMs: 35,
    });
    const pkt = buildPacket(CMD.SET_POWER, payload, true);
    const parsed = parsePower(pkt);
    expect(parsed).toEqual({
      sleepSteps10s: 60,
      moveWakeup: true,
      moveCloseLight: false,
      debounceMs: 20,
    });
  });

  it('parses receiver firmware and 0xC0 async status frames', () => {
    const fwPkt = buildPacket(CMD.GET_RECEIVER_FW, new Uint8Array([0x41, 0x01]), true);
    expect(parseReceiverFw(fwPkt)).toBe('41.01');

    const statusRaw = new Uint8Array(32);
    statusRaw[0] = CMD.STATUS_FRAME;
    statusRaw[1] = 0x01;
    statusRaw[2] = 77;
    expect(parseStatusFrame(statusRaw)).toEqual({ online: true, battery: 77 });
  });

  it('supports full read-write-readback flow via MockMouseTransport', async () => {
    const mock = new MockMouseTransport();
    const mode = await mock.connect();
    expect(mode).toBe('demo');

    const infoReply = await mock.sendCommand(CMD.GET_INFO);
    const info = parseDeviceInfo(infoReply);
    expect(info.sensorId).toBe(0x11);
    expect(info.online).toBe(true);

    // Update polling rate and verify read-back
    await mock.sendCommand(CMD.SET_RATE, buildSetRatePayload(500), true);
    const rateReply = await mock.sendCommand(CMD.GET_RATE);
    expect(parsePollingRate(rateReply)).toBe(500);

    // Update DPI stages and verify read-back
    const newStages = [400, 1200, 2400, 4800, 8000, 12000];
    await mock.sendCommand(
      CMD.SET_DPI,
      buildSetDpiPayload(1, 4, newStages, info.sensorId),
      true
    );
    const dpiReply = await mock.sendCommand(CMD.GET_DPI);
    const parsedDpi = parseDpi(dpiReply, info.sensorId);
    expect(parsedDpi.activeIndex).toBe(1);
    expect(parsedDpi.stageCount).toBe(4);
    expect(parsedDpi.stages).toEqual(newStages);

    // Update DPI colors and verify read-back
    const customColors = Array.from({ length: 6 }, (_, i) => ({
      r: 10 + i * 20,
      g: 200 - i * 10,
      b: 90,
    }));
    await mock.sendCommand(CMD.SET_DPI_COLORS, buildSetDpiColorsPayload(customColors), true);
    const colorReply = await mock.sendCommand(CMD.GET_DPI_COLORS);
    expect(parseDpiColors(colorReply)).toEqual(customColors);

    // Update power & debounce and verify read-back
    await mock.sendCommand(
      CMD.SET_POWER,
      buildSetPowerPayload({
        sleepSteps10s: 12,
        moveWakeup: false,
        moveCloseLight: true,
        debounceMs: 4,
      }),
      true
    );
    const powerReply = await mock.sendCommand(CMD.GET_POWER);
    expect(parsePower(powerReply)).toEqual({
      sleepSteps10s: 12,
      moveWakeup: false,
      moveCloseLight: true,
      debounceMs: 4,
    });

    // Update sensor LOD/AngleSnap/RippleControl and verify byte mapping + extraByte3 preservation
    const liveCapture = new Uint8Array(32);
    liveCapture.set([0x16, 0x00, 0x01, 0x05, 0x02, 0x00, 0x01, 0x01, 0x00]);
    expect(parseSensor(liveCapture)).toEqual({
      lodMm: 2,
      angleSnap: false,
      rippleControl: true,
      extraByte3: 1,
      extraByte4: 0,
    });

    const sensorPayload = buildSetSensorPayload({
      lodMm: 2,
      angleSnap: true,
      rippleControl: false,
      extraByte3: 1,
      extraByte4: 0,
    });
    expect(Array.from(sensorPayload)).toEqual([2, 1, 0, 1, 0]);

    await mock.sendCommand(CMD.SET_SENSOR, sensorPayload, true);
    const sensorReply = await mock.sendCommand(CMD.GET_SENSOR);
    expect(parseSensor(sensorReply)).toEqual({
      lodMm: 2,
      angleSnap: true,
      rippleControl: false,
      extraByte3: 1,
      extraByte4: 0,
    });

    await mock.disconnect();
  });
});
