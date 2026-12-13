import React from 'react';
import { BookOpen, Footprints, Heart, Lock, ShieldCheck, Target } from 'lucide-react';
import type { KalmaState } from '../types';
import {
  SCROLL_TRIGGER_LABELS,
  getTwoDayRuleStatus,
  getWeeklyHarvest,
} from '../store';

interface WeeklySummaryModalProps {
  state: KalmaState;
  onClose: () => void;
}

export const WeeklySummaryModal: React.FC<WeeklySummaryModalProps> = ({
  state,
  onClose,
}) => {
  const harvest = getWeeklyHarvest(state);
  const twoDay = getTwoDayRuleStatus(state);

  const metrics = [
    {
      label: 'Días con disciplina',
      value: `${harvest.activeDays} / 7`,
      sub: `Racha resiliente: ${twoDay.resilientStreak} d`,
      icon: <Target size={16} color="var(--slate)" />,
    },
    {
      label: 'Buscar a Dios',
      value: `${harvest.daysSeekingGod} ${
        harvest.daysSeekingGod === 1 ? 'día' : 'días'
      }`,
      sub: 'Oración y Palabra',
      icon: <Heart size={16} color="var(--lichen)" />,
    },
    {
      label: 'Páginas leídas',
      value: `${harvest.pagesRead}`,
      sub: 'Lectura acumulada',
      icon: <BookOpen size={16} color="var(--slate)" />,
    },
    {
      label: 'Pasos caminados',
      value: harvest.stepsWalked.toLocaleString('es-AR'),
      sub: `~${((harvest.stepsWalked * 0.76) / 1000).toFixed(1)} km en 7 días`,
      icon: <Footprints size={16} color="var(--lichen)" />,
    },
    {
      label: 'Foco + Bloqueo',
      value: `${harvest.focusAndBlockMinutes} min`,
      sub: 'Tiempo libre de ruido',
      icon: <Lock size={16} color="var(--slate)" />,
    },
    {
      label: 'Impulsos vencidos',
      value: `${harvest.impulsesWon}`,
      sub: 'Victorias sobre el scroll',
      icon: <ShieldCheck size={16} color="var(--lichen)" />,
    },
  ];

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="weekly-summary-title"
      onClick={onClose}
    >
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: 'var(--ink-muted)',
              }}
            >
              Últimos 7 días
            </span>
            <h3
              id="weekly-summary-title"
              className="section-title"
              style={{ fontSize: '1.12rem', marginTop: '2px' }}
            >
              Balance semanal sin ruido
            </h3>
          </div>
          <button
            id="btn-close-weekly-summary"
            type="button"
            onClick={onClose}
            className="btn-soft"
            style={{ padding: '6px 11px' }}
          >
            Cerrar
          </button>
        </div>

        <p
          style={{
            margin: 0,
            fontSize: '0.81rem',
            color: 'var(--ink-secondary)',
            lineHeight: 1.45,
          }}
        >
          La disciplina real no es perfección de un día, sino todo lo que tus pequeños hábitos construyeron esta semana:
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '10px',
          }}
        >
          {metrics.map((m) => (
            <div
              key={m.label}
              style={{
                padding: '12px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--bg-page)',
                border: '1px solid var(--border-hairline)',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    color: 'var(--ink-secondary)',
                  }}
                >
                  {m.label}
                </span>
                {m.icon}
              </div>
              <div
                className="tabular"
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '1.35rem',
                  fontWeight: 500,
                  color: 'var(--ink-charcoal)',
                }}
              >
                {m.value}
              </div>
              <div style={{ fontSize: '0.71rem', color: 'var(--ink-muted)' }}>
                {m.sub}
              </div>
            </div>
          ))}
        </div>

        {harvest.topTrigger ? (
          <div className="sand-banner" style={{ fontSize: '0.8rem' }}>
            <strong style={{ display: 'block', marginBottom: '3px' }}>
              Patrón anti-scroll detectado:
            </strong>
            <span style={{ color: 'var(--ink-secondary)' }}>
              Tu gatillo más frecuente esta semana fue{' '}
              <strong>
                {SCROLL_TRIGGER_LABELS[harvest.topTrigger.key].toLowerCase()}
              </strong>{' '}
              ({harvest.topTrigger.count}{' '}
              {harvest.topTrigger.count === 1 ? 'vez' : 'veces'}). Ajustá tus reglas “Si pasa X → Hago Y” en Calma para anticiparlo.
            </span>
          </div>
        ) : (
          <div className="sand-banner" style={{ fontSize: '0.8rem' }}>
            <span style={{ color: 'var(--ink-secondary)' }}>
              Seguí registrando en <strong>Calma</strong> cada vez que venzas el impulso de scrollear para descubrir tus horarios gatillo.
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
