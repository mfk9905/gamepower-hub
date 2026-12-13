import { Download, Eraser } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Translations } from '../i18n/translations';
import { LYRA_CUSTOM_PRESETS, LYRA_ROWS } from '../keyboard/lyraLayout';

interface LyraCustomRgbCardProps {
  connected: boolean;
  customColors: Record<number, string>;
  loading: boolean;
  saving: boolean;
  t: Translations;
  onConnect: () => Promise<void>;
  onLoadFromKb: () => Promise<void>;
  onApply: (colors: Record<number, string>) => Promise<void>;
}

const QUICK_PALETTE = [
  '#ef4444',
  '#f59e0b',
  '#22c55e',
  '#06b6d4',
  '#3b82f6',
  '#a855f7',
  '#ffffff',
];

export function LyraCustomRgbCard({
  connected,
  customColors,
  loading,
  saving,
  t,
  onConnect,
  onLoadFromKb,
  onApply,
}: LyraCustomRgbCardProps) {
  const [draft, setDraft] = useState<Record<number, string>>(customColors);
  const [brush, setBrush] = useState<string>('#2dd4bf');
  const [painting, setPainting] = useState(false);

  useEffect(() => {
    setDraft(customColors);
  }, [customColors]);

  useEffect(() => {
    const stop = () => setPainting(false);
    window.addEventListener('pointerup', stop);
    return () => window.removeEventListener('pointerup', stop);
  }, []);

  const paintKey = (ledIndex: number) => {
    setDraft((prev) => ({ ...prev, [ledIndex]: brush }));
  };

  const applyPreset = (presetKey: keyof typeof LYRA_CUSTOM_PRESETS) => {
    setDraft({ ...LYRA_CUSTOM_PRESETS[presetKey] });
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

      {/* Brush + Quick Swatches + Presets */}
      <div className="paint-toolbar">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <span className="power-label">{t.lyra.customRgb.brushColor}</span>
          <input
            type="color"
            value={brush === '#000000' ? '#ffffff' : brush}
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
              className={`btn btn-sm ${brush === '#000000' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setBrush('#000000')}
            >
              <Eraser size={13} />
              {t.lyra.customRgb.eraser}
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

      {/* Paintable 62-Key Keyboard */}
      <div className="kb-housing">
        <div className="kb-grid">
          {LYRA_ROWS.map((row, rowIdx) => (
            <div key={rowIdx} className="kb-row">
              {row.map((keyDef) => {
                const hex = draft[keyDef.ledIndex] ?? '#000000';
                const isLit = hex !== '#000000';

                return (
                  <button
                    key={keyDef.code}
                    type="button"
                    className="keycap paint-keycap"
                    style={{
                      gridColumn: `span ${keyDef.span} / span ${keyDef.span}`,
                      borderColor: isLit ? hex : undefined,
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
          onClick={() => void onApply(draft)}
        >
          {saving ? t.lyra.customRgb.applying : t.lyra.customRgb.applyBtn}
        </button>
      </footer>
    </section>
  );
}
