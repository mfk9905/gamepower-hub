import { Mic, MonitorSpeaker, Square } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Translations } from '../i18n/translations';
import type { LyraLedEffect } from '../keyboard/lyraProtocol';

interface AudioReactiveCardProps {
  connected: boolean;
  currentEffect: LyraLedEffect;
  t: Translations;
  onSendSilent: (effect: LyraLedEffect) => Promise<void>;
  onRestoreEffect: (effect: LyraLedEffect) => Promise<void>;
}

type AudioSourceType = 'mic' | 'tab';
type ReactiveMode = 'brightness' | 'color';

export function AudioReactiveCard({
  connected,
  currentEffect,
  t,
  onSendSilent,
  onRestoreEffect,
}: AudioReactiveCardProps) {
  const [running, setRunning] = useState(false);
  const [source, setSource] = useState<AudioSourceType>('mic');
  const [reactiveMode, setReactiveMode] = useState<ReactiveMode>('brightness');
  const [sensitivity, setSensitivity] = useState(1.6);
  const [levelPct, setLevelPct] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const savedEffectRef = useRef<LyraLedEffect>(currentEffect);
  const lastSentRef = useRef<{ b: number; c: number }>({ b: -1, c: -1 });
  const sensitivityRef = useRef(sensitivity);
  const reactiveModeRef = useRef(reactiveMode);

  useEffect(() => {
    sensitivityRef.current = sensitivity;
  }, [sensitivity]);

  useEffect(() => {
    reactiveModeRef.current = reactiveMode;
  }, [reactiveMode]);

  const stopReactive = useCallback(
    async (restore = true) => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
      if (audioCtxRef.current) {
        try {
          await audioCtxRef.current.close();
        } catch {
          // Ignore close errors
        }
        audioCtxRef.current = null;
      }
      setRunning(false);
      setLevelPct(0);
      if (restore && connected) {
        await onRestoreEffect(savedEffectRef.current);
      }
    },
    [connected, onRestoreEffect]
  );

  useEffect(() => {
    if (!connected && running) {
      void stopReactive(false);
    }
  }, [connected, running, stopReactive]);

  useEffect(() => {
    return () => {
      void stopReactive(false);
    };
  }, [stopReactive]);

  const startReactive = async () => {
    if (!connected) return;
    setErrorMsg(null);
    savedEffectRef.current = { ...currentEffect };
    lastSentRef.current = { b: -1, c: -1 };

    try {
      let stream: MediaStream;
      if (source === 'mic') {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } else {
        stream = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true });
        // Stop video tracks if browser included them; keep audio tracks running
        stream.getVideoTracks().forEach((vt) => vt.stop());
        if (stream.getAudioTracks().length === 0) {
          stream.getTracks().forEach((tr) => tr.stop());
          setErrorMsg(t.lyra.audio.unsupportedHint);
          return;
        }
      }

      const ctx = new AudioContext();
      const srcNode = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      srcNode.connect(analyser);

      streamRef.current = stream;
      audioCtxRef.current = ctx;
      setRunning(true);

      const bins = new Uint8Array(analyser.frequencyBinCount);
      let beatIdx = 0;

      timerRef.current = setInterval(() => {
        analyser.getByteFrequencyData(bins);
        // Focus on bass + mid energy (bins 1..32)
        let sum = 0;
        const count = Math.min(32, bins.length);
        for (let i = 1; i < count; i++) {
          sum += bins[i];
        }
        const avg = sum / Math.max(1, count - 1);
        const scaled = Math.min(1, (avg / 140) * sensitivityRef.current);
        setLevelPct(Math.round(scaled * 100));

        const nextBrightness = Math.min(4, Math.max(0, Math.round(scaled * 4)));
        let nextColor = savedEffectRef.current.color;
        if (reactiveModeRef.current === 'color') {
          if (scaled > 0.65) {
            beatIdx = (beatIdx + 1) % 7;
          }
          nextColor = beatIdx;
        }

        if (
          lastSentRef.current.b !== nextBrightness ||
          lastSentRef.current.c !== nextColor
        ) {
          lastSentRef.current = { b: nextBrightness, c: nextColor };
          void onSendSilent({
            mode: 1, // Ever Bright responds instantaneously to brightness + color changes
            direction: savedEffectRef.current.direction,
            brightness: nextBrightness,
            speed: savedEffectRef.current.speed,
            color: nextColor,
          });
        }
      }, 95);
    } catch {
      setErrorMsg(t.lyra.audio.unsupportedHint);
      await stopReactive(false);
    }
  };

  return (
    <section className="card">
      <header className="card-header">
        <div>
          <h2 className="card-title">{t.lyra.audio.title}</h2>
          <p className="card-subtitle">{t.lyra.audio.subtitle}</p>
        </div>
        {running && (
          <span className="hw-badge" style={{ color: 'var(--connected)' }}>
            <span className="dot-sm connected" />
            {t.lyra.audio.activeBadge}
          </span>
        )}
      </header>

      {errorMsg && (
        <div className="banner warn">
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="rgb-controls-grid" style={{ borderTop: 'none', paddingTop: 0 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="power-row">
            <span className="power-label">{t.lyra.audio.sourceLabel}</span>
            <div className="segmented">
              <button
                type="button"
                className={`segmented-btn ${source === 'mic' ? 'active' : ''}`}
                disabled={running || !connected}
                onClick={() => setSource('mic')}
              >
                <Mic size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                {t.lyra.audio.sourceMic}
              </button>
              <button
                type="button"
                className={`segmented-btn ${source === 'tab' ? 'active' : ''}`}
                disabled={running || !connected}
                onClick={() => setSource('tab')}
              >
                <MonitorSpeaker size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                {t.lyra.audio.sourceTab}
              </button>
            </div>
          </div>

          <div className="power-row">
            <span className="power-label">{t.lyra.audio.modeLabel}</span>
            <div className="segmented">
              <button
                type="button"
                className={`segmented-btn ${reactiveMode === 'brightness' ? 'active' : ''}`}
                disabled={!connected}
                onClick={() => setReactiveMode('brightness')}
              >
                {t.lyra.audio.modeBrightness}
              </button>
              <button
                type="button"
                className={`segmented-btn ${reactiveMode === 'color' ? 'active' : ''}`}
                disabled={!connected}
                onClick={() => setReactiveMode('color')}
              >
                {t.lyra.audio.modeColor}
              </button>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="power-row">
              <label htmlFor="audio-sens" className="power-label">
                {t.lyra.audio.sensitivityLabel}
              </label>
              <span className="polling-badge tabular-nums">{sensitivity.toFixed(1)}x</span>
            </div>
            <input
              id="audio-sens"
              type="range"
              className="precision-slider"
              min={0.5}
              max={3}
              step={0.1}
              value={sensitivity}
              disabled={!connected}
              onChange={(e) => setSensitivity(Number(e.target.value))}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="power-row">
              <span className="power-label">{t.lyra.audio.levelLabel}</span>
              <span className="polling-badge tabular-nums">{levelPct}%</span>
            </div>
            <div className="audio-meter-track">
              <div className="audio-meter-fill" style={{ width: `${levelPct}%` }} />
            </div>
          </div>
        </div>
      </div>

      <footer className="card-footer">
        <span className="status-note">
          {!connected ? t.lyra.lighting.connectPrompt : ''}
        </span>
        {running ? (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void stopReactive(true)}
          >
            <Square size={13} />
            {t.lyra.audio.stopBtn}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            disabled={!connected}
            onClick={() => void startReactive()}
          >
            {t.lyra.audio.startBtn}
          </button>
        )}
      </footer>
    </section>
  );
}
