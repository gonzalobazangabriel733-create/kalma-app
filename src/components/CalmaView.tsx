import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Lock,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Unlock,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import type {
  AmbientSoundKey,
  DailyRecord,
  IfThenRule,
  ScrollTriggerKey,
} from '../types';
import { SCROLL_TRIGGER_LABELS } from '../store';
import { AMBIENT_SOUND_LABELS, ambientAudio } from '../utils/ambientAudio';
import { kalmaNative } from '../native/kalmaNative';

interface CalmaViewProps {
  todayRecord: DailyRecord;
  blockedApps: string[];
  ifThenRules: IfThenRule[];
  autoStartBreathing?: boolean;
  onRecordScrollImpulsePaused: (trigger?: ScrollTriggerKey) => void;
  onRecordFocusMinutes: (minutes: number) => void;
  onRecordBlockedMinutes: (minutes: number) => void;
  onAddBlockedApp: (appName: string) => void;
  onRemoveBlockedApp: (appName: string) => void;
  onAddIfThenRule: (ifTrigger: string, thenAction: string) => void;
  onEditIfThenRule: (
    ruleId: string,
    ifTrigger: string,
    thenAction: string
  ) => void;
  onDeleteIfThenRule: (ruleId: string) => void;
}

const BLOCK_DURATIONS = [15, 30, 60, 90];

const FOCUS_PRESETS = [
  { label: 'Oración / Silencio', minutes: 10 },
  { label: 'Lectura serena', minutes: 20 },
  { label: 'Enfoque profundo', minutes: 25 },
  { label: 'Ejercicio / Movimiento', minutes: 30 },
];

const SOUND_KEYS: AmbientSoundKey[] = ['none', 'rain', 'brown', 'wind'];

function playGentleChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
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
    // Optional audio
  }
}

