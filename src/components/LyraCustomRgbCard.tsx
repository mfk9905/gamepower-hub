import { Download, Eraser, Power } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Translations } from '../i18n/translations';
import { LYRA_CUSTOM_PRESETS, LYRA_ROWS } from '../keyboard/lyraLayout';

interface LyraCustomRgbCardProps {
  connected: boolean;
  customColors: Record<number, string>;
  brightness: number;
  loading: boolean;
  saving: boolean;
  t: Translations;
  onConnect: () => Promise<void>;
  onLoadFromKb: () => Promise<void>;
  onChangeBrightness: (brightness: number) => Promise<void>;
  onApply: (colors: Record<number, string>, brightness: number) => Promise<void>;
}

const ALL_KEYS = LYRA_ROWS.flat();
const RESET_TO_BG = '__RESET_TO_BG__';

const QUICK_PALETTE = [
  '#ff0000',
  '#ff6600',
  '#ffff00',
  '#00ff00',
  '#00ffff',
  '#0000ff',
  '#ff00ff',
  '#ffffff',
];

const BG_PALETTE = [
  '#000000',
  '#ff0000',
  '#ff6600',
  '#ffff00',
  '#00ff00',
  '#00ffff',
  '#0000ff',
  '#ff00ff',
  '#ffffff',
];

function decomposeCustomColors(colors: Record<number, string>): {
  bgColor: string;
  overrides: Record<number, string>;
} {
  const counts = new Map<string, number>();
  for (const keyDef of ALL_KEYS) {
    const hex = (colors[keyDef.ledIndex] ?? '#000000').toLowerCase();
    counts.set(hex, (counts.get(hex) ?? 0) + 1);
  }

  let dominantHex = '#000000';
  let dominantCount = 0;
  for (const [hex, count] of counts.entries()) {
    if (count > dominantCount) {
      dominantHex = hex;
      dominantCount = count;
    }
  }

  const bgColor = dominantCount >= 20 ? dominantHex : '#000000';
  const overrides: Record<number, string> = {};
  for (const keyDef of ALL_KEYS) {
    const hex = (colors[keyDef.ledIndex] ?? '#000000').toLowerCase();
    if (hex !== bgColor) {
      overrides[keyDef.ledIndex] = hex;
    }
  }

  return { bgColor, overrides };
}

