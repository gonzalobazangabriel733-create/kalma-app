import React, { useState } from 'react';
import { Footprints, Pause, Play, SlidersHorizontal, Sun } from 'lucide-react';
import type { SensorStatus } from '../hooks/usePedometer';

interface StepCounterCardProps {
  stepsToday: number;
  stepGoal: number;
  sensorStatus: SensorStatus;
  sensorHint: string;
  keepAwake: boolean;
  onStartSensor: () => void;
  onStopSensor: () => void;
  onToggleKeepAwake: () => void;
  onAddSteps: (delta: number) => void;
  onSetExactSteps: (exact: number) => void;
  onUpdateStepGoal: (newGoal: number) => void;
}

const STEP_GOAL_PRESETS = [6000, 8000, 10000, 12000];

export const StepCounterCard: React.FC<StepCounterCardProps> = ({
  stepsToday,
  stepGoal,
  sensorStatus,
  sensorHint,
  keepAwake,
  onStartSensor,
  onStopSensor,
  onToggleKeepAwake,
  onAddSteps,
  onSetExactSteps,
  onUpdateStepGoal,
}) => {
  const [showConfig, setShowConfig] = useState(false);
  const [customGoalInput, setCustomGoalInput] = useState(String(stepGoal));
  const [manualTotalInput, setManualTotalInput] = useState('');

  const pct = Math.min(100, Math.round((stepsToday / Math.max(1, stepGoal)) * 100));
  const goalMet = stepsToday >= stepGoal;
  // ~0.76m average stride length, ~0.042 kcal/step
  const kmEstimated = ((stepsToday * 0.76) / 1000).toFixed(2);
  const kcalEstimated = Math.round(stepsToday * 0.042);

  const handleSaveCustomGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.max(500, Number(customGoalInput) || 8000);
    onUpdateStepGoal(parsed);
  };

  const handleSyncTotal = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.max(0, Number(manualTotalInput));
    if (!Number.isNaN(parsed) && manualTotalInput.trim() !== '') {
      onSetExactSteps(parsed);
      setManualTotalInput('');
      setShowConfig(false);
    }
  };

  return (
    <section className="nordic-card" aria-label="Contador de pasos diario">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          marginBottom: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '10px',
              backgroundColor: goalMet ? 'var(--lichen-tint)' : 'var(--slate-tint)',
              color: goalMet ? 'var(--lichen)' : 'var(--slate)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Footprints size={17} />
          </div>
          <div style={{ minWidth: 0 }}>
            <h2 className="section-title" style={{ whiteSpace: 'nowrap' }}>
              Contador de pasos
            </h2>
            <div style={{ fontSize: '0.73rem', color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
              {kmEstimated} km • ~{kcalEstimated} kcal
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          {sensorStatus === 'listening' && (
            <span className="quiet-badge lichen" style={{ whiteSpace: 'nowrap' }}>
              <span className="sensor-dot" />
              Activo
            </span>
          )}
          <button
            id="btn-step-config"
            type="button"
            aria-label="Configurar objetivo o sincronizar pasos"
            onClick={() => {
              setCustomGoalInput(String(stepGoal));
              setShowConfig((v) => !v);
            }}
            className="icon-btn"
            style={{ width: '32px', height: '32px' }}
          >
            <SlidersHorizontal size={14} />
          </button>
        </div>
      </div>

      {/* Lectura principal de pasos */}
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          marginBottom: '8px',
        }}
      >
        <div className="tabular">
          <span
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: '1.75rem',
              fontWeight: 500,
              color: 'var(--ink-charcoal)',
              letterSpacing: '-0.02em',
            }}
          >
            {stepsToday.toLocaleString('es-AR')}
          </span>
          <span
            style={{
              fontSize: '0.82rem',
              color: 'var(--ink-muted)',
              marginLeft: '6px',
            }}
          >
            / {stepGoal.toLocaleString('es-AR')} pasos
          </span>
        </div>
        <span
          className="tabular"
          style={{
            fontSize: '0.78rem',
            fontWeight: 600,
            color: goalMet ? 'var(--lichen)' : 'var(--slate)',
          }}
        >
          {pct}%
        </span>
      </div>

      <div className="progress-track" style={{ marginBottom: '12px', height: '7px' }}>
        <div
          className={`progress-fill ${goalMet ? 'done' : ''}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Botón de Permiso / Sensor en vivo + Botones rápidos */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {sensorStatus === 'listening' ? (
          <>
            <button
              id="btn-stop-step-sensor"
              type="button"
              onClick={onStopSensor}
              className="btn-slate-tint"
              style={{ flex: 1 }}
            >
              <Pause size={14} />
              Pausar sensor
            </button>
            <button
              id="btn-walk-wakelock"
              type="button"
              onClick={onToggleKeepAwake}
              className={keepAwake ? 'btn-primary' : 'btn-soft'}
              title="Mantiene activo el conteo durante una caminata sin suspender la pantalla"
            >
              <Sun size={14} />
              {keepAwake ? 'Modo caminata ON' : 'Modo caminata'}
            </button>
          </>
        ) : (
          <>
            <button
              id="btn-start-step-sensor"
              type="button"
              onClick={onStartSensor}
              className="btn-primary"
              style={{ flex: 1 }}
            >
              <Play size={14} />
              {sensorStatus === 'requesting'
                ? 'Solicitando permiso...'
                : 'Activar sensor del teléfono'}
            </button>
            <button
              id="btn-steps-plus-500"
              type="button"
              onClick={() => onAddSteps(500)}
              className="btn-soft"
            >
              +500
            </button>
            <button
              id="btn-steps-plus-1000"
              type="button"
              onClick={() => onAddSteps(1000)}
              className="btn-soft"
            >
              +1.000
            </button>
          </>
        )}
      </div>

      {(sensorHint || sensorStatus === 'denied') && (
        <div
          style={{
            marginTop: '10px',
            fontSize: '0.75rem',
            lineHeight: 1.4,
            color: sensorStatus === 'denied' ? 'var(--clay)' : 'var(--ink-muted)',
          }}
        >
          {sensorHint}
        </div>
      )}

      {/* Panel desplegable para cambiar Objetivo de Pasos o igualar con Samsung Health */}
      {showConfig && (
        <div
          style={{
            marginTop: '14px',
            paddingTop: '12px',
            borderTop: '1px solid var(--border-hairline)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div>
            <div className="form-label" style={{ marginBottom: '6px' }}>
              Meta diaria de pasos
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '8px' }}>
              {STEP_GOAL_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setCustomGoalInput(String(preset));
                    onUpdateStepGoal(preset);
                  }}
                  className={stepGoal === preset ? 'btn-slate-tint' : 'btn-soft'}
                  style={{ padding: '6px 10px', fontSize: '0.76rem' }}
                >
                  {preset.toLocaleString('es-AR')}
                </button>
              ))}
            </div>
            <form onSubmit={handleSaveCustomGoal} style={{ display: 'flex', gap: '8px' }}>
              <input
                id="input-custom-step-goal"
                type="number"
                min={500}
                step={500}
                className="form-input"
                value={customGoalInput}
                onChange={(e) => setCustomGoalInput(e.target.value)}
                placeholder="Meta personalizada..."
              />
              <button type="submit" className="btn-soft">
                Guardar meta
              </button>
            </form>
          </div>

          <form onSubmit={handleSyncTotal}>
            <label className="form-label" htmlFor="input-sync-samsung-health">
              Sincronizar total del día (ej. de Samsung Health si caminaste con la app cerrada)
            </label>
            <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
              <input
                id="input-sync-samsung-health"
                type="number"
                min={0}
                className="form-input"
                placeholder={`Actual: ${stepsToday} pasos`}
                value={manualTotalInput}
                onChange={(e) => setManualTotalInput(e.target.value)}
              />
              <button id="btn-apply-sync-steps" type="submit" className="btn-slate-tint">
                Actualizar
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
