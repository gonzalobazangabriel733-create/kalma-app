import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Footprints,
  Heart,
  Lock,
  Moon,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { DailyRecord, KalmaState } from '../types';
import {
  STEP_GOAL_ID,
  getTodayISO,
  getTwoDayRuleStatus,
  hasDayActivity,
  isGoalMet,
} from '../store';

interface CalendarioViewProps {
  state: KalmaState;
}

interface AchievementItem {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  unitLabel: string;
  unlocked: boolean;
  icon: React.ReactNode;
}

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const WEEKDAYS_MON = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function toISODate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function formatReadableSpanishDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const formatted = new Intl.DateTimeFormat('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(dt);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export const CalendarioView: React.FC<CalendarioViewProps> = ({ state }) => {
  const todayISO = getTodayISO();
  const [todayY, todayM] = todayISO.split('-').map(Number);

  const [viewYear, setViewYear] = useState(todayY);
  const [viewMonth, setViewMonth] = useState(todayM - 1); // 0-indexed
  const [selectedISO, setSelectedISO] = useState(todayISO);
  const [achievementFilter, setAchievementFilter] = useState<
    'todos' | 'logrados' | 'pendientes'
  >('todos');

  const activeGoals = state.goals.filter((g) => !g.archived);
  const spiritualGoal = activeGoals.find((g) => g.category === 'espiritual');
  const readingGoal = activeGoals.find(
    (g) => g.category === 'lectura' && g.kind === 'target'
  );
  const totalRoutines = state.routines.length;

  const getDayLevel = (
    iso: string,
    rec: DailyRecord | undefined
  ): { level: 0 | 1 | 2 | 3; soughtGod: boolean; metGoalsCount: number } => {
    if (iso > todayISO || !rec || !hasDayActivity(rec)) {
      return { level: 0, soughtGod: false, metGoalsCount: 0 };
    }

    const routineRatio =
      totalRoutines > 0 ? rec.completedRoutines.length / totalRoutines : 0;
    const metGoalsCount = activeGoals.filter((g) => {
      const val =
        g.id === STEP_GOAL_ID || g.unit === 'pasos'
          ? rec.stepsCount ?? rec.goalValues[g.id] ?? 0
          : rec.goalValues[g.id];
      return isGoalMet(g, val, true);
    }).length;

    const soughtGod = Boolean(
      spiritualGoal && (rec.goalValues[spiritualGoal.id] ?? 0) >= 1
    );

    if (routineRatio >= 0.75 || metGoalsCount >= 3) {
      return { level: 3, soughtGod, metGoalsCount };
    }
    if (
      routineRatio >= 0.4 ||
      metGoalsCount >= 2 ||
      rec.completedRoutines.length >= 2
    ) {
      return { level: 2, soughtGod, metGoalsCount };
    }
    return { level: 1, soughtGod, metGoalsCount };
  };

  // Build Monday-first calendar cells for viewed month
  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
    const startOffset = (firstOfMonth.getDay() + 6) % 7;

    const cells: ({ day: number; iso: string } | null)[] = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({ day, iso: toISODate(viewYear, viewMonth, day) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  // Monthly totals for the currently viewed month (excluding future pre-planned days)
  const monthSummary = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;
    let activeDays = 0;
    let totalSteps = 0;
    let totalPages = 0;
    let totalFocusMin = 0;
    let godDays = 0;

    for (const [iso, rec] of Object.entries(state.days)) {
      if (!iso.startsWith(prefix) || iso > todayISO) continue;
      if (hasDayActivity(rec)) activeDays++;
      totalSteps += rec.stepsCount ?? rec.goalValues[STEP_GOAL_ID] ?? 0;
      if (readingGoal) {
        totalPages += rec.goalValues[readingGoal.id] ?? 0;
      }
      totalFocusMin += (rec.focusMinutes ?? 0) + (rec.blockedMinutes ?? 0);
      if (spiritualGoal && (rec.goalValues[spiritualGoal.id] ?? 0) >= 1) {
        godDays++;
      }
    }

    return { activeDays, totalSteps, totalPages, totalFocusMin, godDays };
  }, [state.days, viewYear, viewMonth, todayISO, readingGoal, spiritualGoal]);

  // Lifetime achievements calculation
  const achievements = useMemo<AchievementItem[]>(() => {
    const allDays = Object.values(state.days).filter((d) => d.date <= todayISO);
    const twoDay = getTwoDayRuleStatus(state);

    let totalActiveDays = 0;
    let totalImpulsesWon = 0;
    let totalBlockedMin = 0;
    let totalGodDays = 0;
    let totalPagesRead = 0;
    let stepGoalDaysMet = 0;
    let totalNightClosures = 0;

    for (const rec of allDays) {
      if (hasDayActivity(rec)) totalActiveDays++;
      totalImpulsesWon += rec.scrollImpulsesPaused ?? 0;
      totalBlockedMin += rec.blockedMinutes ?? 0;
      if (spiritualGoal && (rec.goalValues[spiritualGoal.id] ?? 0) >= 1) {
        totalGodDays++;
      }
      if (readingGoal) {
        totalPagesRead += rec.goalValues[readingGoal.id] ?? 0;
      }
      const daySteps = rec.stepsCount ?? rec.goalValues[STEP_GOAL_ID] ?? 0;
      if (daySteps >= state.stepGoal) {
        stepGoalDaysMet++;
      }
      if (rec.nightClosure?.completed) {
        totalNightClosures++;
      }
    }

    const totalBibleChapters = Object.values(state.biblePlansProgress ?? {}).reduce(
      (sum, arr) => sum + arr.length,
      0
    );
    const finishedAnyBook = state.books.some((b) => b.completed);

    return [
      {
        id: 'ach-first-step',
        title: 'Primer paso fiel',
        description: 'Registrar tu primer día con rutina o meta activa.',
        current: Math.min(1, totalActiveDays),
        target: 1,
        unitLabel: 'día',
        unlocked: totalActiveDays >= 1,
        icon: <Sparkles size={15} />,
      },
      {
        id: 'ach-self-control',
        title: 'Dominio propio',
        description: 'Vencer 5 impulsos de scroll o completar 30 min de Bloqueo Negro.',
        current:
          totalBlockedMin >= 30
            ? 5
            : Math.min(5, totalImpulsesWon),
        target: 5,
        unitLabel: 'impulsos',
        unlocked: totalImpulsesWon >= 5 || totalBlockedMin >= 30,
        icon: <Lock size={15} />,
      },
      {
        id: 'ach-streak-3',
        title: 'Constancia de 3 días',
        description: 'Sostener 3 días activos respetando la regla de nunca fallar 2 seguidos.',
        current: Math.min(3, twoDay.resilientStreak),
        target: 3,
        unitLabel: 'días',
        unlocked: twoDay.resilientStreak >= 3,
        icon: <Flame size={15} />,
      },
      {
        id: 'ach-week-7',
        title: 'Semana en disciplina',
        description: 'Acumular 7 días con progreso real en tu calendario.',
        current: Math.min(7, totalActiveDays),
        target: 7,
        unitLabel: 'días',
        unlocked: totalActiveDays >= 7,
        icon: <ShieldCheck size={15} />,
      },
      {
        id: 'ach-seeking-god',
        title: 'Corazón en quietud',
        description: 'Registrar 5 días buscando a Dios o avanzar 3 capítulos en un plan bíblico.',
        current:
          totalBibleChapters >= 3
            ? 5
            : Math.min(5, Math.max(totalGodDays, totalBibleChapters)),
        target: 5,
        unitLabel: 'días',
        unlocked: totalGodDays >= 5 || totalBibleChapters >= 3,
        icon: <Heart size={15} />,
      },
      {
        id: 'ach-reader',
        title: 'Hábito lector',
        description: 'Acumular 50 páginas leídas o terminar tu primer libro.',
        current: finishedAnyBook ? 50 : Math.min(50, totalPagesRead),
        target: 50,
        unitLabel: 'págs',
        unlocked: totalPagesRead >= 50 || finishedAnyBook,
        icon: <BookOpen size={15} />,
      },
      {
        id: 'ach-steps',
        title: 'Cuerpo en movimiento',
        description: `Alcanzar tu meta diaria de ${state.stepGoal.toLocaleString('es-AR')} pasos al menos 1 día.`,
        current: Math.min(1, stepGoalDaysMet),
        target: 1,
        unitLabel: 'día',
        unlocked: stepGoalDaysMet >= 1,
        icon: <Footprints size={15} />,
      },
      {
        id: 'ach-night-peace',
        title: 'Noches en paz',
        description: 'Completar 3 Cierres Nocturnos dejando el celular lejos.',
        current: Math.min(3, totalNightClosures),
        target: 3,
        unitLabel: 'noches',
        unlocked: totalNightClosures >= 3,
        icon: <Moon size={15} />,
      },
    ];
  }, [state, spiritualGoal, readingGoal]);

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const visibleAchievements = achievements.filter((a) => {
    if (achievementFilter === 'logrados') return a.unlocked;
    if (achievementFilter === 'pendientes') return !a.unlocked;
    return true;
  });

  const selectedRecord = state.days[selectedISO];
  const selectedDayInfo = getDayLevel(selectedISO, selectedRecord);
  const selectedSteps =
    selectedRecord?.stepsCount ?? selectedRecord?.goalValues[STEP_GOAL_ID] ?? 0;
  const selectedFocusTotal =
    (selectedRecord?.focusMinutes ?? 0) + (selectedRecord?.blockedMinutes ?? 0);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const isViewingCurrentMonth =
    viewYear === todayY && viewMonth === todayM - 1;

  return (
    <>
      {/* 1. CALENDARIO MENSUAL INTERACTIVO */}
      <section className="nordic-card" aria-label="Calendario mensual de constancia">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CalendarIcon size={16} color="var(--slate)" />
            <h2 className="section-title" style={{ fontSize: '1.02rem' }}>
              {MONTH_NAMES[viewMonth]} {viewYear}
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {!isViewingCurrentMonth && (
              <button
                id="btn-cal-jump-today"
                type="button"
                onClick={() => {
                  setViewYear(todayY);
                  setViewMonth(todayM - 1);
                  setSelectedISO(todayISO);
                }}
                className="btn-soft"
                style={{ padding: '5px 9px', fontSize: '0.73rem' }}
              >
                Hoy
              </button>
            )}
            <button
              id="btn-cal-prev-month"
              type="button"
              aria-label="Mes anterior"
              onClick={handlePrevMonth}
              className="icon-btn"
              style={{ width: '30px', height: '30px' }}
            >
              <ChevronLeft size={15} />
            </button>
            <button
              id="btn-cal-next-month"
              type="button"
              aria-label="Mes siguiente"
              onClick={handleNextMonth}
              className="icon-btn"
              style={{ width: '30px', height: '30px' }}
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

        <div className="cal-weekdays">
          {WEEKDAYS_MON.map((wd) => (
            <span key={wd}>{wd}</span>
          ))}
        </div>

        <div className="cal-grid">
          {calendarCells.map((cell, index) => {
            if (!cell) {
              return <div key={`empty-${index}`} />;
            }
            const rec = state.days[cell.iso];
            const info = getDayLevel(cell.iso, rec);
            const isToday = cell.iso === todayISO;
            const isSelected = cell.iso === selectedISO;
            const isFuture = cell.iso > todayISO;

            return (
              <button
                key={cell.iso}
                id={`cal-day-${cell.iso}`}
                type="button"
                onClick={() => setSelectedISO(cell.iso)}
                className={`cal-day-btn ${
                  info.level > 0 ? `level-${info.level}` : ''
                } ${isToday ? 'is-today' : ''} ${isSelected ? 'selected' : ''} ${
                  isFuture ? 'future' : ''
                }`}
                aria-label={`${cell.day} de ${MONTH_NAMES[viewMonth]}`}
              >
                <span>{cell.day}</span>
                {info.soughtGod && <span className="cal-spirit-dot" />}
              </button>
            );
          })}
        </div>

        {/* Leyenda y resumen del mes */}
        <div
          style={{
            marginTop: '12px',
            paddingTop: '10px',
            borderTop: '1px solid var(--border-hairline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            fontSize: '0.71rem',
            color: 'var(--ink-muted)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <span
                style={{
                  width: '9px',
                  height: '9px',
                  borderRadius: '3px',
                  backgroundColor: 'var(--slate-tint)',
                  border: '1px solid var(--slate-border)',
                }}
              />
              Parcial
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <span
                style={{
                  width: '9px',
                  height: '9px',
                  borderRadius: '3px',
                  backgroundColor: 'var(--lichen-tint)',
                  border: '1px solid var(--lichen-border)',
                }}
              />
              Firme
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <span
                style={{
                  width: '9px',
                  height: '9px',
                  borderRadius: '3px',
                  backgroundColor: 'var(--lichen)',
                }}
              />
              Completo
            </span>
          </div>
          <span className="tabular" style={{ fontWeight: 600, color: 'var(--ink-secondary)' }}>
            {monthSummary.activeDays}{' '}
            {monthSummary.activeDays === 1 ? 'día activo' : 'días activos'}
          </span>
        </div>
      </section>

      {/* 2. INSPECTOR DEL DÍA SELECCIONADO */}
      <section className="nordic-card" aria-label="Detalle del día seleccionado">
        <div className="section-header" style={{ alignItems: 'center' }}>
          <h2 className="section-title" style={{ fontSize: '0.96rem' }}>
            {formatReadableSpanishDate(selectedISO)}
          </h2>
          <span
            className={`quiet-badge ${
              selectedDayInfo.level >= 2
                ? 'lichen'
                : selectedDayInfo.level === 1
                ? 'slate'
                : ''
            }`}
          >
            {selectedDayInfo.level === 3
              ? 'Día completo'
              : selectedDayInfo.level === 2
              ? 'Día firme'
              : selectedDayInfo.level === 1
              ? 'Con avance'
              : 'Sin registro'}
          </span>
        </div>

        {!selectedRecord || !hasDayActivity(selectedRecord) ? (
          <p
            style={{
              margin: '4px 0 0',
              fontSize: '0.82rem',
              color: 'var(--ink-muted)',
              lineHeight: 1.45,
            }}
          >
            {selectedISO > todayISO
              ? 'Día futuro. Cada día es una nueva oportunidad para construir disciplina.'
              : 'No hubo registros guardados en esta fecha.'}
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '6px',
              }}
            >
              <div
                style={{
                  padding: '8px 6px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-page)',
                  border: '1px solid var(--border-hairline)',
                  textAlign: 'center',
                }}
              >
                <div className="tabular" style={{ fontSize: '0.9rem', fontWeight: 600 }}>
                  {selectedRecord.completedRoutines.length}/{totalRoutines}
                </div>
                <div style={{ fontSize: '0.67rem', color: 'var(--ink-muted)' }}>
                  Rutina
                </div>
              </div>
              <div
                style={{
                  padding: '8px 6px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-page)',
                  border: '1px solid var(--border-hairline)',
                  textAlign: 'center',
                }}
              >
                <div className="tabular" style={{ fontSize: '0.9rem', fontWeight: 600 }}>
                  {selectedSteps.toLocaleString('es-AR')}
                </div>
                <div style={{ fontSize: '0.67rem', color: 'var(--ink-muted)' }}>
                  Pasos
                </div>
              </div>
              <div
                style={{
                  padding: '8px 6px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-page)',
                  border: '1px solid var(--border-hairline)',
                  textAlign: 'center',
                }}
              >
                <div className="tabular" style={{ fontSize: '0.9rem', fontWeight: 600 }}>
                  {selectedFocusTotal}m
                </div>
                <div style={{ fontSize: '0.67rem', color: 'var(--ink-muted)' }}>
                  Foco
                </div>
              </div>
              <div
                style={{
                  padding: '8px 6px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-page)',
                  border: '1px solid var(--border-hairline)',
                  textAlign: 'center',
                }}
              >
                <div className="tabular" style={{ fontSize: '0.9rem', fontWeight: 600 }}>
                  {selectedRecord.scrollImpulsesPaused}
                </div>
                <div style={{ fontSize: '0.67rem', color: 'var(--ink-muted)' }}>
                  Anti-scroll
                </div>
              </div>
            </div>

            {selectedRecord.intention && selectedRecord.intention.trim() && (
              <div className="sand-banner" style={{ padding: '10px 12px', fontSize: '0.8rem' }}>
                <strong style={{ color: 'var(--ink-charcoal)' }}>Enfoque del día:</strong>{' '}
                <span style={{ color: 'var(--ink-secondary)' }}>
                  {selectedRecord.intention}
                </span>
              </div>
            )}

            {selectedRecord.nightClosure?.gratitude && (
              <div className="sand-banner" style={{ padding: '10px 12px', fontSize: '0.8rem' }}>
                <strong style={{ color: 'var(--ink-charcoal)' }}>Gratitud nocturna:</strong>{' '}
                <span style={{ color: 'var(--ink-secondary)' }}>
                  “{selectedRecord.nightClosure.gratitude}”
                </span>
              </div>
            )}

            {/* Resumen de metas registradas ese día */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {activeGoals.map((goal) => {
                const val =
                  goal.id === STEP_GOAL_ID || goal.unit === 'pasos'
                    ? selectedSteps
                    : selectedRecord.goalValues[goal.id] ?? 0;
                const met = isGoalMet(goal, val, true);
                return (
                  <div
                    key={goal.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      fontSize: '0.8rem',
                      padding: '6px 0',
                      borderBottom: '1px solid var(--border-hairline)',
                    }}
                  >
                    <span style={{ color: 'var(--ink-charcoal)' }}>{goal.title}</span>
                    <span
                      className="tabular"
                      style={{
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        color: met ? 'var(--lichen)' : 'var(--ink-muted)',
                      }}
                    >
                      {goal.kind === 'check'
                        ? val >= 1
                          ? '✓ Cumplida'
                          : '—'
                        : `${val.toLocaleString('es-AR')} / ${goal.targetValue.toLocaleString('es-AR')} ${goal.unit}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 3. RESUMEN ACUMULADO DEL MES */}
      <section className="nordic-card" aria-label="Acumulado del mes">
        <div className="section-header">
          <h2 className="section-title">
            Acumulado en {MONTH_NAMES[viewMonth]}
          </h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <div className="sand-banner" style={{ padding: '10px 12px' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
              Pasos totales
            </div>
            <div
              className="tabular"
              style={{ fontSize: '1.15rem', fontWeight: 600, marginTop: '2px' }}
            >
              {monthSummary.totalSteps.toLocaleString('es-AR')}
            </div>
            <div style={{ fontSize: '0.71rem', color: 'var(--ink-secondary)' }}>
              ~{((monthSummary.totalSteps * 0.76) / 1000).toFixed(1)} km caminados
            </div>
          </div>
          <div className="sand-banner" style={{ padding: '10px 12px' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
              Lectura y quietud
            </div>
            <div
              className="tabular"
              style={{ fontSize: '1.15rem', fontWeight: 600, marginTop: '2px' }}
            >
              {monthSummary.totalPages} págs
            </div>
            <div style={{ fontSize: '0.71rem', color: 'var(--ink-secondary)' }}>
              {monthSummary.godDays}{' '}
              {monthSummary.godDays === 1 ? 'día' : 'días'} buscando a Dios •{' '}
              {monthSummary.totalFocusMin}m foco
            </div>
          </div>
        </div>
      </section>

      {/* 4. LOGROS E HITOS PERSONALES */}
      <section className="nordic-card" aria-label="Logros e hitos personales">
        <div className="section-header" style={{ alignItems: 'center' }}>
          <h2
            className="section-title"
            style={{ display: 'flex', alignItems: 'center', gap: '7px' }}
          >
            <Award size={17} color="var(--slate)" />
            Mis logros
          </h2>
          <span className="quiet-badge lichen tabular">
            {unlockedCount} / {achievements.length} logrados
          </span>
        </div>

        <div className="segmented-bar" style={{ marginBottom: '12px' }}>
          {(
            [
              { key: 'todos', label: 'Todos' },
              { key: 'logrados', label: `Logrados (${unlockedCount})` },
              {
                key: 'pendientes',
                label: `En camino (${achievements.length - unlockedCount})`,
              },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              id={`btn-ach-filter-${f.key}`}
              type="button"
              onClick={() => setAchievementFilter(f.key)}
              className={`segment-btn ${
                achievementFilter === f.key ? 'active' : ''
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {visibleAchievements.length === 0 ? (
            <div
              style={{
                padding: '14px',
                textAlign: 'center',
                fontSize: '0.82rem',
                color: 'var(--ink-muted)',
              }}
            >
              Todavía no hay logros en esta vista. Cada pequeño paso diario te acerca.
            </div>
          ) : (
            visibleAchievements.map((ach) => {
              const pct = Math.min(
                100,
                Math.round((ach.current / Math.max(1, ach.target)) * 100)
              );
              return (
                <div
                  key={ach.id}
                  className={`achievement-card ${ach.unlocked ? 'unlocked' : ''}`}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        minWidth: 0,
                      }}
                    >
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '10px',
                          backgroundColor: ach.unlocked
                            ? 'var(--lichen)'
                            : 'var(--bg-sand)',
                          color: ach.unlocked
                            ? '#FCFBF8'
                            : 'var(--ink-secondary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {ach.unlocked ? <Check size={16} strokeWidth={2.7} /> : ach.icon}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: '0.88rem',
                            fontWeight: 600,
                            color: 'var(--ink-charcoal)',
                          }}
                        >
                          {ach.title}
                        </div>
                        <div
                          style={{
                            fontSize: '0.75rem',
                            color: 'var(--ink-secondary)',
                            lineHeight: 1.35,
                          }}
                        >
                          {ach.description}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`quiet-badge tabular ${
                        ach.unlocked ? 'lichen' : ''
                      }`}
                      style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                    >
                      {ach.unlocked
                        ? 'Logrado'
                        : `${ach.current}/${ach.target}`}
                    </span>
                  </div>

                  {!ach.unlocked && (
                    <div className="progress-track" style={{ height: '5px' }}>
                      <div
                        className="progress-fill"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </>
  );
};
