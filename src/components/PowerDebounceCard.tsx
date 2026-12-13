import { useEffect, useState } from 'react';
import type { Translations } from '../i18n/translations';
import type { PowerConfig } from '../protocol/types';
import { SLEEP_OPTIONS } from '../protocol/xctech';

interface PowerDebounceCardProps {
  power: PowerConfig;
  saving: boolean;
  disabled: boolean;
  t: Translations;
  onApply: (next: PowerConfig) => Promise<void>;
}

export function PowerDebounceCard({
  power,
  saving,
  disabled,
  t,
  onApply,
}: PowerDebounceCardProps) {
  const [draft, setDraft] = useState<PowerConfig>(power);

  useEffect(() => {
    setDraft(power);
  }, [power]);

  const isDirty =
    draft.sleepSteps10s !== power.sleepSteps10s ||
    draft.moveWakeup !== power.moveWakeup ||
    draft.debounceMs !== power.debounceMs;

  return (
    <section className="card">
      <header>
        <h2 className="card-title">{t.power.title}</h2>
        <p className="card-subtitle">{t.power.subtitle}</p>
      </header>

      <div className="power-row">
        <label htmlFor="sleep-timeout" className="power-label">
          {t.power.sleepLabel}
        </label>
        <select
          id="sleep-timeout"
          className="select-control tabular-nums"
          value={draft.sleepSteps10s}
          disabled={disabled || saving}
          onChange={(e) =>
            setDraft((prev) => ({ ...prev, sleepSteps10s: Number(e.target.value) }))
          }
        >
          {SLEEP_OPTIONS.map((opt) => (
            <option key={opt.steps} value={opt.steps}>
              {t.power.sleepOptions[opt.steps] ?? `${opt.seconds}s`}
            </option>
          ))}
        </select>
      </div>

      <div className="power-row">
        <div>
          <div className="power-label">{t.power.moveWakeup}</div>
          <div className="power-hint">{t.power.moveWakeupHint}</div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={draft.moveWakeup}
          aria-label={t.power.moveWakeup}
          className={`ios-switch ${draft.moveWakeup ? 'checked' : ''}`}
          disabled={disabled || saving}
          onClick={() => setDraft((prev) => ({ ...prev, moveWakeup: !prev.moveWakeup }))}
        >
          <span className="ios-switch-thumb" />
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="power-row">
          <label htmlFor="debounce-slider" className="power-label">
            {t.power.debounceLabel}
          </label>
          <span className="polling-badge tabular-nums">{draft.debounceMs} ms</span>
        </div>
        <input
          id="debounce-slider"
          type="range"
          className="precision-slider"
          min={0}
          max={20}
          step={1}
          value={draft.debounceMs}
          disabled={disabled || saving}
          onChange={(e) =>
            setDraft((prev) => ({ ...prev, debounceMs: Number(e.target.value) }))
          }
        />
        <div className="slider-bounds tabular-nums">
          <span>0 ms</span>
          <span>20 ms</span>
        </div>
      </div>

      <footer className="card-footer">
        <span className={`status-note ${isDirty ? 'unsaved' : ''}`}>
          {isDirty ? t.dpi.unsavedNote : ''}
        </span>
        <button
          type="button"
          className="btn btn-primary"
          disabled={disabled || saving || !isDirty}
          onClick={() => void onApply(draft)}
        >
          {saving ? t.applying : t.apply}
        </button>
      </footer>
    </section>
  );
}
