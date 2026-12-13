import { Battery, BatteryFull, Moon, Zap } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { type BatteryViewModel, formatElapsedMMSS } from '../protocol/charging';

interface ChargingCardProps {
  view: BatteryViewModel;
  t: Translations;
}

export function ChargingCard({ view, t }: ChargingCardProps) {
  let title = '';
  let subtitle = '';
  let badgeText = '';

  if (view.state === 'charging') {
    const elapsed = formatElapsedMMSS(view.elapsedSeconds);
    title = `${t.charge.chargingTitle} · ${elapsed}`;
    if (view.isVoltageElevated && view.lastWirelessBattery !== null) {
      subtitle = t.charge.chargingElevatedSub.replace('{last}', String(view.lastWirelessBattery));
    } else {
      subtitle = t.charge.chargingDirectSub.replace(
        '{pct}',
        String(view.displayPercent ?? 0)
      );
    }
    badgeText = t.charge.chargingBadge;
  } else if (view.state === 'full') {
    title = t.charge.fullTitle;
    subtitle = t.charge.fullSub;
    badgeText = t.charge.fullBadge;
  } else if (view.state === 'sleeping') {
    title = t.charge.sleepingTitle.replace('{pct}', String(view.displayPercent ?? 0));
    subtitle = t.charge.sleepingSub;
    badgeText = t.sidebar.sleeping;
  } else {
    title = t.charge.wirelessTitle.replace('{pct}', String(view.displayPercent ?? 0));
    subtitle = t.charge.wirelessSub;
    badgeText = `${view.displayPercent ?? 0}%`;
  }

  return (
    <section aria-label={title} className="charge-card">
      <div className="charge-top">
        <div className="charge-left">
          <div className={`charge-icon-box ${view.state}`}>
            {view.state === 'charging' && <Zap size={18} />}
            {view.state === 'full' && <BatteryFull size={18} />}
            {view.state === 'wireless' && <Battery size={18} />}
            {view.state === 'sleeping' && <Moon size={18} />}
          </div>
          <div>
            <div className="charge-title tabular-nums">{title}</div>
            <p className="charge-sub tabular-nums">{subtitle}</p>
          </div>
        </div>

        <span className="charge-pill tabular-nums">{badgeText}</span>
      </div>

      <div className="charge-track">
        <div
          className={`charge-fill ${view.state}`}
          style={{ width: `${Math.max(4, Math.min(100, view.progressWidth))}%` }}
        >
          {view.state === 'charging' && <div className="charge-shimmer" />}
        </div>
      </div>
    </section>
  );
}