export function LyraCustomRgbCard({
  connected,
  customColors,
  brightness,
  loading,
  saving,
  t,
  onConnect,
  onLoadFromKb,
  onChangeBrightness,
  onApply,
}: LyraCustomRgbCardProps) {
  const initial = decomposeCustomColors(customColors);
  const [bgColor, setBgColor] = useState<string>(initial.bgColor);
  const [overrides, setOverrides] = useState<Record<number, string>>(initial.overrides);
  const [brush, setBrush] = useState<string>('#00ffff');
  const [painting, setPainting] = useState(false);

  useEffect(() => {
    const next = decomposeCustomColors(customColors);
    setBgColor(next.bgColor);
    setOverrides(next.overrides);
  }, [customColors]);

  useEffect(() => {
    const stop = () => setPainting(false);
    window.addEventListener('pointerup', stop);
    return () => window.removeEventListener('pointerup', stop);
  }, []);

  const paintKey = (ledIndex: number) => {
    if (brush === RESET_TO_BG) {
      setOverrides((prev) => {
        if (!(ledIndex in prev)) return prev;
        const next = { ...prev };
        delete next[ledIndex];
        return next;
      });
      return;
    }

    const normalized = brush.toLowerCase();
    setOverrides((prev) => {
      if (normalized === bgColor.toLowerCase()) {
        if (!(ledIndex in prev)) return prev;
        const next = { ...prev };
        delete next[ledIndex];
        return next;
      }
      return { ...prev, [ledIndex]: normalized };
    });
  };

  const applyPreset = (presetKey: keyof typeof LYRA_CUSTOM_PRESETS) => {
    if (presetKey === 'allWhite') {
      setBgColor('#ffffff');
      setOverrides({});
      return;
    }
    if (presetKey === 'clear') {
      setBgColor('#000000');
      setOverrides({});
      return;
    }
    const presetMap = LYRA_CUSTOM_PRESETS[presetKey];
    const nextOverrides: Record<number, string> = {};
    for (const [k, hex] of Object.entries(presetMap)) {
      nextOverrides[Number(k)] = hex;
    }
    setOverrides(nextOverrides);
  };

  const buildFullMap = (): Record<number, string> => {
    const full: Record<number, string> = {};
    for (const keyDef of ALL_KEYS) {
      full[keyDef.ledIndex] = overrides[keyDef.ledIndex] ?? bgColor;
    }
    return full;
  };

  return (
    <section className="card">
      <header className="card-header">
        <div>
          <h2 className="card-title">{t.lyra.customRgb.title}</h2>
          <p className="card-subtitle">{t.lyra.customRgb.subtitle}</p>
        </div>

        {connected ? (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={loading || saving}
            onClick={() => void onLoadFromKb()}
          >
            <Download size={13} />
            {t.lyra.customRgb.readFromKb}
          </button>
        ) : (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => void onConnect()}>
            {t.lyra.connectBtn}
          </button>
        )}
      </header>

      {/* Brush + Live Background + Brightness + Presets */}
      <div className="paint-toolbar" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          {/* Accent Brush */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            <span className="power-label">{t.lyra.customRgb.brushColor}</span>
            <input
              type="color"
              value={brush === RESET_TO_BG || brush === '#000000' ? '#00ffff' : brush}
              aria-label={t.lyra.customRgb.brushColor}
              onChange={(e) => setBrush(e.target.value)}
              style={{
                width: 30,
                height: 26,
                padding: 0,
                border: '1px solid var(--outline)',
                borderRadius: 6,
                background: 'transparent',
                cursor: 'pointer',
              }}
            />
            <div className="rgb-swatch-row">
              {QUICK_PALETTE.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className={`rgb-swatch ${brush.toLowerCase() === hex ? 'active' : ''}`}
                  style={{ backgroundColor: hex, width: 22, height: 22 }}
                  onClick={() => setBrush(hex)}
                />
              ))}
              <button
                type="button"
                className={`btn btn-sm ${brush === RESET_TO_BG ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setBrush(RESET_TO_BG)}
              >
                <Eraser size={13} />
                {t.lyra.customRgb.eraser}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${brush === '#000000' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setBrush('#000000')}
              >
                <Power size={13} />
                {t.lyra.customRgb.keyOff}
              </button>
            </div>
          </div>

          {/* Live Brightness */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 210 }}>
            <label htmlFor="custom-rgb-brightness" className="power-label">
              {t.lyra.customRgb.brightness}
            </label>
            <input
              id="custom-rgb-brightness"
              type="range"
              className="precision-slider"
              min={0}
              max={4}
              step={1}
              value={brightness}
              disabled={saving}
              onChange={(e) => void onChangeBrightness(Number(e.target.value))}
            />
            <span className="polling-badge tabular-nums" style={{ minWidth: 36, textAlign: 'right' }}>
              {Math.round((brightness / 4) * 100)}%
            </span>
          </div>
        </div>

        {/* Live Background Color + Presets */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            paddingTop: 10,
            borderTop: '1px solid var(--outline-variant)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            <span className="power-label">{t.lyra.customRgb.bgColor}</span>
            <input
              type="color"
              value={bgColor === '#000000' ? '#ff0000' : bgColor}
              aria-label={t.lyra.customRgb.bgColor}
              onChange={(e) => setBgColor(e.target.value.toLowerCase())}
              style={{
                width: 30,
                height: 26,
                padding: 0,
                border: '1px solid var(--outline)',
                borderRadius: 6,
                background: 'transparent',
                cursor: 'pointer',
              }}
            />
            <div className="rgb-swatch-row">
              {BG_PALETTE.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  title={hex === '#000000' ? t.lyra.customRgb.bgOff : hex}
                  className={`rgb-swatch ${bgColor.toLowerCase() === hex ? 'active' : ''}`}
                  style={{
                    backgroundColor: hex === '#000000' ? '#13151a' : hex,
                    width: 22,
                    height: 22,
                  }}
                  onClick={() => setBgColor(hex)}
                />
              ))}
              <button
                type="button"
                className={`btn btn-sm ${bgColor === '#000000' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setBgColor('#000000')}
              >
                {t.lyra.customRgb.bgOff}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <span className="stage-selector-label">{t.lyra.customRgb.presetsLabel}:</span>
            <button type="button" className="btn btn-sm" onClick={() => applyPreset('fps')}>
              {t.lyra.customRgb.presetFps}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => applyPreset('moba')}>
              {t.lyra.customRgb.presetMoba}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => applyPreset('coding')}>
              {t.lyra.customRgb.presetCoding}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => applyPreset('allWhite')}>
              {t.lyra.customRgb.presetWhite}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => applyPreset('clear')}>
              {t.lyra.customRgb.presetClear}
            </button>
          </div>
        </div>
      </div>

      {/* Paintable 62-Key Keyboard */}
      <div className="kb-housing">
        <div className="kb-grid">
          {LYRA_ROWS.map((row, rowIdx) => (
            <div key={rowIdx} className="kb-row">
              {row.map((keyDef) => {
                const hex = (overrides[keyDef.ledIndex] ?? bgColor).toLowerCase();
                const isLit = hex !== '#000000';

                return (
                  <button
                    key={keyDef.code}
                    type="button"
                    className="keycap paint-keycap"
                    style={{
                      gridColumn: `span ${keyDef.span} / span ${keyDef.span}`,
                      borderColor: isLit ? hex : undefined,
                      backgroundColor: isLit ? `${hex}22` : undefined,
                    }}
                    onPointerDown={() => {
                      setPainting(true);
                      paintKey(keyDef.ledIndex);
                    }}
                    onPointerEnter={() => {
                      if (painting) paintKey(keyDef.ledIndex);
                    }}
                  >
                    <span>{keyDef.label}</span>
                    {isLit && (
                      <span
                        className="paint-keycap-dot"
                        style={{ backgroundColor: hex }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <footer className="card-footer">
        <span className="status-note">{t.lyra.customRgb.hint}</span>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!connected || saving || loading}
          onClick={() => void onApply(buildFullMap(), brightness)}
        >
          {saving ? t.lyra.customRgb.applying : t.lyra.customRgb.applyBtn}
        </button>
      </footer>
    </section>
  );
}
