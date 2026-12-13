export interface LyraKeyDef {
  code: string;
  label: string;
  span: number;
  ledIndex: number;
}

export const LYRA_TOTAL_KEYS = 62;

export const LYRA_ROWS: LyraKeyDef[][] = [
  // Row 1: 14 keys (sum = 60)
  [
    { code: 'Escape', label: 'ESC', span: 4, ledIndex: 4 },
    { code: 'Digit1', label: '1', span: 4, ledIndex: 9 },
    { code: 'Digit2', label: '2', span: 4, ledIndex: 14 },
    { code: 'Digit3', label: '3', span: 4, ledIndex: 19 },
    { code: 'Digit4', label: '4', span: 4, ledIndex: 24 },
    { code: 'Digit5', label: '5', span: 4, ledIndex: 29 },
    { code: 'Digit6', label: '6', span: 4, ledIndex: 34 },
    { code: 'Digit7', label: '7', span: 4, ledIndex: 39 },
    { code: 'Digit8', label: '8', span: 4, ledIndex: 44 },
    { code: 'Digit9', label: '9', span: 4, ledIndex: 49 },
    { code: 'Digit0', label: '0', span: 4, ledIndex: 54 },
    { code: 'Minus', label: '-', span: 4, ledIndex: 59 },
    { code: 'Equal', label: '=', span: 4, ledIndex: 64 },
    { code: 'Backspace', label: 'BKSP', span: 8, ledIndex: 69 },
  ],
  // Row 2: 14 keys (sum = 60)
  [
    { code: 'Tab', label: 'TAB', span: 6, ledIndex: 3 },
    { code: 'KeyQ', label: 'Q', span: 4, ledIndex: 8 },
    { code: 'KeyW', label: 'W', span: 4, ledIndex: 13 },
    { code: 'KeyE', label: 'E', span: 4, ledIndex: 18 },
    { code: 'KeyR', label: 'R', span: 4, ledIndex: 23 },
    { code: 'KeyT', label: 'T', span: 4, ledIndex: 28 },
    { code: 'KeyY', label: 'Y', span: 4, ledIndex: 33 },
    { code: 'KeyU', label: 'U', span: 4, ledIndex: 38 },
    { code: 'KeyI', label: 'I', span: 4, ledIndex: 43 },
    { code: 'KeyO', label: 'O', span: 4, ledIndex: 48 },
    { code: 'KeyP', label: 'P', span: 4, ledIndex: 53 },
    { code: 'BracketLeft', label: 'Ğ', span: 4, ledIndex: 58 },
    { code: 'BracketRight', label: 'Ü', span: 4, ledIndex: 63 },
    { code: 'Backslash', label: ',', span: 6, ledIndex: 62 },
  ],
  // Row 3: 13 keys (sum = 60)
  [
    { code: 'CapsLock', label: 'CAPS', span: 7, ledIndex: 2 },
    { code: 'KeyA', label: 'A', span: 4, ledIndex: 7 },
    { code: 'KeyS', label: 'S', span: 4, ledIndex: 12 },
    { code: 'KeyD', label: 'D', span: 4, ledIndex: 17 },
    { code: 'KeyF', label: 'F', span: 4, ledIndex: 22 },
    { code: 'KeyG', label: 'G', span: 4, ledIndex: 27 },
    { code: 'KeyH', label: 'H', span: 4, ledIndex: 32 },
    { code: 'KeyJ', label: 'J', span: 4, ledIndex: 37 },
    { code: 'KeyK', label: 'K', span: 4, ledIndex: 42 },
    { code: 'KeyL', label: 'L', span: 4, ledIndex: 47 },
    { code: 'Semicolon', label: 'Ş', span: 4, ledIndex: 52 },
    { code: 'Quote', label: 'İ', span: 4, ledIndex: 57 },
    { code: 'Enter', label: 'ENTER', span: 9, ledIndex: 67 },
  ],
  // Row 4: 13 keys (sum = 60)
  [
    { code: 'ShiftLeft', label: 'SHIFT', span: 5, ledIndex: 1 },
    { code: 'IntlBackslash', label: '< >', span: 4, ledIndex: 6 },
    { code: 'KeyZ', label: 'Z', span: 4, ledIndex: 11 },
    { code: 'KeyX', label: 'X', span: 4, ledIndex: 16 },
    { code: 'KeyC', label: 'C', span: 4, ledIndex: 21 },
    { code: 'KeyV', label: 'V', span: 4, ledIndex: 26 },
    { code: 'KeyB', label: 'B', span: 4, ledIndex: 31 },
    { code: 'KeyN', label: 'N', span: 4, ledIndex: 36 },
    { code: 'KeyM', label: 'M', span: 4, ledIndex: 41 },
    { code: 'Comma', label: 'Ö', span: 4, ledIndex: 46 },
    { code: 'Period', label: 'Ç', span: 4, ledIndex: 51 },
    { code: 'Slash', label: '.', span: 4, ledIndex: 56 },
    { code: 'ShiftRight', label: 'SHIFT', span: 11, ledIndex: 66 },
  ],
  // Row 5: 8 keys (sum = 60) -> Total = 14 + 14 + 13 + 13 + 8 = 62 keys
  [
    { code: 'ControlLeft', label: 'CTRL', span: 5, ledIndex: 0 },
    { code: 'MetaLeft', label: 'WIN', span: 5, ledIndex: 5 },
    { code: 'AltLeft', label: 'ALT', span: 5, ledIndex: 10 },
    { code: 'Space', label: 'SPACE', span: 25, ledIndex: 30 },
    { code: 'AltRight', label: 'ALT GR', span: 5, ledIndex: 45 },
    { code: 'Fn', label: 'FN', span: 5, ledIndex: 65 },
    { code: 'ContextMenu', label: 'MENU', span: 5, ledIndex: 50 },
    { code: 'ControlRight', label: 'CTRL', span: 5, ledIndex: 60 },
  ],
];

