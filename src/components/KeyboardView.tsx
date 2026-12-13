import { RotateCcw } from 'lucide-react';
import type { Lang, Translations } from '../i18n/translations';
import { LYRA_FN_SHORTCUTS, LYRA_ROWS, LYRA_TOTAL_KEYS } from '../keyboard/lyraLayout';
import { LyraTransport } from '../keyboard/lyraTransport';

interface KeyboardViewProps {
  connected: boolean;
  productName: string;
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
  onToggleManualTest: (code: string) => void;
  onResetTester: () => void;
}

export function KeyboardView({
  connected,
  productName,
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
  onToggleManualTest,
  onResetTester,
}: KeyboardViewProps) {
  const webHidSupported = LyraTransport.isSupported();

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
          </div>
        </div>

        <div className="header-actions">
          {connected ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void onDisconnect()}
            >
              {t.lyra.disconnectBtn}
            </button>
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

      {errorMsg && (
        <div className="banner error">
          <span>
            <strong>{t.radus.errorPrefix}</strong> {errorMsg}
          </span>
        </div>
      )}

      {/* 62-Key Visual Diagram & Live Key Tester */}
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

      {/* Consumer Connection Status & Built-in FN Shortcuts Guide */}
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
  );
}
