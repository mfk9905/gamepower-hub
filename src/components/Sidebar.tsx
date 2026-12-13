import { Keyboard, Mouse, Terminal } from 'lucide-react';
import type { Lang, Translations } from '../i18n/translations';
import type { BatteryViewModel } from '../protocol/charging';
import type { ConnectionMode } from '../protocol/types';

export type DeviceTab = 'radus' | 'lyra';

interface SidebarProps {
  activeDevice: DeviceTab;
  mouseMode: ConnectionMode;
  batteryView: BatteryViewModel | null;
  keyboardConnected: boolean;
  lang: Lang;
  t: Translations;
  onSelectDevice: (tab: DeviceTab) => void;
  onSetLang: (lang: Lang) => void;
  onOpenLinuxSetup: () => void;
}

export function Sidebar({
  activeDevice,
  mouseMode,
  batteryView,
  keyboardConnected,
  lang,
  t,
  onSelectDevice,
  onSetLang,
  onOpenLinuxSetup,
}: SidebarProps) {
  let mouseStatusText = t.sidebar.disconnected;
  let mouseDotClass = 'status-dot';

  if (mouseMode === 'wired') {
    if (batteryView?.state === 'full') {
      mouseStatusText = t.sidebar.wiredFull;
      mouseDotClass = 'status-dot connected';
    } else {
      mouseStatusText = t.sidebar.wiredCharging;
      mouseDotClass = 'status-dot charging';
    }
  } else if (mouseMode === 'wireless') {
    if (batteryView?.state === 'sleeping') {
      const pct = batteryView.displayPercent;
      mouseStatusText =
        pct !== null && pct > 0
          ? lang === 'tr'
            ? `${t.sidebar.sleeping} · %${pct}`
            : `${t.sidebar.sleeping} · ${pct}%`
          : t.sidebar.sleeping;
      mouseDotClass = 'status-dot charging';
    } else if (batteryView && batteryView.displayPercent !== null) {
      mouseStatusText =
        lang === 'tr'
          ? `${t.sidebar.wireless} · %${batteryView.displayPercent}`
          : `${t.sidebar.wireless} · ${batteryView.displayPercent}%`;
      mouseDotClass = batteryView.isLowBattery ? 'status-dot low' : 'status-dot connected';
    } else {
      mouseStatusText = t.sidebar.wireless;
      mouseDotClass = 'status-dot connected';
    }
  }

  const kbStatusText = keyboardConnected ? t.sidebar.connected : t.sidebar.ready;
  const kbDotClass = keyboardConnected ? 'status-dot connected' : 'status-dot';

  return (
    <aside className="app-sidebar">
      <div className="sidebar-top">
        <div className="brand-row">
          <div className="brand-mark">
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="5" height="5" rx="1.2" fill="#f4f5f7" />
              <rect x="9" y="2" width="5" height="5" rx="1.2" stroke="#9ba1ad" strokeWidth="1.3" />
              <rect x="2" y="9" width="5" height="5" rx="1.2" stroke="#9ba1ad" strokeWidth="1.3" />
              <rect
                x="9"
                y="9"
                width="5"
                height="5"
                rx="1.2"
                fill="#f4f5f7"
                fillOpacity="0.45"
              />
            </svg>
          </div>
          <div className="brand-meta">
            <span className="brand-title">{t.hubName}</span>
            <span className="brand-version">{t.hubSubtitle}</span>
          </div>
        </div>

        <nav aria-label={t.devicesLabel} className="sidebar-nav">
          <span className="sidebar-section-label">{t.devicesLabel}</span>

          <button
            type="button"
            className={`nav-device-btn ${activeDevice === 'radus' ? 'active' : ''}`}
            onClick={() => onSelectDevice('radus')}
          >
            <div className="nav-device-left">
              <Mouse size={18} />
              <div className="nav-device-text">
                <span className="nav-device-name">{t.sidebar.radusName}</span>
                <span className="nav-device-sub">{mouseStatusText}</span>
              </div>
            </div>
            <span className={mouseDotClass} />
          </button>

          <button
            type="button"
            className={`nav-device-btn ${activeDevice === 'lyra' ? 'active' : ''}`}
            onClick={() => onSelectDevice('lyra')}
          >
            <div className="nav-device-left">
              <Keyboard size={18} />
              <div className="nav-device-text">
                <span className="nav-device-name">{t.sidebar.lyraName}</span>
                <span className="nav-device-sub">{kbStatusText}</span>
              </div>
            </div>
            <span className={kbDotClass} />
          </button>
        </nav>
      </div>

      <div className="sidebar-bottom">
        <button type="button" className="sidebar-link-btn" onClick={onOpenLinuxSetup}>
          <Terminal size={15} />
          <span>{t.linuxPermission}</span>
        </button>

        <div className="lang-row">
          <span className="lang-label">{t.languageLabel}</span>
          <div className="lang-switch">
            <button
              type="button"
              className={`lang-opt ${lang === 'tr' ? 'active' : ''}`}
              onClick={() => onSetLang('tr')}
            >
              TR
            </button>
            <button
              type="button"
              className={`lang-opt ${lang === 'en' ? 'active' : ''}`}
              onClick={() => onSetLang('en')}
            >
              EN
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
