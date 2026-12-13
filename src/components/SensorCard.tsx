import { useEffect, useState } from 'react';
import type { Translations } from '../i18n/translations';
import type { SensorConfig } from '../protocol/types';

interface SensorCardProps {
  sensor: SensorConfig;
  saving: boolean;
  disabled: boolean;
  t: Translations;
  onApply: (next: SensorConfig) => Promise<void>;
}

export function SensorCard({ sensor, saving, disabled, t, onApply }: SensorCardProps) {
  const [draft, setDraft] = useState<SensorConfig>(sensor);

  useEffect(() => {
    setDraft(sensor);
  }, [sensor]);

  const isDirty =
    draft.lodMm !== sensor.lodMm ||
    draft.angleSnap !== sensor.angleSnap ||
    draft.rippleControl !== sensor.rippleControl;

  return (
    <section className="card">
      <header>
        <h2 className="card-title">{t.sensor.title}</h2>
        <p className="card-subtitle">{t.sensor.subtitle}</p>
      </header>

      <div className="power-row">
        <span className="power-label">{t.sensor.lodLabel}</span>
        <div className="segmented">
          <button
            type="button"
            className={`segmented-btn ${draft.lodMm === 1 ? 'active' : ''}`}
            disabled={disabled || saving}
            onClick={() => setDraft((prev) => ({ ...prev, lodMm: 1 }))}
          >
            {t.sensor.lodLow}
          </button>
          <button
            type="button"
            className={`segmented-btn ${draft.lodMm === 2 ? 'active' : ''}`}
            disabled={disabled || saving}
            onClick={() => setDraft((prev) => ({ ...prev, lodMm: 2 }))}
          >
            {t.sensor.lodHigh}
          </button>
        </div>
      </div>

      <div className="power-row">
        <div>
          <div className="power-label">{t.sensor.angleSnap}</div>
          <div className="power-hint">{t.sensor.angleSnapHint}</div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={draft.angleSnap}
          aria-label={t.sensor.angleSnap}
          className={`ios-switch ${draft.angleSnap ? 'checked' : ''}`}
          disabled={disabled || saving}
          onClick={() => setDraft((prev) => ({ ...prev, angleSnap: !prev.angleSnap }))}
        >
          <span className="ios-switch-thumb" />
        </button>
      </div>

      <div className="power-row">
        <div>
          <div className="power-label">{t.sensor.rippleControl}</div>
          <div className="power-hint">{t.sensor.rippleControlHint}</div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={draft.rippleControl}
          aria-label={t.sensor.rippleControl}
          className={`ios-switch ${draft.rippleControl ? 'checked' : ''}`}
          disabled={disabled || saving}
          onClick={() => setDraft((prev) => ({ ...prev, rippleControl: !prev.rippleControl }))}
        >
          <span className="ios-switch-thumb" />
        </button>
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
