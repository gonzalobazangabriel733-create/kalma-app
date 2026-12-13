import React, { useState } from 'react';
import { Check, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import type {
  DailyRecord,
  Goal,
  GoalCategory,
  GoalKind,
  KalmaState,
} from '../types';
import {
  CATEGORY_LABELS,
  GOAL_TEMPLATES,
  type GoalTemplate,
  getLast7Days,
  isGoalMet,
} from '../store';

interface MetasViewProps {
  state: KalmaState;
  todayRecord: DailyRecord;
  onUpdateGoalValue: (goalId: string, delta: number) => void;
  onCreateGoal: (goal: Omit<Goal, 'id' | 'createdAt'>) => void;
  onEditGoal: (goalId: string, updated: Omit<Goal, 'id' | 'createdAt'>) => void;
  onDeleteGoal: (goalId: string) => void;
}

const ALL_CATEGORIES: ('todas' | GoalCategory)[] = [
  'todas',
  'espiritual',
  'lectura',
  'anti-scroll',
  'rutina',
  'salud',
  'enfoque',
  'otro',
];

export const MetasView: React.FC<MetasViewProps> = ({
  state,
  todayRecord,
  onUpdateGoalValue,
  onCreateGoal,
  onEditGoal,
  onDeleteGoal,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'todas' | GoalCategory>(
    'todas'
  );
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);

  // Form state for creating or editing a goal
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GoalCategory>('salud');
  const [kind, setKind] = useState<GoalKind>('target');
  const [targetValue, setTargetValue] = useState('30');
  const [unit, setUnit] = useState('min');
  const [stepIncrement, setStepIncrement] = useState('10');
  const [why, setWhy] = useState('');

  const weekDays = getLast7Days();
  const activeGoals = state.goals.filter((g) => !g.archived);
  const filteredGoals =
    selectedCategory === 'todas'
      ? activeGoals
      : activeGoals.filter((g) => g.category === selectedCategory);

  const openNewGoalModal = () => {
    setEditingGoalId(null);
    setTitle('');
    setCategory('salud');
    setKind('target');
    setTargetValue('30');
    setUnit('min');
    setStepIncrement('10');
    setWhy('');
    setShowGoalModal(true);
  };

  const openEditGoalModal = (goal: Goal) => {
    setEditingGoalId(goal.id);
    setTitle(goal.title);
    setCategory(goal.category);
    setKind(goal.kind);
    setTargetValue(String(goal.targetValue));
    setUnit(goal.unit);
    setStepIncrement(String(goal.stepIncrement));
    setWhy(goal.why ?? '');
    setShowGoalModal(true);
  };

  const applyTemplate = (tpl: GoalTemplate) => {
    setTitle(tpl.title);
    setCategory(tpl.category);
    setKind(tpl.kind);
    setTargetValue(String(tpl.targetValue));
    setUnit(tpl.unit);
    setStepIncrement(String(tpl.stepIncrement));
    setWhy(tpl.why);
  };

  const handleKindChange = (nextKind: GoalKind) => {
    setKind(nextKind);
    if (nextKind === 'check') {
      setTargetValue('1');
      setUnit('vez');
      setStepIncrement('1');
    } else if (nextKind === 'limit') {
      if (unit === 'vez') setUnit('min');
      if (Number(targetValue) <= 1) setTargetValue('45');
      if (Number(stepIncrement) <= 1) setStepIncrement('10');
    } else {
      if (unit === 'vez') setUnit('min');
      if (Number(targetValue) <= 1) setTargetValue('30');
      if (Number(stepIncrement) <= 1) setStepIncrement('10');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const parsedTarget = Math.max(1, Number(targetValue) || 1);
    const parsedStep = Math.max(1, Number(stepIncrement) || 1);

    const payload: Omit<Goal, 'id' | 'createdAt'> = {
      title: title.trim(),
      category,
      kind,
      targetValue: kind === 'check' ? 1 : parsedTarget,
      unit: kind === 'check' ? 'vez' : unit.trim() || 'min',
      stepIncrement: kind === 'check' ? 1 : parsedStep,
      why: why.trim() || undefined,
    };

    if (editingGoalId) {
      onEditGoal(editingGoalId, payload);
    } else {
      onCreateGoal(payload);
    }

    setEditingGoalId(null);
    setTitle('');
    setWhy('');
    setShowGoalModal(false);
  };

  return (
    <>
      {/* Cabecera de Metas + Botón Nueva Meta */}
      <section className="nordic-card" aria-label="Sistema de metas">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div>
            <h2 className="section-title" style={{ fontSize: '1.04rem' }}>
              Sistema de metas
            </h2>
            <p
              style={{
                margin: '3px 0 0',
                fontSize: '0.8rem',
                color: 'var(--ink-secondary)',
              }}
            >
              Podés sumar nuevas o tocar el lápiz para modificar cualquier meta.
            </p>
          </div>
          <button
            id="btn-open-new-goal"
            type="button"
            onClick={openNewGoalModal}
            className="btn-primary"
            style={{ flexShrink: 0 }}
          >
            <Plus size={16} />
            Sumar meta
          </button>
        </div>

        {/* Sugerencia rápida de expansión */}
        <div
          style={{
            marginTop: '14px',
            paddingTop: '12px',
            borderTop: '1px solid var(--border-hairline)',
          }}
        >
          <div
            style={{
              fontSize: '0.73rem',
              fontWeight: 600,
              color: 'var(--ink-muted)',
              marginBottom: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            <Sparkles size={12} />
            Sumar con un toque cuando quieras expandir tu rutina:
          </div>
          <div className="pill-strip">
            {GOAL_TEMPLATES.slice(0, 4).map((tpl) => {
              const alreadyExists = activeGoals.some(
                (g) => g.title.toLowerCase() === tpl.title.toLowerCase()
              );
              if (alreadyExists) return null;
              return (
                <button
                  key={tpl.title}
                  type="button"
                  onClick={() =>
                    onCreateGoal({
                      title: tpl.title,
                      category: tpl.category,
                      kind: tpl.kind,
                      targetValue: tpl.targetValue,
                      unit: tpl.unit,
                      stepIncrement: tpl.stepIncrement,
                      why: tpl.why,
                    })
                  }
                  className="btn-soft"
                  style={{
                    whiteSpace: 'nowrap',
                    fontSize: '0.76rem',
                    padding: '6px 11px',
                  }}
                >
                  + {tpl.title}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Filtro por categoría */}
      <div className="pill-strip" aria-label="Filtrar metas por área">
        {ALL_CATEGORIES.map((cat) => (
          <button
            key={cat}
            id={`filter-cat-${cat}`}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`filter-pill ${selectedCategory === cat ? 'active' : ''}`}
          >
            {cat === 'todas' ? 'Todas' : CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      {/* Lista detallada de Metas con Historial de 7 días */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {filteredGoals.map((goal) => {
          const val = todayRecord.goalValues[goal.id] ?? 0;
          const metToday = isGoalMet(goal, val, true);
          const overLimit = goal.kind === 'limit' && val > goal.targetValue;
          const pct =
            goal.kind === 'check'
              ? val >= 1
                ? 100
                : 0
              : Math.min(
                  100,
                  Math.round((val / Math.max(1, goal.targetValue)) * 100)
                );

          return (
            <article key={goal.id} className="nordic-card">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <span
                    className={`quiet-badge ${
                      overLimit ? 'clay' : metToday ? 'lichen' : 'slate'
                    }`}
                    style={{ marginBottom: '6px' }}
                  >
                    {CATEGORY_LABELS[goal.category]}
                    {goal.kind === 'limit' ? ' • Límite diario' : ''}
                  </span>
                  <h3
                    style={{
                      margin: 0,
                      fontSize: '0.96rem',
                      fontWeight: 600,
                      color: 'var(--ink-charcoal)',
                    }}
                  >
                    {goal.title}
                  </h3>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                  <button
                    id={`goal-edit-${goal.id}`}
                    type="button"
                    aria-label={`Modificar meta ${goal.title}`}
                    title="Modificar meta"
                    onClick={() => openEditGoalModal(goal)}
                    className="icon-btn"
                    style={{ width: '32px', height: '32px' }}
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Eliminar meta ${goal.title}`}
                    title="Eliminar meta"
                    onClick={() => onDeleteGoal(goal.id)}
                    className="icon-btn"
                    style={{ width: '32px', height: '32px' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              {goal.why && (
                <p
                  style={{
                    margin: '6px 0 12px',
                    fontSize: '0.79rem',
                    color: 'var(--ink-secondary)',
                    lineHeight: 1.4,
                  }}
                >
                  “{goal.why}”
                </p>
              )}

              {/* Controles de progreso del día */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  marginTop: goal.why ? 0 : '10px',
                  marginBottom: '10px',
                }}
              >
                <div
                  className="tabular"
                  style={{ fontSize: '0.86rem', fontWeight: 600 }}
                >
                  {goal.kind === 'check' ? (
                    <span
                      style={{
                        color: val >= 1 ? 'var(--lichen)' : 'var(--ink-muted)',
                      }}
                    >
                      {val >= 1 ? 'Cumplida hoy' : 'Sin marcar hoy'}
                    </span>
                  ) : goal.kind === 'limit' ? (
                    <span
                      style={{
                        color: overLimit ? 'var(--clay)' : 'var(--ink-charcoal)',
                      }}
                    >
                      {val.toLocaleString('es-AR')} {goal.unit} usados de{' '}
                      {goal.targetValue.toLocaleString('es-AR')} {goal.unit} máx.
                    </span>
                  ) : (
                    <span>
                      {val.toLocaleString('es-AR')} /{' '}
                      {goal.targetValue.toLocaleString('es-AR')} {goal.unit}
                    </span>
                  )}
                </div>

                {goal.kind === 'check' ? (
                  <button
                    id={`goal-card-toggle-${goal.id}`}
                    type="button"
                    onClick={() => onUpdateGoalValue(goal.id, val >= 1 ? -1 : 1)}
                    className={val >= 1 ? 'btn-slate-tint' : 'btn-primary'}
                    style={{ padding: '7px 14px' }}
                  >
                    <Check size={14} />
                    {val >= 1 ? 'Completada' : 'Cumplir hoy'}
                  </button>
                ) : (
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => onUpdateGoalValue(goal.id, -goal.stepIncrement)}
                      className="btn-soft"
                      disabled={val <= 0}
                      style={{ opacity: val <= 0 ? 0.45 : 1 }}
                    >
                      −{goal.stepIncrement.toLocaleString('es-AR')}
                    </button>
                    <button
                      id={`goal-card-inc-${goal.id}`}
                      type="button"
                      onClick={() => onUpdateGoalValue(goal.id, goal.stepIncrement)}
                      className="btn-slate-tint"
                    >
                      +{goal.stepIncrement.toLocaleString('es-AR')} {goal.unit}
                    </button>
                  </div>
                )}
              </div>

              {goal.kind !== 'check' && (
                <div className="progress-track" style={{ marginBottom: '12px' }}>
                  <div
                    className={`progress-fill ${
                      overLimit
                        ? 'warn'
                        : metToday && goal.kind === 'target'
                        ? 'done'
                        : ''
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              )}

              {/* Mini seguimiento de los últimos 7 días */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: '10px',
                  borderTop: '1px solid var(--border-hairline)',
                }}
              >
                <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                  Últimos 7 días
                </span>
                <div style={{ display: 'flex', gap: '5px' }}>
                  {weekDays.map((d) => {
                    const dayRec = state.days[d.iso];
                    const hasRec = Boolean(
                      dayRec && Object.keys(dayRec.goalValues).length > 0
                    );
                    const dVal = dayRec?.goalValues[goal.id];
                    const met =
                      goal.kind === 'limit'
                        ? dVal !== undefined &&
                          dVal <= goal.targetValue &&
                          (d.isToday || hasRec)
                        : isGoalMet(goal, dVal, hasRec);

                    return (
                      <div
                        key={d.iso}
                        title={`${d.label}: ${dVal ?? 0} ${goal.unit}`}
                        style={{
                          width: '22px',
                          height: '22px',
                          borderRadius: '6px',
                          fontSize: '0.65rem',
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: met
                            ? 'var(--lichen-tint)'
                            : 'var(--bg-sand)',
                          color: met ? 'var(--lichen)' : 'var(--ink-muted)',
                          border: d.isToday
                            ? '1px solid var(--slate)'
                            : '1px solid transparent',
                        }}
                      >
                        {d.label[0]}
                      </div>
                    );
                  })}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Modal Bottom Sheet para Crear o Modificar una Meta */}
      {showGoalModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-new-goal-title"
          onClick={() => setShowGoalModal(false)}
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
                id="modal-new-goal-title"
                className="section-title"
                style={{ fontSize: '1.08rem' }}
              >
                {editingGoalId ? 'Modificar meta' : 'Crear nueva meta'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGoalModal(false)}
                className="btn-soft"
                style={{ padding: '6px 10px' }}
              >
                Cerrar
              </button>
            </div>

            {!editingGoalId && (
              <div>
                <div className="form-label" style={{ marginBottom: '6px' }}>
                  Ideas rápidas (tocá para autocompletar):
                </div>
                <div className="pill-strip">
                  {GOAL_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.title}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className="btn-soft"
                      style={{ whiteSpace: 'nowrap', fontSize: '0.75rem' }}
                    >
                      {tpl.title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div className="form-field">
                <label className="form-label" htmlFor="goal-title-input">
                  Nombre de la meta
                </label>
                <input
                  id="goal-title-input"
                  type="text"
                  className="form-input"
                  placeholder="Ej: Hacer ejercicio, Estudiar inglés, Orar a la noche..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="goal-category-select">
                  Área de vida
                </label>
                <select
                  id="goal-category-select"
                  className="form-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as GoalCategory)}
                >
                  {(Object.keys(CATEGORY_LABELS) as GoalCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <span className="form-label">Tipo de seguimiento</span>
                <div className="segmented-bar">
                  <button
                    type="button"
                    onClick={() => handleKindChange('check')}
                    className={`segment-btn ${kind === 'check' ? 'active' : ''}`}
                  >
                    Check diario
                  </button>
                  <button
                    type="button"
                    onClick={() => handleKindChange('target')}
                    className={`segment-btn ${kind === 'target' ? 'active' : ''}`}
                  >
                    Acumular meta
                  </button>
                  <button
                    type="button"
                    onClick={() => handleKindChange('limit')}
                    className={`segment-btn ${kind === 'limit' ? 'active' : ''}`}
                  >
                    Límite máx.
                  </button>
                </div>
              </div>

              {kind !== 'check' && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 1fr',
                    gap: '8px',
                  }}
                >
                  <div className="form-field">
                    <label className="form-label" htmlFor="goal-target-input">
                      {kind === 'limit' ? 'Máximo' : 'Objetivo'}
                    </label>
                    <input
                      id="goal-target-input"
                      type="number"
                      min={1}
                      className="form-input"
                      value={targetValue}
                      onChange={(e) => setTargetValue(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="goal-unit-input">
                      Unidad
                    </label>
                    <input
                      id="goal-unit-input"
                      type="text"
                      className="form-input"
                      placeholder="min, págs, km"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="goal-step-input">
                      Botón +
                    </label>
                    <input
                      id="goal-step-input"
                      type="number"
                      min={1}
                      className="form-input"
                      value={stepIncrement}
                      onChange={(e) => setStepIncrement(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="form-field">
                <label className="form-label" htmlFor="goal-why-input">
                  ¿Por qué es importante para vos? (opcional)
                </label>
                <input
                  id="goal-why-input"
                  type="text"
                  className="form-input"
                  placeholder="Tu motivo personal cuando falte motivación..."
                  value={why}
                  onChange={(e) => setWhy(e.target.value)}
                />
              </div>

              <button
                id="btn-submit-new-goal"
                type="submit"
                className="btn-primary"
              >
                {editingGoalId ? 'Guardar cambios' : 'Guardar meta en mi rutina'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
