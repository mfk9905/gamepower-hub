import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Translations } from '../i18n/translations';

interface MouseLabViewProps {
  t: Translations;
}

export function MouseLabView({ t }: MouseLabViewProps) {
  const hzPadRef = useRef<HTMLDivElement | null>(null);
  const timestampsRef = useRef<number[]>([]);
  const lastClickTimeRef = useRef<Record<number, number>>({});

  const [liveHz, setLiveHz] = useState(0);
  const [peakHz, setPeakHz] = useState(0);
  const [avgMs, setAvgMs] = useState(0);
  const [hzHistory, setHzHistory] = useState<number[]>([]);

  const [totalClicks, setTotalClicks] = useState(0);
  const [minGapMs, setMinGapMs] = useState<number | null>(null);
  const [bounceCount, setBounceCount] = useState(0);

  useEffect(() => {
    const el = hzPadRef.current;
    if (!el) return;

    const recordTimes = (times: number[]) => {
      const list = timestampsRef.current;
      for (const ts of times) {
        list.push(ts);
      }
      const cutoff = performance.now() - 500;
      while (list.length > 0 && list[0] < cutoff) {
        list.shift();
      }
      if (list.length >= 2) {
        const span = list[list.length - 1] - list[0];
        if (span > 25) {
          const hz = Math.min(8000, Math.round(((list.length - 1) / span) * 1000));
          setLiveHz(hz);
          setPeakHz((p) => Math.max(p, hz));
          setAvgMs(Number((1000 / Math.max(1, hz)).toFixed(2)));
          setHzHistory((prev) => {
            const next = [...prev, hz];
            return next.length > 28 ? next.slice(next.length - 28) : next;
          });
        }
      }
    };

    const handleRaw = (e: Event) => {
      const pe = e as PointerEvent;
      if (typeof pe.getCoalescedEvents === 'function') {
        const coalesced = pe.getCoalescedEvents();
        if (coalesced.length > 0) {
          recordTimes(coalesced.map((c) => c.timeStamp));
          return;
        }
      }
      recordTimes([pe.timeStamp]);
    };

    const eventName = 'onpointerrawupdate' in window ? 'pointerrawupdate' : 'pointermove';
    el.addEventListener(eventName, handleRaw);
    return () => el.removeEventListener(eventName, handleRaw);
  }, []);

  const resetHz = () => {
    timestampsRef.current = [];
    setLiveHz(0);
    setPeakHz(0);
    setAvgMs(0);
    setHzHistory([]);
  };

  const handleLabMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    const now = performance.now();
    const prev = lastClickTimeRef.current[e.button];
    lastClickTimeRef.current[e.button] = now;
    setTotalClicks((c) => c + 1);

    if (prev !== undefined) {
      const gap = Math.round(now - prev);
      setMinGapMs((m) => (m === null ? gap : Math.min(m, gap)));
      if (gap < 80) {
        setBounceCount((b) => b + 1);
      }
    }
  };

  const resetClicks = () => {
    lastClickTimeRef.current = {};
    setTotalClicks(0);
    setMinGapMs(null);
    setBounceCount(0);
  };

  const maxBar = Math.max(1000, peakHz, ...hzHistory);

  return (
    <div className="lab-grid">
      {/* Live Polling Rate Meter */}
      <section className="card">
        <header className="card-header">
          <div>
            <h2 className="card-title">{t.lab.hzTitle}</h2>
            <p className="card-subtitle">{t.lab.hzSubtitle}</p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={resetHz}>
            <RotateCcw size={13} />
            {t.lab.reset}
          </button>
        </header>

        <div className="lab-metric-row tabular-nums">
          <div className="lab-metric-box">
            <span className="lab-metric-label">{t.lab.liveHz}</span>
            <span className="lab-metric-val">{liveHz} Hz</span>
          </div>
          <div className="lab-metric-box">
            <span className="lab-metric-label">{t.lab.peakHz}</span>
            <span className="lab-metric-val" style={{ color: 'var(--connected)' }}>
              {peakHz} Hz
            </span>
          </div>
          <div className="lab-metric-box">
            <span className="lab-metric-label">{t.lab.avgMs}</span>
            <span className="lab-metric-val">{avgMs > 0 ? `${avgMs} ms` : '—'}</span>
          </div>
        </div>

        <div className="hz-bars" aria-hidden="true">
          {hzHistory.map((hz, i) => (
            <div
              key={i}
              className="hz-bar"
              style={{ height: `${Math.max(10, Math.round((hz / maxBar) * 100))}%` }}
            />
          ))}
        </div>

        <div ref={hzPadRef} className="lab-pad">
          <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--on-surface-variant)' }}>
            {t.lab.hzPadHint}
          </span>
        </div>
      </section>

      {/* Switch & Double-Click Tester */}
      <section className="card">
        <header className="card-header">
          <div>
            <h2 className="card-title">{t.lab.dblTitle}</h2>
            <p className="card-subtitle">{t.lab.dblSubtitle}</p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={resetClicks}>
            <RotateCcw size={13} />
            {t.lab.reset}
          </button>
        </header>

        <div className="lab-metric-row tabular-nums">
          <div className="lab-metric-box">
            <span className="lab-metric-label">{t.lab.totalClicks}</span>
            <span className="lab-metric-val">{totalClicks}</span>
          </div>
          <div className="lab-metric-box">
            <span className="lab-metric-label">{t.lab.minInterval}</span>
            <span className="lab-metric-val">{minGapMs !== null ? `${minGapMs} ms` : '—'}</span>
          </div>
          <div className="lab-metric-box">
            <span className="lab-metric-label">{t.lab.bounceCount}</span>
            <span
              className="lab-metric-val"
              style={{ color: bounceCount > 0 ? 'var(--error)' : 'var(--connected)' }}
            >
              {bounceCount}
            </span>
          </div>
        </div>

        {bounceCount > 0 && (
          <div className="banner warn">
            <div className="banner-content">
              <AlertTriangle size={16} />
              <span>{t.lab.bounceWarning}</span>
            </div>
          </div>
        )}

        <div
          className="lab-pad"
          onMouseDown={handleLabMouseDown}
          onContextMenu={(e) => e.preventDefault()}
        >
          <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--on-surface-variant)' }}>
            {t.lab.dblPadHint}
          </span>
        </div>
      </section>
    </div>
  );
}
