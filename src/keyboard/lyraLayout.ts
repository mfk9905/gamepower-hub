export interface LyraKeyDef {
  code: string;
  label: string;
  span: number;
}

export const LYRA_TOTAL_KEYS = 62;

export const LYRA_ROWS: LyraKeyDef[][] = [
  // Row 1: 14 keys (sum = 60)
  [
    { code: 'Escape', label: 'ESC', span: 4 },
    { code: 'Digit1', label: '1', span: 4 },
    { code: 'Digit2', label: '2', span: 4 },
    { code: 'Digit3', label: '3', span: 4 },
    { code: 'Digit4', label: '4', span: 4 },
    { code: 'Digit5', label: '5', span: 4 },
    { code: 'Digit6', label: '6', span: 4 },
    { code: 'Digit7', label: '7', span: 4 },
    { code: 'Digit8', label: '8', span: 4 },
    { code: 'Digit9', label: '9', span: 4 },
    { code: 'Digit0', label: '0', span: 4 },
    { code: 'Minus', label: '-', span: 4 },
    { code: 'Equal', label: '=', span: 4 },
    { code: 'Backspace', label: 'BKSP', span: 8 },
  ],
  // Row 2: 14 keys (sum = 60)
  [
    { code: 'Tab', label: 'TAB', span: 6 },
    { code: 'KeyQ', label: 'Q', span: 4 },
    { code: 'KeyW', label: 'W', span: 4 },
    { code: 'KeyE', label: 'E', span: 4 },
    { code: 'KeyR', label: 'R', span: 4 },
    { code: 'KeyT', label: 'T', span: 4 },
    { code: 'KeyY', label: 'Y', span: 4 },
    { code: 'KeyU', label: 'U', span: 4 },
    { code: 'KeyI', label: 'I', span: 4 },
    { code: 'KeyO', label: 'O', span: 4 },
    { code: 'KeyP', label: 'P', span: 4 },
    { code: 'BracketLeft', label: 'Ğ', span: 4 },
    { code: 'BracketRight', label: 'Ü', span: 4 },
    { code: 'Backslash', label: ',', span: 6 },
  ],
  // Row 3: 13 keys (sum = 60)
  [
    { code: 'CapsLock', label: 'CAPS', span: 7 },
    { code: 'KeyA', label: 'A', span: 4 },
    { code: 'KeyS', label: 'S', span: 4 },
    { code: 'KeyD', label: 'D', span: 4 },
    { code: 'KeyF', label: 'F', span: 4 },
    { code: 'KeyG', label: 'G', span: 4 },
    { code: 'KeyH', label: 'H', span: 4 },
    { code: 'KeyJ', label: 'J', span: 4 },
    { code: 'KeyK', label: 'K', span: 4 },
    { code: 'KeyL', label: 'L', span: 4 },
    { code: 'Semicolon', label: 'Ş', span: 4 },
    { code: 'Quote', label: 'İ', span: 4 },
    { code: 'Enter', label: 'ENTER', span: 9 },
  ],
  // Row 4: 13 keys (sum = 60)
  [
    { code: 'ShiftLeft', label: 'SHIFT', span: 5 },
    { code: 'IntlBackslash', label: '< >', span: 4 },
    { code: 'KeyZ', label: 'Z', span: 4 },
    { code: 'KeyX', label: 'X', span: 4 },
    { code: 'KeyC', label: 'C', span: 4 },
    { code: 'KeyV', label: 'V', span: 4 },
    { code: 'KeyB', label: 'B', span: 4 },
    { code: 'KeyN', label: 'N', span: 4 },
    { code: 'KeyM', label: 'M', span: 4 },
    { code: 'Comma', label: 'Ö', span: 4 },
    { code: 'Period', label: 'Ç', span: 4 },
    { code: 'Slash', label: '.', span: 4 },
    { code: 'ShiftRight', label: 'SHIFT', span: 11 },
  ],
  // Row 5: 8 keys (sum = 60) -> Total = 14 + 14 + 13 + 13 + 8 = 62 keys
  [
    { code: 'ControlLeft', label: 'CTRL', span: 5 },
    { code: 'MetaLeft', label: 'WIN', span: 5 },
    { code: 'AltLeft', label: 'ALT', span: 5 },
    { code: 'Space', label: 'SPACE', span: 25 },
    { code: 'AltRight', label: 'ALT GR', span: 5 },
    { code: 'Fn', label: 'FN', span: 5 },
    { code: 'ContextMenu', label: 'MENU', span: 5 },
    { code: 'ControlRight', label: 'CTRL', span: 5 },
  ],
];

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
