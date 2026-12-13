import type { Translations } from '../i18n/translations';
import type { PollingRateHz } from '../protocol/types';

interface PollingRateCardProps {
  currentRate: PollingRateHz;
  supportedRates: PollingRateHz[];
  saving: boolean;
  disabled: boolean;
  t: Translations;
  onSelect: (rate: PollingRateHz) => Promise<void>;
}

function formatLatency(hz: PollingRateHz): string {
  const ms = 1000 / hz;
  return ms >= 1 ? `${ms} ms` : `${ms.toFixed(2)} ms`;
}

export function PollingRateCard({
  currentRate,
  supportedRates,
  saving,
  disabled,
  t,
  onSelect,
}: PollingRateCardProps) {
  return (
    <section className="card">
      <header className="card-header">
        <div>
          <h2 className="card-title">{t.polling.title}</h2>
          <p className="card-subtitle">{t.polling.subtitle}</p>
        </div>
        <span className="polling-badge tabular-nums">
          {currentRate} Hz · {formatLatency(currentRate)}
        </span>
      </header>

      <div className="polling-grid">
        {supportedRates.map((hz) => {
          const isActive = currentRate === hz;
          return (
            <button
              key={hz}
              type="button"
              className={`polling-tile ${isActive ? 'active' : ''}`}
              disabled={disabled || saving}
              onClick={() => void onSelect(hz)}
            >
              <span className="polling-hz tabular-nums">{hz} Hz</span>
              <span className="polling-ms tabular-nums">{formatLatency(hz)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