const CODE_TO_LED: Record<string, number> = Object.fromEntries(
  LYRA_ROWS.flat().map((k) => [k.code, k.ledIndex])
);

function mapCodes(entries: Array<[string, string]>, fallback = '#000000'): Record<number, string> {
  const out: Record<number, string> = {};
  for (const k of LYRA_ROWS.flat()) {
    out[k.ledIndex] = fallback;
  }
  for (const [code, hex] of entries) {
    const idx = CODE_TO_LED[code];
    if (idx !== undefined) out[idx] = hex;
  }
  return out;
}

export const LYRA_CUSTOM_PRESETS: Record<
  'fps' | 'moba' | 'coding' | 'allWhite' | 'clear',
  Record<number, string>
> = {
  fps: mapCodes(
    [
      ['KeyW', '#ef4444'],
      ['KeyA', '#ef4444'],
      ['KeyS', '#ef4444'],
      ['KeyD', '#ef4444'],
      ['KeyR', '#f59e0b'],
      ['KeyE', '#f59e0b'],
      ['KeyF', '#f59e0b'],
      ['KeyG', '#f59e0b'],
      ['ShiftLeft', '#38bdf8'],
      ['ControlLeft', '#38bdf8'],
      ['Space', '#38bdf8'],
      ['Digit1', '#22c55e'],
      ['Digit2', '#22c55e'],
      ['Digit3', '#22c55e'],
      ['Digit4', '#22c55e'],
      ['Escape', '#f4f5f7'],
      ['Tab', '#38bdf8'],
    ],
    '#141820'
  ),
  moba: mapCodes(
    [
      ['KeyQ', '#a855f7'],
      ['KeyW', '#a855f7'],
      ['KeyE', '#a855f7'],
      ['KeyR', '#ef4444'],
      ['KeyD', '#f59e0b'],
      ['KeyF', '#f59e0b'],
      ['KeyB', '#06b6d4'],
      ['Digit1', '#22c55e'],
      ['Digit2', '#22c55e'],
      ['Digit3', '#22c55e'],
      ['Digit4', '#22c55e'],
      ['Digit5', '#22c55e'],
      ['Digit6', '#22c55e'],
      ['Space', '#f4f5f7'],
    ],
    '#0f172a'
  ),
  coding: mapCodes(
    [
      ['Escape', '#f59e0b'],
      ['Tab', '#38bdf8'],
      ['Enter', '#22c55e'],
      ['Backspace', '#ef4444'],
      ['ControlLeft', '#38bdf8'],
      ['ControlRight', '#38bdf8'],
      ['ShiftLeft', '#38bdf8'],
      ['ShiftRight', '#38bdf8'],
      ['AltLeft', '#38bdf8'],
      ['AltRight', '#38bdf8'],
      ['BracketLeft', '#a855f7'],
      ['BracketRight', '#a855f7'],
      ['Semicolon', '#a855f7'],
      ['Quote', '#a855f7'],
      ['Comma', '#a855f7'],
      ['Period', '#a855f7'],
      ['Slash', '#a855f7'],
      ['Space', '#34d399'],
    ],
    '#1e293b'
  ),
  allWhite: mapCodes([], '#ffffff'),
  clear: mapCodes([], '#000000'),
};

export interface FnShortcutItem {
  combo: string;
  tr: string;
  en: string;
}

export const LYRA_FN_SHORTCUTS: FnShortcutItem[] = [
  { combo: 'FN + \\', tr: 'RGB Aydınlatma Modunu Değiştir', en: 'Cycle RGB Lighting Mode' },
  { combo: 'FN + Tab', tr: 'RGB Renk Paletini Değiştir', en: 'Switch RGB Color Preset' },
  { combo: 'FN + ↑ / ↓', tr: 'Aydınlatma Parlaklığını Artır / Azalt', en: 'Increase / Decrease Brightness' },
  { combo: 'FN + ← / →', tr: 'Efekt Hızını Yavaşlat / Hızlandır', en: 'Adjust Lighting Effect Speed' },
  { combo: 'FN + Win', tr: 'Windows Tuşunu Kilitle / Aç', en: 'Lock / Unlock Windows Key' },
  { combo: 'FN + 1..0', tr: 'F1 – F10 Fonksiyon Tuşları', en: 'F1 – F10 Function Keys' },
  { combo: 'FN + - / =', tr: 'F11 / F12 Fonksiyon Tuşları', en: 'F11 / F12 Function Keys' },
  { combo: 'FN + Space (3 sn)', tr: 'Klavyeyi Fabrika Ayarlarına Sıfırla', en: 'Reset Keyboard to Factory Defaults' },
];
