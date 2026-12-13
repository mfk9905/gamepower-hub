import { useEffect, useState } from 'react';
import type { Translations } from '../i18n/translations';
import type { DpiConfig, MouseDeviceInfo, RgbColor } from '../protocol/types';
import { clampDpi } from '../protocol/xctech';

interface DpiCardProps {
  dpi: DpiConfig;
  deviceInfo: MouseDeviceInfo;
  saving: boolean;
  disabled: boolean;
  t: Translations;
  onApply: (
    activeIndex: number,
    stageCount: number,
    stages: number[],
    colors: RgbColor[]
  ) => Promise<void>;
}

const PRESETS = [400, 800, 1600, 3200];

function rgbToHex(c: RgbColor): string {
  const toHex = (v: number) => Math.min(255, Math.max(0, v)).toString(16).padStart(2, '0');
  return `#${toHex(c.r)}${toHex(c.g)}${toHex(c.b)}`;
}

function hexToRgb(hex: string): RgbColor {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.slice(0, 2), 16) || 0,
    g: parseInt(clean.slice(2, 4), 16) || 0,
    b: parseInt(clean.slice(4, 6), 16) || 0,
  };
}

export function DpiCard({ dpi, deviceInfo, saving, disabled, t, onApply }: DpiCardProps) {
  const [draftActive, setDraftActive] = useState(dpi.activeIndex);
  const [draftCount, setDraftCount] = useState(dpi.stageCount);
  const [draftStages, setDraftStages] = useState<number[]>(dpi.stages);
  const [draftColors, setDraftColors] = useState<RgbColor[]>(dpi.colors);

  useEffect(() => {
    setDraftActive(dpi.activeIndex);
    setDraftCount(dpi.stageCount);
    setDraftStages(dpi.stages);
    setDraftColors(dpi.colors);
  }, [dpi]);

  const isDirty =
    draftActive !== dpi.activeIndex ||
    draftCount !== dpi.stageCount ||
    draftStages.some((v, idx) => v !== dpi.stages[idx]) ||
    draftColors.some(
      (c, idx) =>
        c.r !== dpi.colors[idx]?.r ||
        c.g !== dpi.colors[idx]?.g ||
        c.b !== dpi.colors[idx]?.b
    );

  const handleStageCount = (count: number) => {
    setDraftCount(count);
    if (draftActive >= count) {
      setDraftActive(count - 1);
    }
  };

  const updateStageValue = (index: number, rawValue: number) => {
    const val = Number.isFinite(rawValue)
      ? clampDpi(deviceInfo.sensorId, rawValue)
      : deviceInfo.minDpi;
    setDraftStages((prev) => prev.map((item, idx) => (idx === index ? val : item)));
  };

  const updateStageColor = (index: number, hex: string) => {
    const rgb = hexToRgb(hex);
    setDraftColors((prev) => prev.map((c, idx) => (idx === index ? rgb : c)));
  };

  return (
    <section className="card">
      <header className="card-header">
        <div>
          <h2 className="card-title">{t.dpi.title}</h2>
          <p className="card-subtitle">{t.dpi.subtitle}</p>
        </div>

        <div className="stage-selector-wrap">
          <span className="stage-selector-label">{t.dpi.stageCount}</span>
          <div className="segmented">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                className={`segmented-btn tabular-nums ${draftCount === n ? 'active' : ''}`}
                disabled={disabled || saving}
                onClick={() => handleStageCount(n)}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="dpi-list">
        {Array.from({ length: draftCount }, (_, idx) => {
          const isActive = draftActive === idx;
          const value = draftStages[idx] ?? 800;
          const color = draftColors[idx] ?? { r: 52, g: 211, b: 153 };
          const hexColor = rgbToHex(color);

          return (
            <div key={idx} className={`dpi-row ${isActive ? 'is-active' : ''}`}>
              <div className="dpi-row-top">
                <div className="dpi-row-left">
                  <span className="color-dot-wrap" title={t.dpi.colorLabel}>
                    <span className="color-dot-preview" style={{ backgroundColor: hexColor }} />
                    <input
                      type="color"
                      className="color-dot-input"
                      aria-label={`${t.dpi.colorLabel} ${idx + 1}`}
                      value={hexColor}
                      disabled={disabled || saving}
                      onChange={(e) => updateStageColor(idx, e.target.value)}
                    />
                  </span>

                  <button
                    type="button"
                    className="dpi-stage-btn"
                    disabled={disabled || saving}
                    onClick={() => setDraftActive(idx)}
                  >
                    <span>
                      {t.dpi.stageLabel} {idx + 1}
                    </span>
                    {isActive && <span className="active-chip">{t.dpi.activeTag}</span>}
                  </button>
                </div>

                <div className="dpi-num-group">
                  <input
                    type="number"
                    className="dpi-number tabular-nums"
                    min={deviceInfo.minDpi}
                    max={deviceInfo.maxDpi}
                    step={deviceInfo.dpiStep}
                    aria-label={`${t.dpi.stageLabel} ${idx + 1} DPI`}
                    value={value}
                    disabled={disabled || saving}
                    onChange={(e) => updateStageValue(idx, Number(e.target.value))}
                  />
                  <span className="dpi-unit">DPI</span>
                </div>
              </div>

              <div className="dpi-slider-row">
                <input
                  type="range"
                  className="precision-slider"
                  min={deviceInfo.minDpi}
                  max={deviceInfo.maxDpi}
                  step={deviceInfo.dpiStep}
                  aria-label={`${t.dpi.stageLabel} ${idx + 1} Slider`}
                  value={value}
                  disabled={disabled || saving}
                  onChange={(e) => updateStageValue(idx, Number(e.target.value))}
                />

                <div className="preset-group">
                  {PRESETS.filter((p) => p <= deviceInfo.maxDpi).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`preset-btn tabular-nums ${value === preset ? 'match' : ''}`}
                      disabled={disabled || saving}
                      onClick={() => updateStageValue(idx, preset)}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <footer className="card-footer">
        <span className={`status-note ${isDirty ? 'unsaved' : ''}`}>
          {isDirty ? t.dpi.unsavedNote : t.dpi.syncedNote}
        </span>
        <button
          type="button"
          className="btn btn-primary"
          disabled={disabled || saving || !isDirty}
          onClick={() => void onApply(draftActive, draftCount, draftStages, draftColors)}
        >
          {saving ? t.applying : t.apply}
        </button>
      </footer>
    </section>
  );
}