export const CalmaView: React.FC<CalmaViewProps> = ({
  todayRecord,
  blockedApps,
  ifThenRules,
  autoStartBreathing = false,
  onRecordScrollImpulsePaused,
  onRecordFocusMinutes,
  onRecordBlockedMinutes,
  onAddBlockedApp,
  onRemoveBlockedApp,
  onAddIfThenRule,
  onEditIfThenRule,
  onDeleteIfThenRule,
}) => {
  const isNative = kalmaNative.isNative();

  // Native Android Accessibility Blocker status
  const [nativeAccessibilityEnabled, setNativeAccessibilityEnabled] =
    useState(false);
  const [nativeInterceptions, setNativeInterceptions] = useState(0);

  // Temporary App Blocker (Focus Black AMOLED) state
  const [selectedApps, setSelectedApps] = useState<string[]>(() =>
    blockedApps.slice(0, 2)
  );
  const [blockDurationMin, setBlockDurationMin] = useState(30);
  const [lockActive, setLockActive] = useState(false);
  const [lockSecondsLeft, setLockSecondsLeft] = useState(30 * 60);
  const [showAddAppInput, setShowAddAppInput] = useState(false);
  const [editAppsMode, setEditAppsMode] = useState(false);
  const [customAppName, setCustomAppName] = useState('');
  const [showSamsungTip, setShowSamsungTip] = useState(false);

  // Offline Ambient Soundscape state
  const [ambientSound, setAmbientSound] = useState<AmbientSoundKey>(() =>
    ambientAudio.getCurrent()
  );
  const [soundVolume, setSoundVolume] = useState(0.4);

  // 3.5-second press-and-hold friction to unlock early
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimerRef = useRef<number | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  // Breathing Anti-Scroll exercise + emotional trigger state
  const [breathingActive, setBreathingActive] = useState(autoStartBreathing);
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold' | 'exhale'>(
    'inhale'
  );
  const [selectedTrigger, setSelectedTrigger] =
    useState<ScrollTriggerKey>('inercia');
  const [impulseLoggedFeedback, setImpulseLoggedFeedback] = useState(false);

  // If-Then rules form & inline edit state
  const [showAddRule, setShowAddRule] = useState(false);
  const [newIfTrigger, setNewIfTrigger] = useState('');
  const [newThenAction, setNewThenAction] = useState('');
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [editRuleIf, setEditRuleIf] = useState('');
  const [editRuleThen, setEditRuleThen] = useState('');

  // Silent Focus Timer state
  const [selectedMinutes, setSelectedMinutes] = useState(20);
  const [secondsLeft, setSecondsLeft] = useState(20 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Sync native Android Accessibility & active OS blocker status
  useEffect(() => {
    if (!isNative) return;
    const syncNative = async () => {
      const perms = await kalmaNative.getPermissionStatus();
      setNativeAccessibilityEnabled(perms.accessibilityBlocker);
      const bState = await kalmaNative.getBlockerState();
      if (bState) {
        setNativeInterceptions(bState.interceptionCount);
        if (bState.active && bState.remainingMs > 1000) {
          setLockSecondsLeft(Math.ceil(bState.remainingMs / 1000));
          setLockActive(true);
        }
      }
    };
    void syncNative();
    const onVis = () => {
      if (document.visibilityState === 'visible') void syncNative();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [isNative]);

  useEffect(() => {
    if (autoStartBreathing) {
      setBreathingActive(true);
    }
  }, [autoStartBreathing]);

  // Breathing loop (4-4-6)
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

  // Focus Lock AMOLED countdown
  useEffect(() => {
    if (!lockActive) return;
    void kalmaNative.setSystemBarTheme(true, true);
    const id = window.setInterval(() => {
      setLockSecondsLeft((prev) => {
        if (prev <= 1) {
          setLockActive(false);
          playGentleChime();
          ambientAudio.stop();
          setAmbientSound('none');
          void kalmaNative.stopAppBlocker();
          onRecordBlockedMinutes(blockDurationMin);
          if (document.fullscreenElement) {
            document.exitFullscreen?.().catch(() => {});
          }
          if (wakeLockRef.current) {
            wakeLockRef.current.release().catch(() => {});
            wakeLockRef.current = null;
          }
          return blockDurationMin * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [lockActive, blockDurationMin, onRecordBlockedMinutes]);

  // Standard silent focus timer
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playGentleChime();
          ambientAudio.stop();
          setAmbientSound('none');
          onRecordFocusMinutes(selectedMinutes);
          return selectedMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, selectedMinutes, onRecordFocusMinutes]);

  const handleSelectAmbientSound = (sound: AmbientSoundKey) => {
    setAmbientSound(sound);
    ambientAudio.play(sound, soundVolume);
  };

  const handleVolumeChange = (val: number) => {
    setSoundVolume(val);
    ambientAudio.setVolume(val);
  };

  const toggleAppSelection = (app: string) => {
    setSelectedApps((prev) =>
      prev.includes(app) ? prev.filter((a) => a !== app) : [...prev, app]
    );
  };

  const handleCreateCustomApp = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customAppName.trim();
    if (!trimmed) return;
    onAddBlockedApp(trimmed);
    if (!selectedApps.includes(trimmed)) {
      setSelectedApps((prev) => [...prev, trimmed]);
    }
    setCustomAppName('');
    setShowAddAppInput(false);
  };

  const startFocusBlackLock = async () => {
    const apps = selectedApps.length > 0 ? selectedApps : ['Instagram'];
    setSelectedApps(apps);
    setLockSecondsLeft(blockDurationMin * 60);
    setLockActive(true);
    setHoldProgress(0);
    void kalmaNative.vibrate(15);

    if (isNative) {
      await kalmaNative.startAppBlocker(blockDurationMin, apps);
    }

    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Optional fullscreen
    }

    if ('wakeLock' in navigator) {
      try {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
      } catch {
        // Optional wakeLock
      }
    }
  };

  const stopFocusBlackLockEarly = () => {
    const elapsedMin = Math.floor(
      (blockDurationMin * 60 - lockSecondsLeft) / 60
    );
    if (elapsedMin >= 1) {
      onRecordBlockedMinutes(elapsedMin);
    }
    setLockActive(false);
    setHoldProgress(0);
    ambientAudio.stop();
    setAmbientSound('none');
    void kalmaNative.stopAppBlocker();
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
  };

  const handleHoldStart = () => {
    if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
    const start = performance.now();
    const HOLD_DURATION_MS = 3500;
    holdTimerRef.current = window.setInterval(() => {
      const ratio = Math.min(
        1,
        (performance.now() - start) / HOLD_DURATION_MS
      );
      setHoldProgress(ratio);
      if (ratio >= 1) {
        if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
        holdTimerRef.current = null;
        void kalmaNative.vibrate(25);
        stopFocusBlackLockEarly();
      }
    }, 50);
  };

  const handleHoldCancel = () => {
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldProgress(0);
  };

  const handleImpulseVictory = () => {
    void kalmaNative.vibrate(12);
    onRecordScrollImpulsePaused(selectedTrigger);
    setBreathingActive(false);
    setImpulseLoggedFeedback(true);
    setTimeout(() => setImpulseLoggedFeedback(false), 3000);
  };

  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIfTrigger.trim() || !newThenAction.trim()) return;
    onAddIfThenRule(newIfTrigger.trim(), newThenAction.trim());
    setNewIfTrigger('');
    setNewThenAction('');
    setShowAddRule(false);
  };

  const selectPreset = (mins: number) => {
    setTimerRunning(false);
    setSelectedMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  // Timer formatting
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const totalSeconds = selectedMinutes * 60;
  const progressRatio = 1 - secondsLeft / Math.max(1, totalSeconds);
  const circumference = 2 * Math.PI * 76;
  const dashOffset = circumference * (1 - progressRatio);

  // Lock formatting
  const lockMM = String(Math.floor(lockSecondsLeft / 60)).padStart(2, '0');
  const lockSS = String(lockSecondsLeft % 60).padStart(2, '0');
  const lockProgressPct = Math.min(
    100,
    Math.round(
      ((blockDurationMin * 60 - lockSecondsLeft) /
        Math.max(1, blockDurationMin * 60)) *
        100
    )
  );

  return (
    <>
      {/* 1. BLOQUEADOR TEMPORAL ANTI-REDES EN TONOS NEGROS DE FOCO (AMOLED) */}
      <section
        className="focus-black-card"
        aria-label="Bloqueo temporal de redes en negro de foco"
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            marginBottom: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Lock size={16} color="#F0EEE9" />
            <h2
              style={{
                margin: 0,
                fontSize: '0.96rem',
                fontWeight: 600,
                color: '#F0EEE9',
                whiteSpace: 'nowrap',
              }}
            >
              Bloqueo Negro de Foco
            </h2>
          </div>
          <span
            className="tabular"
            style={{
              fontSize: '0.73rem',
              padding: '3px 9px',
              borderRadius: '999px',
              backgroundColor: '#191D22',
              border: '1px solid #2A3038',
              color: '#B5BCC4',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            {todayRecord.blockedMinutes ?? 0} min hoy
          </span>
        </div>

        {/* Estado del Bloqueo Nativo Android en APK */}
        {isNative && (
          <div
            style={{
              marginBottom: '11px',
              padding: '9px 11px',
              borderRadius: '10px',
              backgroundColor: nativeAccessibilityEnabled
                ? '#141F19'
                : '#191B20',
              border: `1px solid ${
                nativeAccessibilityEnabled ? '#284031' : '#2D333D'
              }`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <div style={{ fontSize: '0.75rem', color: '#D0D5DC', lineHeight: 1.35 }}>
              {nativeAccessibilityEnabled ? (
                <>
                  <strong style={{ color: '#95B5A0' }}>Escudo Android activo</strong>
                  {' • '}Intercepta IG/TikTok a nivel sistema
                  {nativeInterceptions > 0
                    ? ` (${nativeInterceptions} bloqueos)`
                    : ''}
                </>
              ) : (
                <>
                  <strong style={{ color: '#F0EEE9' }}>Bloqueo real en Android:</strong>{' '}
                  activá “Kalma Escudo” en Accesibilidad para cerrar IG automáticamente.
                </>
              )}
            </div>
            {!nativeAccessibilityEnabled && (
              <button
                type="button"
                onClick={() => void kalmaNative.openAccessibilitySettings()}
                style={{
                  padding: '6px 10px',
                  borderRadius: '8px',
                  backgroundColor: '#F0EEE9',
                  color: '#0B0D10',
                  fontSize: '0.73rem',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                Activar
              </button>
            )}
          </div>
        )}

        <p
          style={{
            margin: '0 0 12px',
            fontSize: '0.8rem',
            color: '#A1A8B0',
            lineHeight: 1.45,
          }}
        >
          Elegí qué apps dejar fuera de alcance y activá la bóveda en negro puro AMOLED con sonido de foco opcional.
        </p>

        {/* Selección de apps a bloquear */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '6px',
            marginBottom: '12px',
          }}
        >
          {blockedApps.map((app) => {
            const isSel = selectedApps.includes(app);
            return (
              <button
                key={app}
                type="button"
                onClick={() => {
                  if (editAppsMode && blockedApps.length > 1) {
                    onRemoveBlockedApp(app);
                    setSelectedApps((prev) => prev.filter((a) => a !== app));
                  } else {
                    toggleAppSelection(app);
                  }
                }}
                className={`focus-chip ${isSel && !editAppsMode ? 'selected' : ''}`}
              >
                {editAppsMode ? (
                  <X size={12} color="#C59D86" />
                ) : isSel ? (
                  <Lock size={12} />
                ) : null}
                {app}
              </button>
            );
          })}
          <button
            id="btn-add-blocked-app"
            type="button"
            onClick={() => {
              setEditAppsMode(false);
              setShowAddAppInput((v) => !v);
            }}
            className="focus-chip"
          >
            <Plus size={12} />
            Otra
          </button>
          <button
            id="btn-edit-blocked-apps"
            type="button"
            onClick={() => {
              setShowAddAppInput(false);
              setEditAppsMode((v) => !v);
            }}
            className="focus-chip"
            style={{
              borderColor: editAppsMode ? '#8DA3B8' : undefined,
              color: editAppsMode ? '#F0EEE9' : undefined,
            }}
          >
            <Pencil size={11} />
            {editAppsMode ? 'Listo' : 'Editar'}
          </button>
        </div>

        {showAddAppInput && (
          <form
            onSubmit={handleCreateCustomApp}
            style={{ display: 'flex', gap: '6px', marginBottom: '12px' }}
          >
            <input
              id="input-custom-blocked-app"
              type="text"
              placeholder="Ej: Threads, Facebook, YouTube, Reddit..."
              value={customAppName}
              onChange={(e) => setCustomAppName(e.target.value)}
              style={{
                flex: 1,
                padding: '8px 10px',
                borderRadius: '8px',
                border: '1px solid #2D333B',
                backgroundColor: '#14171B',
                color: '#F0EEE9',
                fontSize: '0.82rem',
                outline: 'none',
              }}
            />
            <button
              type="submit"
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                backgroundColor: '#F0EEE9',
                color: '#0B0D10',
                fontSize: '0.8rem',
                fontWeight: 600,
              }}
            >
              Sumar
            </button>
          </form>
        )}

        {/* Duración del bloqueo */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '6px',
            marginBottom: '14px',
          }}
        >
          {BLOCK_DURATIONS.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => setBlockDurationMin(mins)}
              className="tabular"
              style={{
                padding: '8px 6px',
                borderRadius: '8px',
                fontSize: '0.78rem',
                fontWeight: 600,
                backgroundColor:
                  blockDurationMin === mins ? '#252B33' : '#14171C',
                border:
                  blockDurationMin === mins
                    ? '1px solid #8DA3B8'
                    : '1px solid #22262C',
                color: blockDurationMin === mins ? '#F0EEE9' : '#8D949C',
              }}
            >
              {mins} min
            </button>
          ))}
        </div>

        <button
          id="btn-activate-focus-lock"
          type="button"
          onClick={startFocusBlackLock}
          className="focus-black-btn"
        >
          <Lock size={15} />
          Activar bloqueo en negro ({blockDurationMin} min)
        </button>

        {!isNative && (
          <>
            <button
              id="btn-toggle-s25-block-tip"
              type="button"
              onClick={() => setShowSamsungTip((v) => !v)}
              style={{
                marginTop: '10px',
                width: '100%',
                textAlign: 'center',
                fontSize: '0.74rem',
                color: '#889099',
              }}
            >
              {showSamsungTip
                ? 'Ocultar guía ↑'
                : 'En la APK nativa bloquea Instagram automáticamente ↓'}
            </button>

            {showSamsungTip && (
              <div
                style={{
                  marginTop: '10px',
                  padding: '11px 12px',
                  borderRadius: '10px',
                  backgroundColor: '#13161A',
                  border: '1px solid #242930',
                  fontSize: '0.76rem',
                  color: '#B2B8BF',
                  lineHeight: 1.5,
                }}
              >
                Al instalar la <strong>APK nativa de Kalma</strong> en tu Galaxy S25 Ultra y activar <em>“Kalma Escudo”</em> en Accesibilidad, si tocás Instagram o TikTok durante el bloqueo, Kalma te devuelve al instante a esta bóveda negra.
              </div>
            )}
          </>
        )}
      </section>

      {/* 2. SONIDOS AMBIENTALES DE FOCO (100% OFFLINE) */}
      <section className="nordic-card" aria-label="Sonidos ambientales de foco">
        <div className="section-header" style={{ alignItems: 'center' }}>
          <h2
            className="section-title"
            style={{ display: 'flex', alignItems: 'center', gap: '7px' }}
          >
            {ambientSound === 'none' ? (
              <VolumeX size={16} color="var(--ink-muted)" />
            ) : (
              <Volume2 size={16} color="var(--slate)" />
            )}
            Ambiente sonoro (offline)
          </h2>
          <span className="section-meta">
            {AMBIENT_SOUND_LABELS[ambientSound]}
          </span>
        </div>

        <div className="sound-strip">
          {SOUND_KEYS.map((sKey) => (
            <button
              key={sKey}
              id={`btn-sound-${sKey}`}
              type="button"
              onClick={() => handleSelectAmbientSound(sKey)}
              className={`sound-chip ${ambientSound === sKey ? 'active' : ''}`}
            >
              {AMBIENT_SOUND_LABELS[sKey]}
            </button>
          ))}
        </div>

        {ambientSound !== 'none' && (
          <div
            style={{
              marginTop: '10px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
              Volumen
            </span>
            <input
              id="slider-ambient-volume"
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={soundVolume}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              style={{ flex: 1, accentColor: 'var(--slate)' }}
            />
          </div>
        )}
      </section>

      {/* 3. ESCUDO ANTI-SCROLL + RAÍZ DEL IMPULSO */}
      <section className="nordic-card" aria-label="Pausa consciente anti-scroll">
        <div className="section-header" style={{ alignItems: 'center' }}>
          <h2
            className="section-title"
            style={{ display: 'flex', alignItems: 'center', gap: '7px' }}
          >
            <Wind size={17} color="var(--slate)" />
            Escudo anti-scroll
          </h2>
          <span
            className="quiet-badge lichen tabular"
            style={{ whiteSpace: 'nowrap' }}
          >
            {todayRecord.scrollImpulsesPaused} vencidos hoy
          </span>
        </div>

        <p
          style={{
            margin: '0 0 10px',
            fontSize: '0.81rem',
            color: 'var(--ink-secondary)',
            lineHeight: 1.45,
          }}
        >
          ¿Qué disparó las ganas de abrir redes ahora? Marcalo para detectar tu patrón semanal:
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '6px',
            marginBottom: '12px',
          }}
        >
          {(Object.keys(SCROLL_TRIGGER_LABELS) as ScrollTriggerKey[]).map(
            (tKey) => (
              <button
                key={tKey}
                type="button"
                onClick={() => setSelectedTrigger(tKey)}
                className={`filter-pill ${
                  selectedTrigger === tKey ? 'active' : ''
                }`}
                style={{
                  textAlign: 'center',
                  padding: '7px 8px',
                  fontSize: '0.75rem',
                }}
              >
                {SCROLL_TRIGGER_LABELS[tKey]}
              </button>
            )
          )}
        </div>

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
              <span
                style={{
                  fontSize: '0.72rem',
                  color: 'var(--ink-muted)',
                  marginTop: '2px',
                }}
              >
                {breathPhase === 'inhale'
                  ? '4 seg'
                  : breathPhase === 'hold'
                  ? '4 seg'
                  : '6 seg'}
              </span>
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
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '8px',
            }}
          >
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
            Registrado. Cada impulso vencido entrena tu dominio propio.
          </div>
        )}
      </section>

      {/* 4. MAPA DE GATILLOS: REGLAS "SI X -> HAGO Y" */}
      <section className="nordic-card" aria-label="Reglas anti-scroll">
        <div className="section-header" style={{ alignItems: 'center' }}>
          <h2 className="section-title" style={{ whiteSpace: 'nowrap' }}>
            Reglas “Si X → Hago Y”
          </h2>
          <button
            id="btn-toggle-new-rule"
            type="button"
            onClick={() => setShowAddRule((v) => !v)}
            style={{
              fontSize: '0.77rem',
              fontWeight: 600,
              color: 'var(--slate)',
              whiteSpace: 'nowrap',
            }}
          >
            {showAddRule ? 'Cancelar' : '+ Nueva regla'}
          </button>
        </div>

        {showAddRule && (
          <form
            onSubmit={handleSaveRule}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              marginBottom: '12px',
              paddingBottom: '12px',
              borderBottom: '1px solid var(--border-hairline)',
            }}
          >
            <input
              id="input-rule-if"
              type="text"
              className="form-input"
              placeholder="Si pasa esto... (ej. Termino de almorzar y busco IG)"
              value={newIfTrigger}
              onChange={(e) => setNewIfTrigger(e.target.value)}
              required
            />
            <input
              id="input-rule-then"
              type="text"
              className="form-input"
              placeholder="Entonces hago... (ej. Salgo a caminar 10 min)"
              value={newThenAction}
              onChange={(e) => setNewThenAction(e.target.value)}
              required
            />
            <button id="btn-save-rule" type="submit" className="btn-primary">
              Guardar regla personal
            </button>
          </form>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {ifThenRules.map((rule) => {
            const isEditing = editingRuleId === rule.id;
            return (
              <div
                key={rule.id}
                style={{
                  padding: '11px 12px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-page)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                {isEditing ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!editRuleIf.trim() || !editRuleThen.trim()) return;
                      onEditIfThenRule(
                        rule.id,
                        editRuleIf.trim(),
                        editRuleThen.trim()
                      );
                      setEditingRuleId(null);
                    }}
                    style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
                  >
                    <input
                      id={`input-edit-rule-if-${rule.id}`}
                      type="text"
                      className="form-input"
                      value={editRuleIf}
                      onChange={(e) => setEditRuleIf(e.target.value)}
                      placeholder="Si pasa esto..."
                      required
                      autoFocus
                    />
                    <input
                      id={`input-edit-rule-then-${rule.id}`}
                      type="text"
                      className="form-input"
                      value={editRuleThen}
                      onChange={(e) => setEditRuleThen(e.target.value)}
                      placeholder="Entonces hago..."
                      required
                    />
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        id={`btn-save-rule-${rule.id}`}
                        type="submit"
                        className="btn-primary"
                        style={{ flex: 1, padding: '8px 12px' }}
                      >
                        Guardar
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingRuleId(null)}
                        className="btn-soft"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                ) : (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <div style={{ fontSize: '0.81rem', lineHeight: 1.45 }}>
                      <div style={{ color: 'var(--ink-secondary)' }}>
                        <strong>Si:</strong> {rule.ifTrigger}
                      </div>
                      <div
                        style={{
                          color: 'var(--ink-charcoal)',
                          marginTop: '3px',
                          fontWeight: 500,
                        }}
                      >
                        <strong>→ Hago:</strong> {rule.thenAction}
                      </div>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        flexShrink: 0,
                      }}
                    >
                      <button
                        id={`rule-edit-${rule.id}`}
                        type="button"
                        aria-label="Modificar regla"
                        title="Modificar regla"
                        onClick={() => {
                          setEditingRuleId(rule.id);
                          setEditRuleIf(rule.ifTrigger);
                          setEditRuleThen(rule.thenAction);
                        }}
                        style={{ color: 'var(--ink-muted)', padding: '2px' }}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        aria-label="Eliminar regla"
                        title="Eliminar regla"
                        onClick={() => onDeleteIfThenRule(rule.id)}
                        style={{ color: 'var(--ink-muted)', padding: '2px' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. TEMPORIZADOR DE ENFOQUE SILENCIOSO */}
      <section className="nordic-card" aria-label="Temporizador de enfoque">
        <div className="section-header">
          <h2 className="section-title">Temporizador sin ruido</h2>
          <span className="section-meta">
            {todayRecord.focusMinutes} min enfocados hoy
          </span>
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

      {/* PANTALLA COMPLETA DE BLOQUEO NEGRO PURO AMOLED (#000000) */}
      {lockActive && (
        <div
          className="focus-lock-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Modo bloqueo negro de foco activo"
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 12px',
                borderRadius: '999px',
                backgroundColor: '#111316',
                border: '1px solid #23272D',
                fontSize: '0.72rem',
                fontWeight: 600,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: '#A5ACB4',
              }}
            >
              <Lock size={12} />
              {nativeAccessibilityEnabled
                ? 'Escudo Android Activo'
                : 'Modo Bloqueo de Foco'}
            </div>

            <div
              style={{
                fontSize: '0.82rem',
                color: '#7D858E',
                maxWidth: '300px',
              }}
            >
              Fuera de alcance:{' '}
              <strong style={{ color: '#D6D4CE' }}>
                {selectedApps.join(' • ')}
              </strong>
            </div>
          </div>

          <div style={{ width: '100%', maxWidth: '300px' }}>
            <div
              className="tabular"
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '4.1rem',
                fontWeight: 400,
                letterSpacing: '-0.03em',
                color: '#F2F0EB',
                lineHeight: 1,
                marginBottom: '18px',
              }}
            >
              {lockMM}:{lockSS}
            </div>

            <div
              style={{
                width: '100%',
                height: '4px',
                borderRadius: '999px',
                backgroundColor: '#16191D',
                overflow: 'hidden',
                marginBottom: '22px',
              }}
            >
              <div
                style={{
                  width: `${lockProgressPct}%`,
                  height: '100%',
                  backgroundColor: '#98AEC2',
                  transition: 'width 1s linear',
                }}
              />
            </div>

            <p
              style={{
                margin: 0,
                fontFamily: 'var(--font-serif)',
                fontSize: '1rem',
                lineHeight: 1.5,
                color: '#8E969F',
              }}
            >
              “Porque no nos ha dado Dios espíritu de cobardía, sino de poder, de amor y de dominio propio.”
            </p>
            <div
              style={{
                fontSize: '0.73rem',
                color: '#5D646C',
                marginTop: '6px',
                marginBottom: '18px',
              }}
            >
              2 Timoteo 1:7
            </div>

            {/* Selector rápido de sonido ambiental dentro del Bloqueo Negro */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', flexWrap: 'wrap' }}>
              {SOUND_KEYS.map((sKey) => (
                <button
                  key={sKey}
                  type="button"
                  onClick={() => handleSelectAmbientSound(sKey)}
                  className={`focus-chip ${ambientSound === sKey ? 'selected' : ''}`}
                  style={{ fontSize: '0.71rem', padding: '5px 10px' }}
                >
                  {AMBIENT_SOUND_LABELS[sKey]}
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <button
              id="btn-hold-unlock-focus"
              type="button"
              className="hold-unlock-btn"
              onPointerDown={handleHoldStart}
              onPointerUp={handleHoldCancel}
              onPointerLeave={handleHoldCancel}
              onPointerCancel={handleHoldCancel}
            >
              <span
                className="hold-unlock-fill"
                style={{ transform: `scaleX(${holdProgress})` }}
              />
              <span
                style={{
                  position: 'relative',
                  zIndex: 2,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Unlock size={14} />
                {holdProgress > 0
                  ? 'Sostené para confirmar salida...'
                  : 'Mantené presionado 3.5 seg para desbloquear'}
              </span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
