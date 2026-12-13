import React, { useRef, useState } from 'react';
import {
  Check,
  Flame,
  Moon,
  Plus,
  ShieldAlert,
  Sparkles,
  Sun,
  Sunrise,
  Trash2,
} from 'lucide-react';
import type {
  DailyRecord,
  Goal,
  KalmaState,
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
  onToggleKeepAwake: () => void;
  onAddSteps: (delta: number) => void;
  onSetExactSteps: (exact: number) => void;
  onUpdateStepGoal: (newGoal: number) => void;
  onToggleRoutine: (stepId: string) => void;
  onReorderPeriodRoutines: (period: RoutinePeriod, orderedIds: string[]) => void;
  onAddRoutineStep: (period: RoutinePeriod, title: string, durationHint: string) => void;
  onDeleteRoutineStep: (stepId: string) => void;
  onUpdateIntention: (text: string) => void;
  onQuickGoalDelta: (goalId: string, delta: number) => void;
  onNavigateTab: (tab: TabKey) => void;
  onOpenAntiScrollPause: () => void;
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
  onToggleKeepAwake,
  onAddSteps,
  onSetExactSteps,
  onUpdateStepGoal,
  onToggleRoutine,
  onReorderPeriodRoutines,
  onAddRoutineStep,
  onDeleteRoutineStep,
  onUpdateIntention,
  onQuickGoalDelta,
  onNavigateTab,
  onOpenAntiScrollPause,
}) => {
  const currentHour = new Date().getHours();
  const initialPeriod: RoutinePeriod =
    currentHour < 13 ? 'manana' : currentHour < 19 ? 'tarde' : 'noche';

  const [activePeriod, setActivePeriod] = useState<RoutinePeriod>(initialPeriod);
  const [showAddStep, setShowAddStep] = useState(false);
  const [newStepTitle, setNewStepTitle] = useState('');
  const [newStepDuration, setNewStepDuration] = useState('10 min');
  const [editRoutineMode, setEditRoutineMode] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const listContainerRef = useRef<HTMLDivElement | null>(null);

  const passage = getPassageForToday();
  const streak = calculateDisciplineStreak(state);
  const weekDays = getLast7Days();

  // Exclude step goal from bottom quick-goals list since it has its dedicated StepCounterCard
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

  // Pending items stay at top in user's custom order; completed items sink to the bottom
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

  const swapWithinGroup = (
    group: 'pending' | 'completed',
    fromIdx: number,
    toIdx: number
  ) => {
    const targetList = group === 'pending' ? [...pendingSteps] : [...completedSteps];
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
      // Synthetic pointer events may skip capture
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
          <button
            type="button"
            aria-label={`Eliminar ${step.title}`}
            onClick={() => onDeleteRoutineStep(step.id)}
            className="icon-btn"
            style={{ width: '30px', height: '30px', flexShrink: 0 }}
          >
            <Trash2 size={13} />
          </button>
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

  return (
    <>
      {/* Tarjeta de Enfoque Diario + Racha y Semana */}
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
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--ink-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Constancia semanal
            </span>
            <div
              style={{
                fontSize: '1.1rem',
                fontWeight: 600,
                marginTop: '2px',
                color: 'var(--ink-charcoal)',
              }}
            >
              {doneRoutines} de {totalRoutines} pasos de rutina hoy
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

        <div className="progress-track" style={{ marginBottom: '14px' }}>
          <div
            className={`progress-fill ${routinePercent === 100 ? 'done' : ''}`}
            style={{ width: `${routinePercent}%` }}
          />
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
              color: 'var(--ink-muted)',
            }}
          >
            {editRoutineMode ? 'Listo' : 'Quitar pasos'}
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
        onToggleKeepAwake={onToggleKeepAwake}
        onAddSteps={onAddSteps}
        onSetExactSteps={onSetExactSteps}
        onUpdateStepGoal={onUpdateStepGoal}
      />

      {/* Botón Sereno de Rescate Anti-Scroll */}
      <button
        id="btn-quick-antiscroll"
        type="button"
        onClick={onOpenAntiScrollPause}
        className="sand-banner"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          textAlign: 'left',
          width: '100%',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '11px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-defined)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--slate)',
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
                color: 'var(--ink-charcoal)',
              }}
            >
              ¿Sentís impulso de abrir redes?
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)' }}>
              Tocá acá para hacer una pausa de 30 seg y recuperar el foco
            </div>
          </div>
        </div>
        {todayRecord.scrollImpulsesPaused > 0 && (
          <span className="quiet-badge slate tabular">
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
            Orar / anotar →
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
                        ? `${val} / máx ${goal.targetValue} ${goal.unit}`
                        : `${val} / ${goal.targetValue} ${goal.unit}`}
                    </div>
                  </div>

                  {goal.kind === 'check' ? (
                    <button
                      id={`quick-goal-toggle-${goal.id}`}
                      type="button"
                      onClick={() => onQuickGoalDelta(goal.id, val >= 1 ? -1 : 1)}
                      className={val >= 1 ? 'btn-slate-tint' : 'btn-soft'}
                      style={{ padding: '6px 11px' }}
                    >
                      <Check size={14} />
                      {val >= 1 ? 'Hecho' : 'Marcar'}
                    </button>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {val > 0 && (
                        <button
                          type="button"
                          onClick={() => onQuickGoalDelta(goal.id, -goal.stepIncrement)}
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
                        onClick={() => onQuickGoalDelta(goal.id, goal.stepIncrement)}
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
    </>
  );
};
