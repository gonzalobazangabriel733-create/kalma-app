import React, { useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  Flame,
  Moon,
  Pencil,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunrise,
  Trash2,
} from 'lucide-react';
import type {
  DailyRecord,
  Goal,
  KalmaState,
  NightClosure,
  RoutinePeriod,
  RoutineStep,
  TabKey,
} from '../types';
import type { SensorStatus } from '../hooks/usePedometer';
import {
  STEP_GOAL_ID,
  calculateDisciplineStreak,
  getLast7Days,
  getPassageForToday,
  getTimeGreeting,
  getTwoDayRuleStatus,
  hasDayActivity,
  isGoalMet,
} from '../store';
import { StepCounterCard } from './StepCounterCard';

interface HoyViewProps {
  state: KalmaState;
  todayRecord: DailyRecord;
  sensorStatus: SensorStatus;
  sensorHint: string;
  keepAwake: boolean;
  onStartSensor: () => void;
  onStopSensor: () => void;
  onSyncHardware?: () => void;
  onToggleKeepAwake: () => void;
  onAddSteps: (delta: number) => void;
  onSetExactSteps: (exact: number) => void;
  onUpdateStepGoal: (newGoal: number) => void;
  onToggleRoutine: (stepId: string) => void;
  onReorderPeriodRoutines: (period: RoutinePeriod, orderedIds: string[]) => void;
  onAddRoutineStep: (
    period: RoutinePeriod,
    title: string,
    durationHint: string
  ) => void;
  onEditRoutineStep: (
    stepId: string,
    updated: { title: string; durationHint?: string; period: RoutinePeriod }
  ) => void;
  onDeleteRoutineStep: (stepId: string) => void;
  onUpdateIntention: (text: string) => void;
  onQuickGoalDelta: (goalId: string, delta: number) => void;
  onNavigateTab: (tab: TabKey) => void;
  onOpenAntiScrollPause: () => void;
  onOpenWeeklySummary: () => void;
  onCompleteNightClosure: (closure: NightClosure) => void;
}

const PERIOD_INFO: Record<
  RoutinePeriod,
  { label: string; icon: React.ReactNode; emptyText: string }
> = {
  manana: {
    label: 'Mañana',
    icon: <Sunrise size={15} />,
    emptyText: 'Sin pasos matutinos todavía. Sumá el primero abajo.',
  },
  tarde: {
    label: 'Tarde',
    icon: <Sun size={15} />,
    emptyText: 'Sin pasos para la tarde. Podés sumar estudio, trabajo o ejercicio.',
  },
  noche: {
    label: 'Noche',
    icon: <Moon size={15} />,
    emptyText: 'Sin pasos nocturnos. Ideal para lectura y descanso sin pantallas.',
  },
};

const ThreeBarsGrip: React.FC = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M2.5 4.25H13.5M2.5 8H13.5M2.5 11.75H13.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

