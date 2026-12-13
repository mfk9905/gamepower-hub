import { CheckCircle2, Keyboard, Palette, RefreshCw, RotateCcw, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Lang, Translations } from '../i18n/translations';
import { LYRA_FN_SHORTCUTS, LYRA_ROWS, LYRA_TOTAL_KEYS } from '../keyboard/lyraLayout';
import {
  LYRA_LED_COLORS,
  LYRA_LED_MODES,
  type LyraDeviceInfo,
  type LyraLedEffect,
} from '../keyboard/lyraProtocol';
import { LyraTransport } from '../keyboard/lyraTransport';
import { AudioReactiveCard } from './AudioReactiveCard';
import { LyraCustomRgbCard } from './LyraCustomRgbCard';

type LyraTab = 'lighting' | 'customRgb' | 'tester';

interface KeyboardViewProps {
  connected: boolean;
  productName: string;
  deviceInfo: LyraDeviceInfo | null;
  ledEffect: LyraLedEffect;
  savingLed: boolean;
  ledToastSeq: number;
  customColors: Record<number, string>;
  loadingCustom: boolean;
  savingCustom: boolean;
  errorMsg: string | null;
  activeCodes: Set<string>;
  testedCodes: Set<string>;
  peakNkro: number;
  lastKeyLabel: string | null;
  lastPressMs: number | null;
  lang: Lang;
  t: Translations;
  onConnect: () => Promise<void>;
  onDisconnect: () => Promise<void>;
  onRefreshInfo: () => Promise<void>;
  onApplyLedEffect: (next: LyraLedEffect) => Promise<void>;
  onSendLedSilent: (next: LyraLedEffect) => Promise<void>;
  onLoadCustomColors: () => Promise<void>;
  onApplyCustomColors: (colors: Record<number, string>) => Promise<void>;
  onToggleManualTest: (code: string) => void;
  onResetTester: () => void;
}

