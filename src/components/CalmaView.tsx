import React, { useEffect, useState } from 'react';
import { Check, Pause, Play, RotateCcw, ShieldCheck, Wind } from 'lucide-react';
import type { DailyRecord } from '../types';

interface CalmaViewProps {
  todayRecord: DailyRecord;
  autoStartBreathing?: boolean;
  onRecordScrollImpulsePaused: () => void;
  onRecordFocusMinutes: (minutes: number) => void;
}

const FOCUS_PRESETS = [
  { label: 'Oración / Silencio', minutes: 10 },
  { label: 'Lectura serena', minutes: 20 },
  { label: 'Enfoque profundo', minutes: 25 },
  { label: 'Ejercicio / Movimiento', minutes: 30 },
];

function playGentleChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.8);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.85);
  } catch {
    // Audio optional if browser blocks autoplay
  }
}

export const CalmaView: React.FC<CalmaViewProps> = ({
  todayRecord,
  autoStartBreathing = false,
  onRecordScrollImpulsePaused,
  onRecordFocusMinutes,
}) => {
  // Breathing Anti-Scroll exercise state
  const [breathingActive, setBreathingActive] = useState(autoStartBreathing);
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [impulseLoggedFeedback, setImpulseLoggedFeedback] = useState(false);

  // Focus timer state
  const [selectedMinutes, setSelectedMinutes] = useState(20);
  const [secondsLeft, setSecondsLeft] = useState(20 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (autoStartBreathing) {
      setBreathingActive(true);
    }
  }, [autoStartBreathing]);

  useEffect(() => {
    if (!breathingActive) return;
    let mounted = true;

    const runCycle = () => {
      if (!mounted) return;
      setBreathPhase('inhale');
      setTimeout(() => {
        if (!mounted) return;
        setBreathPhase('hold');
      }, 4000);
      setTimeout(() => {
        if (!mounted) return;
        setBreathPhase('exhale');
      }, 8000);
    };

    runCycle();
    const interval = setInterval(runCycle, 14000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [breathingActive]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playGentleChime();
          onRecordFocusMinutes(selectedMinutes);
          return selectedMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, selectedMinutes, onRecordFocusMinutes]);

  const selectPreset = (mins: number) => {
    setTimerRunning(false);
    setSelectedMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const handleImpulseVictory = () => {
    onRecordScrollImpulsePaused();
    setBreathingActive(false);
    setImpulseLoggedFeedback(true);
    setTimeout(() => setImpulseLoggedFeedback(false), 3000);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const totalSeconds = selectedMinutes * 60;
  const progressRatio = 1 - secondsLeft / Math.max(1, totalSeconds);
  const circumference = 2 * Math.PI * 76;
  const dashOffset = circumference * (1 - progressRatio);

  return (
    <>
      {/* Módulo Pausa Consciente Anti-Scroll */}
      <section className="nordic-card" aria-label="Pausa consciente anti-scroll">
        <div className="section-header" style={{ alignItems: 'center' }}>
          <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <Wind size={17} color="var(--slate)" />
            Escudo anti-scroll
          </h2>
          <span className="quiet-badge lichen tabular" style={{ whiteSpace: 'nowrap' }}>
            {todayRecord.scrollImpulsesPaused} vencidos hoy
          </span>
        </div>

        <p
          style={{
            margin: '0 0 12px',
            fontSize: '0.82rem',
            color: 'var(--ink-secondary)',
            lineHeight: 1.45,
          }}
        >
          El deseo de abrir redes suele durar menos de 60 segundos. Respirá lento y elegí con intención qué hacer con tu atención.
        </p>

        {breathingActive ? (
          <div className="breath-stage">
            <div className={`breath-orb ${breathPhase}`}>
              <span
                style={{
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  color: 'var(--ink-charcoal)',
                }}
              >
                {breathPhase === 'inhale'
                  ? 'Inhalá suave...'
                  : breathPhase === 'hold'
                  ? 'Sostené...'
                  : 'Soltá despacio...'}
              </span>
              <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginTop: '2px' }}>
                {breathPhase === 'inhale' ? '4 seg' : breathPhase === 'hold' ? '4 seg' : '6 seg'}
              </span>
            </div>

            <div
              className="sand-banner"
              style={{ width: '100%', fontSize: '0.8rem', color: 'var(--ink-secondary)' }}
            >
              <strong style={{ color: 'var(--ink-charcoal)' }}>Alternativas reales ahora mismo:</strong>
              <ul style={{ margin: '6px 0 0', paddingLeft: '18px', lineHeight: 1.55 }}>
                <li>Leer 3 páginas de tu libro actual</li>
                <li>Elevar una oración breve de gratitud</li>
                <li>Levantarte, tomar agua y descansar la vista</li>
              </ul>
            </div>

            <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
              <button
                id="btn-confirm-impulse-won"
                type="button"
                onClick={handleImpulseVictory}
                className="btn-primary"
                style={{ flex: 1 }}
              >
                <ShieldCheck size={16} />
                Elegí no scrollear (+1)
              </button>
              <button
                type="button"
                onClick={() => setBreathingActive(false)}
                className="btn-soft"
              >
                Detener
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <button
              id="btn-start-breathing"
              type="button"
              onClick={() => setBreathingActive(true)}
              className="btn-slate-tint"
            >
              <Wind size={15} />
              Pausa 30 seg
            </button>
            <button
              id="btn-quick-log-impulse"
              type="button"
              onClick={handleImpulseVictory}
              className="btn-soft"
            >
              <Check size={15} />
              Vencí impulso
            </button>
          </div>
        )}

        {impulseLoggedFeedback && (
          <div
            style={{
              marginTop: '10px',
              fontSize: '0.8rem',
              fontWeight: 600,
              color: 'var(--lichen)',
              textAlign: 'center',
            }}
          >
            Bien hecho. Cada pequeña victoria fortalece tu dominio propio.
          </div>
        )}
      </section>

      {/* Temporizador de Enfoque Silencioso */}
      <section className="nordic-card" aria-label="Temporizador de enfoque">
        <div className="section-header">
          <h2 className="section-title">Temporizador sin ruido</h2>
          <span className="section-meta">{todayRecord.focusMinutes} min enfocados hoy</span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '8px',
            marginBottom: '16px',
          }}
        >
          {FOCUS_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => selectPreset(preset.minutes)}
              className={
                selectedMinutes === preset.minutes ? 'btn-slate-tint' : 'btn-soft'
              }
              style={{
                justifyContent: 'space-between',
                padding: '9px 11px',
                fontSize: '0.78rem',
              }}
            >
              <span>{preset.label}</span>
              <span className="tabular" style={{ opacity: 0.8 }}>
                {preset.minutes}m
              </span>
            </button>
          ))}
        </div>

        {/* Anillo Minimalista Nórdico */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '8px 0 14px',
          }}
        >
          <div style={{ position: 'relative', width: '176px', height: '176px' }}>
            <svg width="176" height="176" viewBox="0 0 176 176">
              <circle
                cx="88"
                cy="88"
                r="76"
                fill="none"
                stroke="var(--bg-sand)"
                strokeWidth="8"
              />
              <circle
                cx="88"
                cy="88"
                r="76"
                fill="none"
                stroke="var(--slate)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 88 88)"
                style={{ transition: 'stroke-dashoffset 0.5s linear' }}
              />
            </svg>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span
                className="tabular"
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '2.25rem',
                  fontWeight: 500,
                  color: 'var(--ink-charcoal)',
                  letterSpacing: '-0.02em',
                }}
              >
                {mm}:{ss}
              </span>
              <span style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                {timerRunning ? 'En silencio y foco' : 'Listo para empezar'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '14px' }}>
            <button
              id="btn-toggle-focus-timer"
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="btn-primary"
              style={{ minWidth: '140px' }}
            >
              {timerRunning ? <Pause size={16} /> : <Play size={16} />}
              {timerRunning ? 'Pausar' : 'Iniciar bloque'}
            </button>
            <button
              id="btn-reset-focus-timer"
              type="button"
              aria-label="Reiniciar temporizador"
              onClick={() => {
                setTimerRunning(false);
                setSecondsLeft(selectedMinutes * 60);
              }}
              className="btn-soft"
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </div>
      </section>
    </>
  );
};
