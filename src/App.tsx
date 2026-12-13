import { Activity, AlertTriangle, CheckCircle2, MousePointerClick, RefreshCw, Sliders } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ChargingCard } from './components/ChargingCard';
import { DpiCard } from './components/DpiCard';
import { KeyboardView } from './components/KeyboardView';
import { LinuxSetupModal } from './components/LinuxSetupModal';
import { MouseButtonsCard } from './components/MouseButtonsCard';
import { MouseLabView } from './components/MouseLabView';
import { PollingRateCard } from './components/PollingRateCard';
import { PowerDebounceCard } from './components/PowerDebounceCard';
import { SensorCard } from './components/SensorCard';
import { type DeviceTab, Sidebar } from './components/Sidebar';
import { useKeyboardController } from './hooks/useKeyboardController';
import { useLauncherBridge } from './hooks/useLauncherBridge';
import { useMouseController } from './hooks/useMouseController';
import { type Lang, TRANSLATIONS } from './i18n/translations';
import { WebHidTransport } from './protocol/webhidTransport';

type RadusTab = 'performance' | 'buttons' | 'lab';

const LANG_STORAGE_KEY = 'gamepower-hub-lang';

function getInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'tr') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'tr';
}

export function App() {
  const [lang, setLang] = useState<Lang>(getInitialLang);
  const [activeDevice, setActiveDevice] = useState<DeviceTab>('radus');
  const [radusTab, setRadusTab] = useState<RadusTab>('performance');
  const [linuxModalOpen, setLinuxModalOpen] = useState(false);
  const [showConfirmed, setShowConfirmed] = useState(false);

  const launcher = useLauncherBridge();
  const mouse = useMouseController();
  const keyboard = useKeyboardController(activeDevice === 'lyra');

  const t = TRANSLATIONS[lang];
  const webHidSupported = WebHidTransport.isSupported();

  const handleSetLang = (next: Lang) => {
    setLang(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    if (mouse.state.toastSeq === 0) return;
    setShowConfirmed(true);
    const timer = setTimeout(() => setShowConfirmed(false), 3000);
    return () => clearTimeout(timer);
  }, [mouse.state.toastSeq]);

  const isMouseConnected = mouse.state.mode !== 'disconnected';
  const isAsleep =
    isMouseConnected && mouse.state.deviceInfo !== null && !mouse.state.deviceInfo.online;
  const controlsDisabled = !isMouseConnected || isAsleep || mouse.state.busy;

  const errorMessage = mouse.state.errorCode
    ? t.errors[mouse.state.errorCode]
    : mouse.state.errorDetail ?? null;

  return (
    <div className="hub-shell">
      <Sidebar
        activeDevice={activeDevice}
        mouseMode={mouse.state.mode}
        batteryView={mouse.state.batteryView}
        keyboardConnected={keyboard.connected}
        lang={lang}
        t={t}
        onSelectDevice={setActiveDevice}
        onSetLang={handleSetLang}
        onOpenLinuxSetup={() => setLinuxModalOpen(true)}
      />

      <div className="workspace-wrap">
        <main className="workspace-main">
          {!webHidSupported && (
            <div className="banner warn">
              <div className="banner-content">
                <AlertTriangle size={17} />
                <div>
                  <strong>{t.radus.webhidMissingTitle}: </strong>
                  <span>{t.radus.webhidMissingBody}</span>
                </div>
              </div>
            </div>
          )}

          {activeDevice === 'radus' ? (
            <>
              <header className="workspace-header">
                <div className="header-left">
                  <h1 className="page-title">{t.radus.title}</h1>
                  {isMouseConnected && (
                    <div className="badge-group">
                      <span className="hw-badge">
                        <span
                          className={`dot-sm ${
                            mouse.state.batteryView?.state === 'charging'
                              ? 'charging'
                              : 'connected'
                          }`}
                        />
                        {mouse.state.mode === 'wired'
                          ? t.radus.wiredBadge
                          : t.radus.wirelessBadge}
                      </span>

                      {mouse.state.deviceInfo && (
                        <span className="hw-badge mono tabular-nums">
                          {mouse.state.deviceInfo.sensorName}
                        </span>
                      )}

                      {mouse.state.deviceInfo?.receiverFirmware && (
                        <span className="hw-badge mono tabular-nums">
                          FW {mouse.state.deviceInfo.receiverFirmware}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="header-actions">
                  {isMouseConnected ? (
                    <>
                      <button
                        type="button"
                        className="btn"
                        disabled={mouse.state.busy}
                        onClick={() => void mouse.refreshAll()}
                      >
                        <RefreshCw size={14} />
                        {t.refresh}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => void mouse.disconnect()}
                      >
                        {t.disconnect}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!webHidSupported}
                      onClick={() => void mouse.connect()}
                    >
                      {t.radus.connectButton}
                    </button>
                  )}
                </div>
              </header>

              {/* Apple/Keychron-style Sub-tabs */}
              <nav className="subtab-bar" aria-label={t.radus.title}>
                <button
                  type="button"
                  className={`subtab-btn ${radusTab === 'performance' ? 'active' : ''}`}
                  onClick={() => setRadusTab('performance')}
                >
                  <Sliders size={14} />
                  {t.radus.tabs.performance}
                </button>
                <button
                  type="button"
                  className={`subtab-btn ${radusTab === 'buttons' ? 'active' : ''}`}
                  onClick={() => setRadusTab('buttons')}
                >
                  <MousePointerClick size={14} />
                  {t.radus.tabs.buttons}
                </button>
                <button
                  type="button"
                  className={`subtab-btn ${radusTab === 'lab' ? 'active' : ''}`}
                  onClick={() => setRadusTab('lab')}
                >
                  <Activity size={14} />
                  {t.radus.tabs.lab}
                </button>
              </nav>

              {radusTab === 'lab' ? (
                <MouseLabView t={t} />
              ) : (
                <>
                  {isAsleep && (
                    <div className="banner warn">
                      <div className="banner-content">
                        <AlertTriangle size={17} />
                        <div>
                          <strong>{t.radus.asleepTitle}: </strong>
                          <span>{t.radus.asleepBody}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={mouse.state.busy}
                        onClick={() => void mouse.refreshAll()}
                      >
                        <RefreshCw size={14} />
                        {t.radus.retry}
                      </button>
                    </div>
                  )}

                  {errorMessage && mouse.state.errorCode !== 'ASLEEP' && (
                    <div className="banner error">
                      <div className="banner-content">
                        <AlertTriangle size={17} />
                        <span>
                          <strong>{t.radus.errorPrefix}</strong> {errorMessage}
                        </span>
                      </div>
                    </div>
                  )}

                  {showConfirmed && (
                    <div className="banner ok">
                      <div className="banner-content">
                        <CheckCircle2 size={17} />
                        <span>{t.radus.savedBanner}</span>
                      </div>
                    </div>
                  )}

                  {!isMouseConnected ? (
                    <section className="connect-hero">
                      <h2>{t.radus.connectTitle}</h2>
                      <p>{t.radus.connectBody}</p>
                      <div className="connect-actions">
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={!webHidSupported}
                          onClick={() => void mouse.connect()}
                        >
                          {t.radus.connectButton}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => setLinuxModalOpen(true)}
                        >
                          {launcher.info?.local &&
                          launcher.info.os === 'linux' &&
                          !launcher.info.udevInstalled
                            ? t.linuxModal.oneClickButton
                            : t.radus.linuxGuideButton}
                        </button>
                      </div>
                    </section>
                  ) : (
                    <>
                      {mouse.state.batteryView && (
                        <ChargingCard view={mouse.state.batteryView} t={t} />
                      )}

                      {mouse.state.deviceInfo && radusTab === 'performance' && (
                        <div className="radus-grid">
                          <DpiCard
                            dpi={mouse.state.dpi}
                            deviceInfo={mouse.state.deviceInfo}
                            saving={mouse.state.savingSection === 'dpi'}
                            disabled={controlsDisabled}
                            t={t}
                            onApply={mouse.applyDpi}
                          />

                          <div className="right-stack">
                            <PollingRateCard
                              currentRate={mouse.state.pollingRate}
                              supportedRates={mouse.state.deviceInfo.supportedRates}
                              saving={mouse.state.savingSection === 'rate'}
                              disabled={controlsDisabled}
                              t={t}
                              onSelect={mouse.applyPollingRate}
                            />

                            <SensorCard
                              sensor={mouse.state.sensor}
                              saving={mouse.state.savingSection === 'sensor'}
                              disabled={controlsDisabled}
                              t={t}
                              onApply={mouse.applySensor}
                            />

                            <PowerDebounceCard
                              power={mouse.state.power}
                              saving={mouse.state.savingSection === 'power'}
                              disabled={controlsDisabled}
                              t={t}
                              onApply={mouse.applyPower}
                            />
                          </div>
                        </div>
                      )}

                      {mouse.state.deviceInfo && radusTab === 'buttons' && (
                        <MouseButtonsCard
                          buttons={mouse.state.buttons}
                          saving={mouse.state.savingSection === 'buttons'}
                          disabled={controlsDisabled}
                          lang={lang}
                          t={t}
                          onApply={mouse.applyButtons}
                        />
                      )}
                    </>
                  )}
                </>
              )}
            </>
          ) : (
            <KeyboardView
              connected={keyboard.connected}
              productName={keyboard.productName}
              deviceInfo={keyboard.deviceInfo}
              ledEffect={keyboard.ledEffect}
              savingLed={keyboard.savingLed}
              ledToastSeq={keyboard.ledToastSeq}
              customColors={keyboard.customColors}
              loadingCustom={keyboard.loadingCustom}
              savingCustom={keyboard.savingCustom}
              errorMsg={keyboard.errorMsg}
              activeCodes={keyboard.activeCodes}
              testedCodes={keyboard.testedCodes}
              peakNkro={keyboard.peakNkro}
              lastKeyLabel={keyboard.lastKeyLabel}
              lastPressMs={keyboard.lastPressMs}
              lang={lang}
              t={t}
              onConnect={keyboard.connect}
              onDisconnect={keyboard.disconnect}
              onRefreshInfo={keyboard.refreshInfo}
              onApplyLedEffect={keyboard.applyLedEffect}
              onSendLedSilent={keyboard.setLedEffectSilent}
              onLoadCustomColors={keyboard.loadCustomColors}
              onApplyCustomColors={keyboard.applyCustomColors}
              onToggleManualTest={keyboard.toggleManualTest}
              onResetTester={keyboard.resetTester}
            />
          )}
        </main>
      </div>

      <LinuxSetupModal
        open={linuxModalOpen}
        launcher={launcher}
        t={t}
        onClose={() => setLinuxModalOpen(false)}
      />
    </div>
  );
}

export default App;