export const HoyView: React.FC<HoyViewProps> = ({
  state,
  todayRecord,
  sensorStatus,
  sensorHint,
  keepAwake,
  onStartSensor,
  onStopSensor,
  onSyncHardware,
  onToggleKeepAwake,
  onAddSteps,
  onSetExactSteps,
  onUpdateStepGoal,
  onToggleRoutine,
  onReorderPeriodRoutines,
  onAddRoutineStep,
  onEditRoutineStep,
  onDeleteRoutineStep,
  onUpdateIntention,
  onQuickGoalDelta,
  onNavigateTab,
  onOpenAntiScrollPause,
  onOpenWeeklySummary,
  onCompleteNightClosure,
}) => {
  const currentHour = new Date().getHours();
  const initialPeriod: RoutinePeriod =
    currentHour < 13 ? 'manana' : currentHour < 19 ? 'tarde' : 'noche';

  const [activePeriod, setActivePeriod] = useState<RoutinePeriod>(initialPeriod);
  const [showAddStep, setShowAddStep] = useState(false);
  const [newStepTitle, setNewStepTitle] = useState('');
  const [newStepDuration, setNewStepDuration] = useState('10 min');
  const [editRoutineMode, setEditRoutineMode] = useState(false);
  const [editingStep, setEditingStep] = useState<RoutineStep | null>(null);
  const [editStepTitle, setEditStepTitle] = useState('');
  const [editStepDuration, setEditStepDuration] = useState('');
  const [editStepPeriod, setEditStepPeriod] = useState<RoutinePeriod>('manana');
  const [draggingId, setDraggingId] = useState<string | null>(null);

  // Night Closure state (auto-open in evening >= 20h if not yet completed)
  const existingClosure = todayRecord.nightClosure;
  const [showNightClosure, setShowNightClosure] = useState(
    currentHour >= 20 && !existingClosure?.completed
  );
  const [gratitudeText, setGratitudeText] = useState(
    existingClosure?.gratitude ?? ''
  );
  const [tomorrowText, setTomorrowText] = useState(
    existingClosure?.tomorrowPriority ?? ''
  );
  const [phoneAwayChecked, setPhoneAwayChecked] = useState(
    existingClosure?.phoneAway ?? true
  );

  const listContainerRef = useRef<HTMLDivElement | null>(null);

  const passage = getPassageForToday();
  const streak = calculateDisciplineStreak(state);
  const twoDay = getTwoDayRuleStatus(state);
  const weekDays = getLast7Days();

  const activeGoals = state.goals.filter(
    (g) => !g.archived && g.id !== STEP_GOAL_ID && g.unit !== 'pasos'
  );
  const totalRoutines = state.routines.length;
  const doneRoutines = state.routines.filter((r) =>
    todayRecord.completedRoutines.includes(r.id)
  ).length;
  const routinePercent =
    totalRoutines > 0 ? Math.round((doneRoutines / totalRoutines) * 100) : 0;

  const periodSteps: RoutineStep[] = state.routines.filter(
    (r) => r.period === activePeriod
  );

  const pendingSteps = periodSteps.filter(
    (s) => !todayRecord.completedRoutines.includes(s.id)
  );
  const completedSteps = periodSteps.filter((s) =>
    todayRecord.completedRoutines.includes(s.id)
  );

  const stepsToday =
    todayRecord.stepsCount ?? todayRecord.goalValues[STEP_GOAL_ID] ?? 0;

  const handleCreateStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStepTitle.trim()) return;
    onAddRoutineStep(activePeriod, newStepTitle.trim(), newStepDuration.trim());
    setNewStepTitle('');
    setNewStepDuration('10 min');
    setShowAddStep(false);
  };

  const handleNightClosureSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCompleteNightClosure({
      gratitude: gratitudeText.trim(),
      tomorrowPriority: tomorrowText.trim(),
      phoneAway: phoneAwayChecked,
      completed: true,
    });
    setShowNightClosure(false);
  };

  const swapWithinGroup = (
    group: 'pending' | 'completed',
    fromIdx: number,
    toIdx: number
  ) => {
    const targetList =
      group === 'pending' ? [...pendingSteps] : [...completedSteps];
    if (toIdx < 0 || toIdx >= targetList.length || fromIdx === toIdx) return;

    const [moved] = targetList.splice(fromIdx, 1);
    targetList.splice(toIdx, 0, moved);

    const nextOrderedIds =
      group === 'pending'
        ? [...targetList.map((s) => s.id), ...completedSteps.map((s) => s.id)]
        : [...pendingSteps.map((s) => s.id), ...targetList.map((s) => s.id)];

    onReorderPeriodRoutines(activePeriod, nextOrderedIds);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.(8);
    }
  };

  const handlePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    stepId: string
  ) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic pointer events
    }
    setDraggingId(stepId);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.(10);
    }
  };

  const handlePointerMove = (
    e: React.PointerEvent<HTMLButtonElement>,
    stepId: string,
    group: 'pending' | 'completed'
  ) => {
    if (draggingId !== stepId || !listContainerRef.current) return;
    const groupList = group === 'pending' ? pendingSteps : completedSteps;
    const currentIdx = groupList.findIndex((s) => s.id === stepId);
    if (currentIdx === -1) return;

    const nodes = Array.from(
      listContainerRef.current.querySelectorAll<HTMLElement>(
        `[data-routine-group="${group}"]`
      )
    );

    if (currentIdx > 0 && nodes[currentIdx - 1]) {
      const prevRect = nodes[currentIdx - 1].getBoundingClientRect();
      if (e.clientY < prevRect.top + prevRect.height * 0.55) {
        swapWithinGroup(group, currentIdx, currentIdx - 1);
        return;
      }
    }

    if (currentIdx < groupList.length - 1 && nodes[currentIdx + 1]) {
      const nextRect = nodes[currentIdx + 1].getBoundingClientRect();
      if (e.clientY > nextRect.top + nextRect.height * 0.45) {
        swapWithinGroup(group, currentIdx, currentIdx + 1);
      }
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (draggingId) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      setDraggingId(null);
    }
  };

  const handleKeyReorder = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    group: 'pending' | 'completed',
    idx: number
  ) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      swapWithinGroup(group, idx, idx - 1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      swapWithinGroup(group, idx, idx + 1);
    }
  };

  const renderRoutineRow = (
    step: RoutineStep,
    isDone: boolean,
    group: 'pending' | 'completed',
    idx: number
  ) => {
    const isDragging = draggingId === step.id;
    return (
      <div
        key={step.id}
        data-routine-id={step.id}
        data-routine-group={group}
        className={`routine-row-shell ${isDone ? 'completed' : ''} ${
          isDragging ? 'dragging' : ''
        }`}
      >
        <button
          id={`routine-check-${step.id}`}
          type="button"
          aria-pressed={isDone}
          onClick={() => {
            if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
              navigator.vibrate?.(8);
            }
            onToggleRoutine(step.id);
          }}
          className="routine-toggle-area"
        >
          <span className="check-circle">
            <Check size={13} strokeWidth={2.8} />
          </span>
          <span className="check-label">{step.title}</span>
          {step.durationHint && (
            <span className="check-sub tabular">{step.durationHint}</span>
          )}
        </button>

        {editRoutineMode && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
            <button
              id={`routine-edit-${step.id}`}
              type="button"
              aria-label={`Modificar ${step.title}`}
              title="Modificar paso"
              onClick={() => {
                setEditingStep(step);
                setEditStepTitle(step.title);
                setEditStepDuration(step.durationHint ?? '');
                setEditStepPeriod(step.period);
              }}
              className="icon-btn"
              style={{ width: '30px', height: '30px' }}
            >
              <Pencil size={13} />
            </button>
            <button
              id={`routine-delete-${step.id}`}
              type="button"
              aria-label={`Eliminar ${step.title}`}
              title="Eliminar paso"
              onClick={() => onDeleteRoutineStep(step.id)}
              className="icon-btn"
              style={{ width: '30px', height: '30px' }}
            >
              <Trash2 size={13} />
            </button>
          </div>
        )}

        <button
          id={`routine-drag-${step.id}`}
          type="button"
          aria-label={`Cambiar orden de ${step.title} (arrastrar o usar flechas arriba y abajo)`}
          title="Mantené presionado y arrastrá para cambiar de posición"
          className="routine-drag-handle"
          onPointerDown={(e) => handlePointerDown(e, step.id)}
          onPointerMove={(e) => handlePointerMove(e, step.id, group)}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onKeyDown={(e) => handleKeyReorder(e, group, idx)}
        >
          <ThreeBarsGrip />
        </button>
      </div>
    );
  };

  const allActiveGoals = state.goals.filter((g) => !g.archived);
  const metGoalsToday = allActiveGoals.filter((g) => {
    const v =
      g.id === STEP_GOAL_ID || g.unit === 'pasos'
        ? stepsToday
        : todayRecord.goalValues[g.id];
    return isGoalMet(g, v, true);
  }).length;
  const goalsPct =
    allActiveGoals.length > 0
      ? Math.round((metGoalsToday / allActiveGoals.length) * 100)
      : 0;
  const stepsPct = Math.min(
    100,
    Math.round((stepsToday / Math.max(1, state.stepGoal)) * 100)
  );
  const dailyScore = Math.round(
    routinePercent * 0.45 + goalsPct * 0.35 + stepsPct * 0.2
  );

  const r1 = 44;
  const r2 = 34;
  const r3 = 24;
  const c1 = 2 * Math.PI * r1;
  const c2 = 2 * Math.PI * r2;
  const c3 = 2 * Math.PI * r3;

  return (
    <>
      {/* Tarjeta Hero: Anillos Concéntricos de Disciplina + Racha + Regla 2 días + Balance 7d */}
      <section className="nordic-card" aria-label="Resumen de disciplina">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '12px',
          }}
        >
          <div>
            <span
              style={{
                fontSize: '0.73rem',
                fontWeight: 600,
                color: 'var(--ink-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              {getTimeGreeting(state.userName)}
            </span>
            <div
              style={{
                fontSize: '1.05rem',
                fontWeight: 600,
                marginTop: '1px',
                color: 'var(--ink-charcoal)',
              }}
            >
              Ritmo diario de disciplina
            </div>
          </div>
          <div
            className="quiet-badge lichen"
            title="Días consecutivos con disciplina activa"
          >
            <Flame size={13} />
            <span className="tabular">
              {streak} {streak === 1 ? 'día' : 'días'}
            </span>
          </div>
        </div>

        <div className="discipline-hero-grid">
          <div className="discipline-ring-wrap">
            <svg width="108" height="108" viewBox="0 0 108 108">
              {/* Tracks */}
              <circle cx="54" cy="54" r={r1} fill="none" stroke="var(--bg-sand)" strokeWidth="6.5" />
              <circle cx="54" cy="54" r={r2} fill="none" stroke="var(--bg-sand)" strokeWidth="6.5" />
              <circle cx="54" cy="54" r={r3} fill="none" stroke="var(--bg-sand)" strokeWidth="6.5" />

              {/* Outer ring: Rutina */}
              <circle
                cx="54"
                cy="54"
                r={r1}
                fill="none"
                stroke="var(--lichen)"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeDasharray={c1}
                strokeDashoffset={c1 * (1 - routinePercent / 100)}
                transform="rotate(-90 54 54)"
                style={{ transition: 'stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1)' }}
              />
              {/* Middle ring: Metas */}
              <circle
                cx="54"
                cy="54"
                r={r2}
                fill="none"
                stroke="var(--slate)"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeDasharray={c2}
                strokeDashoffset={c2 * (1 - goalsPct / 100)}
                transform="rotate(-90 54 54)"
                style={{ transition: 'stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1)' }}
              />
              {/* Inner ring: Pasos */}
              <circle
                cx="54"
                cy="54"
                r={r3}
                fill="none"
                stroke="var(--clay)"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeDasharray={c3}
                strokeDashoffset={c3 * (1 - stepsPct / 100)}
                transform="rotate(-90 54 54)"
                style={{ transition: 'stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1)' }}
              />
            </svg>
            <div className="discipline-ring-center">
              <span
                className="tabular"
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '1.12rem',
                  fontWeight: 500,
                  color: 'var(--ink-charcoal)',
                  lineHeight: 1,
                }}
              >
                {dailyScore}%
              </span>
            </div>
          </div>

          <div className="pillar-legend">
            <div className="pillar-row">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--ink-secondary)' }}>
                <span className="pillar-dot" style={{ backgroundColor: 'var(--lichen)' }} />
                Rutina
              </span>
              <span className="tabular" style={{ fontWeight: 600 }}>
                {doneRoutines}/{totalRoutines}
              </span>
            </div>
            <div className="pillar-row">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--ink-secondary)' }}>
                <span className="pillar-dot" style={{ backgroundColor: 'var(--slate)' }} />
                Metas
              </span>
              <span className="tabular" style={{ fontWeight: 600 }}>
                {metGoalsToday}/{allActiveGoals.length}
              </span>
            </div>
            <div className="pillar-row">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--ink-secondary)' }}>
                <span className="pillar-dot" style={{ backgroundColor: 'var(--clay)' }} />
                Pasos
              </span>
              <span className="tabular" style={{ fontWeight: 600 }}>
                {stepsToday.toLocaleString('es-AR')}
              </span>
            </div>
          </div>
        </div>

        <div className="week-dots">
          {weekDays.map((d) => {
            const rec = state.days[d.iso];
            const active = hasDayActivity(rec);
            const completedCount = rec ? rec.completedRoutines.length : 0;
            const fullDay =
              totalRoutines > 0 && completedCount >= Math.ceil(totalRoutines * 0.7);

            return (
              <div
                key={d.iso}
                className={`day-cell ${d.isToday ? 'today' : ''}`}
              >
                <span className="day-name">{d.label}</span>
                <div
                  className={`day-dot ${
                    fullDay ? 'filled' : active ? 'partial' : ''
                  }`}
                >
                  {fullDay ? <Check size={11} strokeWidth={2.6} /> : active ? '•' : ''}
                </div>
              </div>
            );
          })}
        </div>

        {/* Regla "Nunca fallar dos días seguidos" + Botón Balance 7 días */}
        <div
          style={{
            marginTop: '12px',
            paddingTop: '11px',
            borderTop: '1px solid var(--border-hairline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.75rem',
              color: twoDay.isRecoveryDay
                ? twoDay.recoveryProtectedToday
                  ? 'var(--lichen)'
                  : 'var(--clay)'
                : 'var(--ink-secondary)',
              fontWeight: twoDay.isRecoveryDay ? 600 : 500,
              minWidth: 0,
            }}
          >
            <ShieldCheck size={14} style={{ flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {twoDay.isRecoveryDay
                ? twoDay.recoveryProtectedToday
                  ? 'Recuperación cumplida (sin fallar 2 días)'
                  : 'Día de recuperación: no falles 2 seguidos'
                : 'Regla activa: nunca fallar 2 días seguidos'}
            </span>
          </div>

          <button
            id="btn-open-weekly-summary"
            type="button"
            onClick={onOpenWeeklySummary}
            className="btn-soft"
            style={{
              padding: '5px 10px',
              fontSize: '0.74rem',
              flexShrink: 0,
              whiteSpace: 'nowrap',
            }}
          >
            <BarChart3 size={13} />
            Balance 7d
          </button>
        </div>
      </section>

      {/* Bloques de Rutina Diaria (Mañana / Tarde / Noche) con arrastre ≡ y completados abajo */}
      <section className="nordic-card" aria-label="Rutina diaria">
        <div className="section-header">
          <h2 className="section-title">Rutina y disciplina</h2>
          <button
            id="btn-toggle-edit-routine"
            type="button"
            onClick={() => setEditRoutineMode((v) => !v)}
            style={{
              fontSize: '0.76rem',
              fontWeight: 600,
              color: editRoutineMode ? 'var(--slate)' : 'var(--ink-muted)',
            }}
          >
            {editRoutineMode ? 'Listo' : 'Editar pasos'}
          </button>
        </div>

        <div className="segmented-bar" style={{ marginBottom: '12px' }}>
          {(['manana', 'tarde', 'noche'] as RoutinePeriod[]).map((period) => {
            const pSteps = state.routines.filter((r) => r.period === period);
            const pDone = pSteps.filter((r) =>
              todayRecord.completedRoutines.includes(r.id)
            ).length;
            return (
              <button
                key={period}
                id={`tab-period-${period}`}
                type="button"
                onClick={() => setActivePeriod(period)}
                className={`segment-btn ${activePeriod === period ? 'active' : ''}`}
              >
                {PERIOD_INFO[period].icon}
                <span>{PERIOD_INFO[period].label}</span>
                <span
                  className="tabular"
                  style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}
                >
                  {pDone}/{pSteps.length}
                </span>
              </button>
            );
          })}
        </div>

        <div className="check-list" ref={listContainerRef}>
          {periodSteps.length === 0 ? (
            <div
              style={{
                padding: '16px 12px',
                textAlign: 'center',
                fontSize: '0.83rem',
                color: 'var(--ink-muted)',
              }}
            >
              {PERIOD_INFO[activePeriod].emptyText}
            </div>
          ) : (
            <>
              {pendingSteps.map((step, idx) =>
                renderRoutineRow(step, false, 'pending', idx)
              )}

              {completedSteps.length > 0 && (
                <>
                  {pendingSteps.length > 0 && (
                    <div className="routine-completed-divider">
                      Completados ({completedSteps.length})
                    </div>
                  )}
                  {completedSteps.map((step, idx) =>
                    renderRoutineRow(step, true, 'completed', idx)
                  )}
                </>
              )}
            </>
          )}
        </div>

        {showAddStep ? (
          <form
            onSubmit={handleCreateStep}
            style={{
              marginTop: '12px',
              paddingTop: '12px',
              borderTop: '1px solid var(--border-hairline)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <input
              id="input-new-routine-title"
              type="text"
              className="form-input"
              placeholder={`Nuevo paso para la ${PERIOD_INFO[
                activePeriod
              ].label.toLowerCase()}...`}
              value={newStepTitle}
              onChange={(e) => setNewStepTitle(e.target.value)}
              autoFocus
            />
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                id="input-new-routine-duration"
                type="text"
                className="form-input"
                placeholder="Duración (ej. 15 min)"
                value={newStepDuration}
                onChange={(e) => setNewStepDuration(e.target.value)}
                style={{ width: '135px' }}
              />
              <button
                id="btn-save-routine-step"
                type="submit"
                className="btn-primary"
                style={{ flex: 1 }}
              >
                Guardar
              </button>
              <button
                type="button"
                onClick={() => setShowAddStep(false)}
                className="btn-soft"
              >
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <button
            id="btn-open-add-routine"
            type="button"
            onClick={() => setShowAddStep(true)}
            className="btn-soft"
            style={{ marginTop: '12px', width: '100%' }}
          >
            <Plus size={15} />
            Agregar paso a la {PERIOD_INFO[activePeriod].label.toLowerCase()}
          </button>
        )}
      </section>

      {/* Contador de Pasos con Permisos de Sensores del Teléfono */}
      <StepCounterCard
        stepsToday={stepsToday}
        stepGoal={state.stepGoal}
        sensorStatus={sensorStatus}
        sensorHint={sensorHint}
        keepAwake={keepAwake}
        onStartSensor={onStartSensor}
        onStopSensor={onStopSensor}
        onSyncHardware={onSyncHardware}
        onToggleKeepAwake={onToggleKeepAwake}
        onAddSteps={onAddSteps}
        onSetExactSteps={onSetExactSteps}
        onUpdateStepGoal={onUpdateStepGoal}
      />

      {/* Botón Sereno de Rescate Anti-Scroll / Bloqueo Negro */}
      <button
        id="btn-quick-antiscroll"
        type="button"
        onClick={onOpenAntiScrollPause}
        className="focus-black-card"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          textAlign: 'left',
          width: '100%',
          padding: '14px 16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '11px',
              backgroundColor: '#161A20',
              border: '1px solid #282E37',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#F0EEE9',
              flexShrink: 0,
            }}
          >
            <ShieldAlert size={18} />
          </div>
          <div>
            <div
              style={{
                fontSize: '0.88rem',
                fontWeight: 600,
                color: '#F0EEE9',
              }}
            >
              ¿Impulso de abrir IG o redes?
            </div>
            <div style={{ fontSize: '0.75rem', color: '#9BA2AA' }}>
              Activá el Bloqueo Negro de Foco o hacé una pausa de 30 seg
            </div>
          </div>
        </div>
        {todayRecord.scrollImpulsesPaused > 0 && (
          <span
            className="tabular"
            style={{
              padding: '3px 9px',
              borderRadius: '999px',
              fontSize: '0.72rem',
              fontWeight: 600,
              backgroundColor: '#1B231E',
              color: '#98B4A1',
            }}
          >
            +{todayRecord.scrollImpulsesPaused}
          </span>
        )}
      </button>

      {/* Versículo / Palabra breve del día */}
      <section className="nordic-card" aria-label="Palabra del día">
        <div className="section-header" style={{ marginBottom: '6px' }}>
          <span
            style={{
              fontSize: '0.73rem',
              fontWeight: 600,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color: 'var(--slate)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            <Sparkles size={13} />
            Buscar a Dios hoy
          </span>
          <button
            id="btn-goto-devotional"
            type="button"
            onClick={() => onNavigateTab('espacio')}
            style={{
              fontSize: '0.76rem',
              fontWeight: 600,
              color: 'var(--slate)',
            }}
          >
            Planes y oración →
          </button>
        </div>
        <p className="serif-quote">“{passage.text}”</p>
        <div
          style={{
            marginTop: '8px',
            fontSize: '0.77rem',
            fontWeight: 600,
            color: 'var(--ink-muted)',
          }}
        >
          {passage.reference}
        </div>
      </section>

      {/* Intención / Prioridad Principal del Día */}
      <section className="nordic-card" aria-label="Intención del día">
        <label
          htmlFor="daily-intention-input"
          className="section-title"
          style={{ display: 'block', marginBottom: '8px' }}
        >
          Mi enfoque principal para hoy
        </label>
        <input
          id="daily-intention-input"
          type="text"
          className="form-input"
          placeholder="Ej: Terminar 15 páginas de lectura y dormir antes de las 23:30"
          value={todayRecord.intention ?? ''}
          onChange={(e) => onUpdateIntention(e.target.value)}
        />
      </section>

      {/* RITUAL DE CIERRE NOCTURNO DE 90 SEGUNDOS */}
      <section
        id="section-night-closure"
        className="nordic-card"
        aria-label="Ritual de cierre nocturno"
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Moon size={16} color="var(--slate)" />
            <div>
              <h2 className="section-title">Cierre nocturno (90 seg)</h2>
              <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                {existingClosure?.completed
                  ? 'Día cerrado en paz • Celular fuera de la cama'
                  : 'Evitá el scroll nocturno y prepará mañana'}
              </div>
            </div>
          </div>

          <button
            id="btn-toggle-night-closure"
            type="button"
            onClick={() => setShowNightClosure((v) => !v)}
            className={existingClosure?.completed ? 'btn-slate-tint' : 'btn-soft'}
            style={{ padding: '6px 11px', fontSize: '0.76rem' }}
          >
            {showNightClosure
              ? 'Cerrar'
              : existingClosure?.completed
              ? '✓ Hecho'
              : 'Iniciar'}
          </button>
        </div>

        {showNightClosure && (
          <form
            onSubmit={handleNightClosureSubmit}
            style={{
              marginTop: '14px',
              paddingTop: '12px',
              borderTop: '1px solid var(--border-hairline)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div className="form-field">
              <label className="form-label" htmlFor="input-night-gratitude">
                1. Gratitud: ¿Dónde viste a Dios o qué agradecés hoy?
              </label>
              <input
                id="input-night-gratitude"
                type="text"
                className="form-input"
                placeholder="Un motivo simple de gratitud del día..."
                value={gratitudeText}
                onChange={(e) => setGratitudeText(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="input-night-tomorrow">
                2. ¿Cuál es tu prioridad principal para mañana?
              </label>
              <input
                id="input-night-tomorrow"
                type="text"
                className="form-input"
                placeholder="Se cargará automáticamente como enfoque de mañana..."
                value={tomorrowText}
                onChange={(e) => setTomorrowText(e.target.value)}
              />
            </div>

            <button
              type="button"
              onClick={() => setPhoneAwayChecked((v) => !v)}
              className={`check-row ${phoneAwayChecked ? 'completed' : ''}`}
            >
              <span className="check-circle">
                <Check size={13} strokeWidth={2.8} />
              </span>
              <span
                className="check-label"
                style={{ textDecoration: 'none' }}
              >
                Dejo el celular cargando lejos de la cama
              </span>
            </button>

            <button
              id="btn-complete-night-closure"
              type="submit"
              className="btn-primary"
            >
              <Moon size={15} />
              Cerrar el día y pasar a Negro Foco
            </button>
          </form>
        )}
      </section>

      {/* Vista rápida de Metas Activas Hoy */}
      <section className="nordic-card" aria-label="Seguimiento rápido de metas">
        <div className="section-header">
          <h2 className="section-title">Tus metas de hoy</h2>
          <button
            id="btn-goto-all-goals"
            type="button"
            onClick={() => onNavigateTab('metas')}
            style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--slate)' }}
          >
            Sumar o editar →
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {activeGoals.map((goal: Goal) => {
            const val = todayRecord.goalValues[goal.id] ?? 0;
            const met = isGoalMet(goal, val, true);
            const pct =
              goal.kind === 'check'
                ? val >= 1
                  ? 100
                  : 0
                : Math.min(
                    100,
                    Math.round((val / Math.max(1, goal.targetValue)) * 100)
                  );
            const overLimit = goal.kind === 'limit' && val > goal.targetValue;

            return (
              <div
                key={goal.id}
                style={{
                  padding: '11px 12px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-page)',
                  border: '1px solid var(--border-hairline)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '0.86rem',
                        fontWeight: 600,
                        color: 'var(--ink-charcoal)',
                      }}
                    >
                      {goal.title}
                    </div>
                    <div
                      className="tabular"
                      style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}
                    >
                      {goal.kind === 'check'
                        ? val >= 1
                          ? 'Completada hoy'
                          : 'Pendiente hoy'
                        : goal.kind === 'limit'
                        ? `${val.toLocaleString('es-AR')} / máx ${goal.targetValue.toLocaleString('es-AR')} ${goal.unit}`
                        : `${val.toLocaleString('es-AR')} / ${goal.targetValue.toLocaleString('es-AR')} ${goal.unit}`}
                    </div>
                  </div>

                  {goal.kind === 'check' ? (
                    <button
                      id={`quick-goal-toggle-${goal.id}`}
                      type="button"
                      onClick={() =>
                        onQuickGoalDelta(goal.id, val >= 1 ? -1 : 1)
                      }
                      className={val >= 1 ? 'btn-slate-tint' : 'btn-soft'}
                      style={{ padding: '6px 11px' }}
                    >
                      <Check size={14} />
                      {val >= 1 ? 'Hecho' : 'Marcar'}
                    </button>
                  ) : (
                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                    >
                      {val > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onQuickGoalDelta(goal.id, -goal.stepIncrement)
                          }
                          className="btn-soft"
                          style={{ padding: '6px 9px' }}
                          aria-label={`Restar ${goal.stepIncrement}`}
                        >
                          −
                        </button>
                      )}
                      <button
                        id={`quick-goal-add-${goal.id}`}
                        type="button"
                        onClick={() =>
                          onQuickGoalDelta(goal.id, goal.stepIncrement)
                        }
                        className="btn-soft"
                        style={{ padding: '6px 10px' }}
                      >
                        +{goal.stepIncrement} {goal.unit}
                      </button>
                    </div>
                  )}
                </div>

                {goal.kind !== 'check' && (
                  <div className="progress-track" style={{ height: '5px' }}>
                    <div
                      className={`progress-fill ${
                        overLimit
                          ? 'warn'
                          : met && goal.kind === 'target'
                          ? 'done'
                          : ''
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Modal para Modificar un Paso de Rutina sin borrarlo */}
      {editingStep && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-edit-routine-title"
          onClick={() => setEditingStep(null)}
        >
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <h3
                id="modal-edit-routine-title"
                className="section-title"
                style={{ fontSize: '1.06rem' }}
              >
                Modificar paso de rutina
              </h3>
              <button
                type="button"
                onClick={() => setEditingStep(null)}
                className="btn-soft"
                style={{ padding: '6px 10px' }}
              >
                Cerrar
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!editStepTitle.trim()) return;
                onEditRoutineStep(editingStep.id, {
                  title: editStepTitle.trim(),
                  durationHint: editStepDuration.trim() || undefined,
                  period: editStepPeriod,
                });
                setActivePeriod(editStepPeriod);
                setEditingStep(null);
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div className="form-field">
                <label className="form-label" htmlFor="input-edit-routine-title">
                  Nombre del paso
                </label>
                <input
                  id="input-edit-routine-title"
                  type="text"
                  className="form-input"
                  value={editStepTitle}
                  onChange={(e) => setEditStepTitle(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="input-edit-routine-duration">
                  Duración estimada (opcional)
                </label>
                <input
                  id="input-edit-routine-duration"
                  type="text"
                  className="form-input"
                  placeholder="Ej: 15 min"
                  value={editStepDuration}
                  onChange={(e) => setEditStepDuration(e.target.value)}
                />
              </div>

              <div className="form-field">
                <span className="form-label">Bloque del día</span>
                <div className="segmented-bar">
                  {(['manana', 'tarde', 'noche'] as RoutinePeriod[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setEditStepPeriod(p)}
                      className={`segment-btn ${
                        editStepPeriod === p ? 'active' : ''
                      }`}
                    >
                      {PERIOD_INFO[p].icon}
                      {PERIOD_INFO[p].label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                id="btn-save-edited-routine"
                type="submit"
                className="btn-primary"
              >
                Guardar cambios
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
