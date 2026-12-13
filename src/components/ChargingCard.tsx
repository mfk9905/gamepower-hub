import { Battery, BatteryFull, BatteryLow, Bell, BellRing, Moon, Zap } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { type BatteryViewModel, formatElapsedMMSS } from '../protocol/charging';

interface ChargingCardProps {
  view: BatteryViewModel;
  t: Translations;
  notifySupported?: boolean;
  notifyPermission?: NotificationPermission;
  onRequestNotify?: () => void;
}

export function ChargingCard({
  view,
  t,
  notifySupported = false,
  notifyPermission = 'denied',
  onRequestNotify,
}: ChargingCardProps) {
  let title = '';
  let subtitle = '';
  let badgeText = '';
  let visualClass: string = view.state;

  if (view.state === 'charging') {
    const elapsed = formatElapsedMMSS(view.elapsedSeconds);
    title = `${t.charge.chargingTitle} · ${elapsed}`;
    if (view.isIndeterminate) {
      subtitle = t.charge.chargingActiveSub;
    } else if (view.isVoltageElevated && view.lastWirelessBattery !== null) {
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
  } else if (view.isLowBattery) {
    visualClass = 'low';
    title = t.charge.lowBatteryTitle.replace('{pct}', String(view.displayPercent ?? 0));
    subtitle = t.charge.lowBatterySub;
    badgeText = `${view.displayPercent ?? 0}%`;
  } else {
    title = t.charge.wirelessTitle.replace('{pct}', String(view.displayPercent ?? 0));
    subtitle = t.charge.wirelessSub;
    badgeText = `${view.displayPercent ?? 0}%`;
  }

  return (
    <section aria-label={title} className="charge-card">
      <div className="charge-top">
        <div className="charge-left">
          <div className={`charge-icon-box ${visualClass}`}>
            {view.state === 'charging' && <Zap size={18} />}
            {view.state === 'full' && <BatteryFull size={18} />}
            {view.state === 'wireless' &&
              (view.isLowBattery ? <BatteryLow size={18} /> : <Battery size={18} />)}
            {view.state === 'sleeping' && <Moon size={18} />}
          </div>
          <div>
            <div className="charge-title tabular-nums">{title}</div>
            <p className="charge-sub tabular-nums">{subtitle}</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {view.state === 'charging' && notifySupported && notifyPermission === 'default' && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onRequestNotify}
            >
              <Bell size={13} />
              {t.charge.notifyBtn}
            </button>
          )}
          {view.state === 'charging' && notifySupported && notifyPermission === 'granted' && (
            <span className="charge-pill" title={t.charge.notifyEnabled}>
              <BellRing size={12} style={{ marginRight: 5, verticalAlign: '-2px' }} />
              {t.charge.notifyEnabled}
            </span>
          )}
          <span className={`charge-pill ${visualClass} tabular-nums`}>{badgeText}</span>
        </div>
      </div>

      <div className="charge-track">
        {view.isIndeterminate ? (
          <div className="charge-fill charging indeterminate" />
        ) : (
          <div
            className={`charge-fill ${visualClass}`}
            style={{ width: `${Math.max(4, Math.min(100, view.progressWidth))}%` }}
          >
            {view.state === 'charging' && <div className="charge-shimmer" />}
          </div>
        )}
      </div>
    </section>
  );
}