export function KeyboardView({
  connected,
  productName,
  deviceInfo,
  ledEffect,
  savingLed,
  ledToastSeq,
  customColors,
  loadingCustom,
  savingCustom,
  errorMsg,
  activeCodes,
  testedCodes,
  peakNkro,
  lastKeyLabel,
  lastPressMs,
  lang,
  t,
  onConnect,
  onDisconnect,
  onRefreshInfo,
  onApplyLedEffect,
  onSendLedSilent,
  onLoadCustomColors,
  onApplyCustomColors,
  onToggleManualTest,
  onResetTester,
}: KeyboardViewProps) {
  const webHidSupported = LyraTransport.isSupported();
  const [activeTab, setActiveTab] = useState<LyraTab>('lighting');
  const [showSaved, setShowSaved] = useState(false);

  useEffect(() => {
    if (ledToastSeq === 0) return;
    setShowSaved(true);
    const timer = setTimeout(() => setShowSaved(false), 2400);
    return () => clearTimeout(timer);
  }, [ledToastSeq]);

  const isOffMode = ledEffect.mode === 0;
  const activeModeObj = LYRA_LED_MODES.find((m) => m.value === ledEffect.mode);
  const activeModeName =
    ledEffect.mode === 16
      ? lang === 'tr'
        ? 'Özel RGB'
        : 'Custom RGB'
      : activeModeObj
        ? lang === 'tr'
          ? activeModeObj.tr
          : activeModeObj.en
        : '';

  return (
    <>
      <header className="workspace-header">
        <div className="header-left">
          <h1 className="page-title">{productName}</h1>
          <div className="badge-group">
            <span className="hw-badge">
              <span className={`dot-sm ${connected ? 'connected' : 'muted'}`} />
              {connected ? t.lyra.connectedBadge : t.lyra.disconnectedBadge}
            </span>
            <span className="hw-badge mono tabular-nums">{t.lyra.layoutBadge}</span>
            {connected && deviceInfo?.firmware && (
              <span className="hw-badge mono tabular-nums">FW {deviceInfo.firmware}</span>
            )}
          </div>
        </div>

        <div className="header-actions">
          {connected ? (
            <>
              <button
                type="button"
                className="btn"
                disabled={savingLed || savingCustom}
                onClick={() => void onRefreshInfo()}
              >
                <RefreshCw size={14} />
                {t.refresh}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void onDisconnect()}
              >
                {t.lyra.disconnectBtn}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              disabled={!webHidSupported}
              onClick={() => void onConnect()}
            >
              {t.lyra.connectBtn}
            </button>
          )}
        </div>
      </header>

      {/* Apple/Keychron-style Sub-tabs */}
      <nav className="subtab-bar" aria-label={productName}>
        <button
          type="button"
          className={`subtab-btn ${activeTab === 'lighting' ? 'active' : ''}`}
          onClick={() => setActiveTab('lighting')}
        >
          <Sparkles size={14} />
          {t.lyra.tabs.lighting}
        </button>
        <button
          type="button"
          className={`subtab-btn ${activeTab === 'customRgb' ? 'active' : ''}`}
          onClick={() => setActiveTab('customRgb')}
        >
          <Palette size={14} />
          {t.lyra.tabs.customRgb}
        </button>
        <button
          type="button"
          className={`subtab-btn ${activeTab === 'tester' ? 'active' : ''}`}
          onClick={() => setActiveTab('tester')}
        >
          <Keyboard size={14} />
          {t.lyra.tabs.tester}
        </button>
      </nav>

      {errorMsg && (
        <div className="banner error">
          <span>
            <strong>{t.radus.errorPrefix}</strong> {errorMsg}
          </span>
        </div>
      )}

      {showSaved && (
        <div className="banner ok">
          <div className="banner-content">
            <CheckCircle2 size={17} />
            <span>{t.lyra.lighting.savedBanner}</span>
          </div>
        </div>
      )}

      {activeTab === 'lighting' && (
        <>
          {/* 16 Official RGB Modes + Color/Brightness/Speed/Direction */}
          <section className="card">
            <header className="card-header">
              <div>
                <h2 className="card-title">{t.lyra.lighting.title}</h2>
                <p className="card-subtitle">{t.lyra.lighting.subtitle}</p>
              </div>
              {connected && activeModeName && (
                <span className="hw-badge">
                  <Sparkles size={13} />
                  {activeModeName}
                </span>
              )}
            </header>

            {!connected ? (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  background: 'var(--surface)',
                  border: '1px solid var(--outline-variant)',
                  borderRadius: 10,
                  padding: 16,
                }}
              >
                <span className="muted-note">{t.lyra.lighting.connectPrompt}</span>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!webHidSupported}
                  onClick={() => void onConnect()}
                >
                  {t.lyra.connectBtn}
                </button>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <span className="stage-selector-label">{t.lyra.lighting.modeLabel}</span>
                  <div className="rgb-mode-grid">
                    {LYRA_LED_MODES.map((m) => (
                      <button
                        key={m.value}
                        type="button"
                        disabled={savingLed}
                        className={`rgb-mode-btn ${ledEffect.mode === m.value ? 'active' : ''}`}
                        onClick={() => void onApplyLedEffect({ ...ledEffect, mode: m.value })}
                      >
                        {lang === 'tr' ? m.tr : m.en}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rgb-controls-grid">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <span className="power-label">{t.lyra.lighting.colorLabel}</span>
                      <div className="rgb-swatch-row">
                        {LYRA_LED_COLORS.map((c) => (
                          <button
                            key={c.value}
                            type="button"
                            title={lang === 'tr' ? c.tr : c.en}
                            aria-label={lang === 'tr' ? c.tr : c.en}
                            disabled={savingLed || isOffMode}
                            className={`rgb-swatch ${ledEffect.color === c.value ? 'active' : ''}`}
                            style={{ background: c.css }}
                            onClick={() =>
                              void onApplyLedEffect({ ...ledEffect, color: c.value })
                            }
                          />
                        ))}
                      </div>
                    </div>

                    <div className="power-row">
                      <span className="power-label">{t.lyra.lighting.directionLabel}</span>
                      <div className="segmented">
                        <button
                          type="button"
                          className={`segmented-btn ${ledEffect.direction === 1 ? 'active' : ''}`}
                          disabled={savingLed || isOffMode}
                          onClick={() => void onApplyLedEffect({ ...ledEffect, direction: 1 })}
                        >
                          {t.lyra.lighting.dirLeft}
                        </button>
                        <button
                          type="button"
                          className={`segmented-btn ${ledEffect.direction === 0 ? 'active' : ''}`}
                          disabled={savingLed || isOffMode}
                          onClick={() => void onApplyLedEffect({ ...ledEffect, direction: 0 })}
                        >
                          {t.lyra.lighting.dirRight}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div className="power-row">
                        <label htmlFor="lyra-brightness" className="power-label">
                          {t.lyra.lighting.brightnessLabel}
                        </label>
                        <span className="polling-badge tabular-nums">
                          {Math.round((ledEffect.brightness / 4) * 100)}%
                        </span>
                      </div>
                      <input
                        id="lyra-brightness"
                        type="range"
                        className="precision-slider"
                        min={0}
                        max={4}
                        step={1}
                        value={ledEffect.brightness}
                        disabled={savingLed || isOffMode}
                        onChange={(e) =>
                          void onApplyLedEffect({
                            ...ledEffect,
                            brightness: Number(e.target.value),
                          })
                        }
                      />
                      <div className="slider-bounds">
                        <span>{t.lyra.lighting.dark}</span>
                        <span>{t.lyra.lighting.bright}</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div className="power-row">
                        <label htmlFor="lyra-speed" className="power-label">
                          {t.lyra.lighting.speedLabel}
                        </label>
                        <span className="polling-badge tabular-nums">{ledEffect.speed + 1} / 5</span>
                      </div>
                      <input
                        id="lyra-speed"
                        type="range"
                        className="precision-slider"
                        min={0}
                        max={4}
                        step={1}
                        value={ledEffect.speed}
                        disabled={savingLed || isOffMode}
                        onChange={(e) =>
                          void onApplyLedEffect({
                            ...ledEffect,
                            speed: Number(e.target.value),
                          })
                        }
                      />
                      <div className="slider-bounds">
                        <span>{t.lyra.lighting.slow}</span>
                        <span>{t.lyra.lighting.fast}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </section>

          {/* Exclusive Audio Reactive Mode */}
          <AudioReactiveCard
            connected={connected}
            currentEffect={ledEffect}
            t={t}
            onSendSilent={onSendLedSilent}
            onRestoreEffect={onApplyLedEffect}
          />
        </>
      )}

      {activeTab === 'customRgb' && (
        <LyraCustomRgbCard
          connected={connected}
          customColors={customColors}
          loading={loadingCustom}
          saving={savingCustom}
          t={t}
          onConnect={onConnect}
          onLoadFromKb={onLoadCustomColors}
          onApply={onApplyCustomColors}
        />
      )}

      {activeTab === 'tester' && (
        <>
          <section className="card">
            <header className="card-header">
              <div>
                <h2 className="card-title">{t.lyra.testerTitle}</h2>
                <p className="card-subtitle">{t.lyra.testerSubtitle}</p>
              </div>

              <div className="kb-stats">
                <div className="nkro-chip tabular-nums">
                  <span style={{ color: 'var(--on-surface-variant)' }}>{t.lyra.nkroLabel}</span>
                  <strong>
                    {activeCodes.size} / {peakNkro}
                  </strong>
                </div>
                <div className="nkro-chip tabular-nums">
                  <span style={{ color: 'var(--on-surface-variant)' }}>{t.lyra.testedLabel}</span>
                  <strong>
                    {testedCodes.size} / {LYRA_TOTAL_KEYS}
                  </strong>
                </div>
                {lastKeyLabel && (
                  <div className="nkro-chip tabular-nums">
                    <span style={{ color: 'var(--on-surface-variant)' }}>{t.lyra.lastKeyLabel}</span>
                    <strong>
                      {lastKeyLabel}
                      {lastPressMs !== null ? ` · ${lastPressMs} ms` : ''}
                    </strong>
                  </div>
                )}
                <button type="button" className="btn btn-secondary" onClick={onResetTester}>
                  <RotateCcw size={14} />
                  {t.lyra.resetBtn}
                </button>
              </div>
            </header>

            <div className="kb-housing">
              <div className="kb-grid">
                {LYRA_ROWS.map((row, rowIdx) => (
                  <div key={rowIdx} className="kb-row">
                    {row.map((keyDef) => {
                      const isActive = activeCodes.has(keyDef.code);
                      const isTested = testedCodes.has(keyDef.code);
                      const cls = [
                        'keycap',
                        isTested ? 'is-tested' : '',
                        isActive ? 'is-active' : '',
                      ]
                        .filter(Boolean)
                        .join(' ');

                      return (
                        <button
                          key={keyDef.code}
                          type="button"
                          className={cls}
                          style={{ gridColumn: `span ${keyDef.span} / span ${keyDef.span}` }}
                          onClick={() => onToggleManualTest(keyDef.code)}
                        >
                          {keyDef.label}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="card">
            <header className="card-header">
              <div>
                <h2 className="card-title">{t.lyra.guideTitle}</h2>
                <p className="card-subtitle">
                  {connected ? t.lyra.connectionReadySub : t.lyra.connectionIdleSub}
                </p>
              </div>
              <span className="hw-badge">
                <span className={`dot-sm ${connected ? 'connected' : 'muted'}`} />
                {connected ? t.lyra.connectedBadge : t.lyra.disconnectedBadge}
              </span>
            </header>

            <div className="fn-grid">
              {LYRA_FN_SHORTCUTS.map((item) => (
                <div key={item.combo} className="fn-item">
                  <span className="fn-combo">{item.combo}</span>
                  <span className="fn-desc">{lang === 'tr' ? item.tr : item.en}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </>
  );
}
