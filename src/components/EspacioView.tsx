import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Heart,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { BookItem, DailyRecord, KalmaState, PrayerNote } from '../types';
import {
  BIBLE_PLANS,
  DEVOTIONAL_PASSAGES,
  getPassageForToday,
} from '../store';

interface EspacioViewProps {
  state: KalmaState;
  todayRecord: DailyRecord;
  onAddPagesToBook: (bookId: string, pages: number) => void;
  onUpdateBookNotes: (bookId: string, notes: string) => void;
  onCreateBook: (title: string, author: string, totalPages: number) => void;
  onEditBook: (
    bookId: string,
    updated: {
      title: string;
      author: string;
      currentPage: number;
      totalPages: number;
    }
  ) => void;
  onDeleteBook: (bookId: string) => void;
  onSelectActiveBook: (bookId: string) => void;
  onAddPrayerNote: (type: PrayerNote['type'], text: string) => void;
  onEditPrayerNote: (
    prayerId: string,
    updated: { type: PrayerNote['type']; text: string }
  ) => void;
  onTogglePrayerAnswered: (prayerId: string) => void;
  onDeletePrayer: (prayerId: string) => void;
  onMarkSpiritualGoalDone: () => void;
  onSelectBiblePlan: (planId: string) => void;
  onToggleBiblePlanStep: (planId: string, stepNumber: number) => void;
}

export const EspacioView: React.FC<EspacioViewProps> = ({
  state,
  todayRecord,
  onAddPagesToBook,
  onUpdateBookNotes,
  onCreateBook,
  onEditBook,
  onDeleteBook,
  onSelectActiveBook,
  onAddPrayerNote,
  onEditPrayerNote,
  onTogglePrayerAnswered,
  onDeletePrayer,
  onMarkSpiritualGoalDone,
  onSelectBiblePlan,
  onToggleBiblePlanStep,
}) => {
  const [subTab, setSubTab] = useState<'dios' | 'lectura'>('dios');

  // Devotional state
  const defaultPassage = getPassageForToday();
  const initialIdx = Math.max(
    0,
    DEVOTIONAL_PASSAGES.findIndex(
      (p) => p.reference === defaultPassage.reference
    )
  );
  const [passageIdx, setPassageIdx] = useState(initialIdx);
  const [noteType, setNoteType] = useState<PrayerNote['type']>('oracion');
  const [noteText, setNoteText] = useState('');
  const [showPlanGrid, setShowPlanGrid] = useState(false);

  // Quiet prayer mini-timer inside Devotional (2, 5, or 10 min)
  const [prayerTimerSec, setPrayerTimerSec] = useState<number | null>(null);

  // Prayer journal filter
  const [prayerFilter, setPrayerFilter] = useState<
    'todas' | 'oracion' | 'respondidas' | 'gratitud' | 'reflexion'
  >('todas');

  // Prayer inline edit state
  const [editingPrayerId, setEditingPrayerId] = useState<string | null>(null);
  const [editPrayerType, setEditPrayerType] =
    useState<PrayerNote['type']>('oracion');
  const [editPrayerText, setEditPrayerText] = useState('');

  // Book form & edit modal state
  const [showNewBook, setShowNewBook] = useState(false);
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookTotalPages, setBookTotalPages] = useState('240');

  const [editingBook, setEditingBook] = useState<BookItem | null>(null);
  const [editBookTitle, setEditBookTitle] = useState('');
  const [editBookAuthor, setEditBookAuthor] = useState('');
  const [editBookCurrentPage, setEditBookCurrentPage] = useState('0');
  const [editBookTotalPages, setEditBookTotalPages] = useState('240');

  useEffect(() => {
    if (prayerTimerSec === null) return;
    if (prayerTimerSec <= 0) {
      setPrayerTimerSec(null);
      if ((todayRecord.goalValues['goal-dios'] ?? 0) < 1) {
        onMarkSpiritualGoalDone();
      }
      return;
    }
    const id = window.setInterval(() => {
      setPrayerTimerSec((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => window.clearInterval(id);
  }, [prayerTimerSec, todayRecord.goalValues, onMarkSpiritualGoalDone]);

  const passage = DEVOTIONAL_PASSAGES[passageIdx];
  const spiritualGoalDone = (todayRecord.goalValues['goal-dios'] ?? 0) >= 1;

  // Active Bible Reading Plan
  const activePlan =
    BIBLE_PLANS.find((p) => p.id === state.activeBiblePlanId) ?? BIBLE_PLANS[0];
  const completedPlanSteps = state.biblePlansProgress?.[activePlan.id] ?? [];
  const nextPlanStep =
    activePlan.steps.find((s) => !completedPlanSteps.includes(s.stepNumber)) ??
    activePlan.steps[activePlan.steps.length - 1];
  const planPct = Math.round(
    (completedPlanSteps.length / activePlan.steps.length) * 100
  );

  const activeBook: BookItem | undefined =
    state.books.find((b) => b.id === state.activeBookId) ?? state.books[0];

  const handleSavePrayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    onAddPrayerNote(noteType, noteText.trim());
    setNoteText('');
  };

  const handleCreateBookSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookTitle.trim()) return;
    const pages = Math.max(10, Number(bookTotalPages) || 200);
    onCreateBook(bookTitle.trim(), bookAuthor.trim() || 'Autor', pages);
    setBookTitle('');
    setBookAuthor('');
    setBookTotalPages('240');
    setShowNewBook(false);
  };

  return (
    <>
      {/* Selector Buscar a Dios / Lectura */}
      <div
        className="segmented-bar"
        role="tablist"
        aria-label="Secciones de Espacio Interior"
      >
        <button
          id="subtab-dios"
          type="button"
          onClick={() => setSubTab('dios')}
          className={`segment-btn ${subTab === 'dios' ? 'active' : ''}`}
        >
          <Heart size={15} />
          Buscar a Dios
        </button>
        <button
          id="subtab-lectura"
          type="button"
          onClick={() => setSubTab('lectura')}
          className={`segment-btn ${subTab === 'lectura' ? 'active' : ''}`}
        >
          <BookOpen size={15} />
          Hábito de Lectura
        </button>
      </div>

      {subTab === 'dios' ? (
        <>
          {/* Tarjeta Devocional y Meditación */}
          <section className="nordic-card" aria-label="Lectura devocional">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '10px',
              }}
            >
              <span className="quiet-badge slate">
                <Sparkles size={12} />
                Palabra y quietud
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <button
                  type="button"
                  aria-label="Pasaje anterior"
                  onClick={() =>
                    setPassageIdx(
                      (i) =>
                        (i - 1 + DEVOTIONAL_PASSAGES.length) %
                        DEVOTIONAL_PASSAGES.length
                    )
                  }
                  className="icon-btn"
                  style={{ width: '30px', height: '30px' }}
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  type="button"
                  aria-label="Siguiente pasaje"
                  onClick={() =>
                    setPassageIdx((i) => (i + 1) % DEVOTIONAL_PASSAGES.length)
                  }
                  className="icon-btn"
                  style={{ width: '30px', height: '30px' }}
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>

            <blockquote className="serif-quote" style={{ fontSize: '1.14rem' }}>
              “{passage.text}”
            </blockquote>
            <div
              style={{
                marginTop: '8px',
                fontSize: '0.8rem',
                fontWeight: 600,
                color: 'var(--slate)',
              }}
            >
              {passage.reference}
            </div>

            <div
              className="sand-banner"
              style={{
                marginTop: '14px',
                padding: '11px 13px',
                fontSize: '0.82rem',
              }}
            >
              <strong
                style={{
                  display: 'block',
                  marginBottom: '3px',
                  color: 'var(--ink-charcoal)',
                }}
              >
                Para meditar hoy:
              </strong>
              <span style={{ color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
                {passage.prompt}
              </span>
            </div>

            {/* Tiempo de quietud / oración silenciosa */}
            <div
              style={{
                marginTop: '12px',
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--bg-page)',
                border: '1px solid var(--border-hairline)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <span
                style={{
                  fontSize: '0.77rem',
                  fontWeight: 600,
                  color: 'var(--ink-secondary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <Clock size={13} color="var(--slate)" />
                {prayerTimerSec !== null
                  ? `En quietud: ${String(Math.floor(prayerTimerSec / 60)).padStart(
                      2,
                      '0'
                    )}:${String(prayerTimerSec % 60).padStart(2, '0')}`
                  : 'Orar en silencio:'}
              </span>

              {prayerTimerSec !== null ? (
                <button
                  type="button"
                  onClick={() => setPrayerTimerSec(null)}
                  className="btn-soft"
                  style={{ padding: '4px 9px', fontSize: '0.73rem' }}
                >
                  Finalizar
                </button>
              ) : (
                <div style={{ display: 'flex', gap: '5px' }}>
                  {[2, 5, 10].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPrayerTimerSec(m * 60)}
                      className="btn-soft"
                      style={{ padding: '4px 8px', fontSize: '0.73rem' }}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              id="btn-complete-devotional"
              type="button"
              onClick={onMarkSpiritualGoalDone}
              className={spiritualGoalDone ? 'btn-slate-tint' : 'btn-primary'}
              style={{ width: '100%', marginTop: '12px' }}
            >
              <Check size={16} />
              {spiritualGoalDone
                ? 'Tiempo con Dios registrado hoy'
                : 'Registrar mi tiempo con Dios hoy'}
            </button>
          </section>

          {/* PLANES GUIADOS DE LECTURA BÍBLICA (SIN FECHAS NI CULPA) */}
          <section
            className="nordic-card"
            aria-label="Planes guiados de lectura bíblica"
          >
            <div className="section-header">
              <h2
                className="section-title"
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <Compass size={16} color="var(--slate)" />
                Planes bíblicos paso a paso
              </h2>
              <span className="section-meta">
                {completedPlanSteps.length}/{activePlan.steps.length} ({planPct}%)
              </span>
            </div>

            <div className="pill-strip" style={{ marginBottom: '12px' }}>
              {BIBLE_PLANS.map((plan) => (
                <button
                  key={plan.id}
                  id={`btn-plan-${plan.id}`}
                  type="button"
                  onClick={() => onSelectBiblePlan(plan.id)}
                  className={`filter-pill ${
                    activePlan.id === plan.id ? 'active' : ''
                  }`}
                >
                  {plan.title}
                </button>
              ))}
            </div>

            <div className="progress-track" style={{ marginBottom: '12px' }}>
              <div
                className={`progress-fill ${planPct === 100 ? 'done' : ''}`}
                style={{ width: `${planPct}%` }}
              />
            </div>

            <div
              style={{
                padding: '12px 13px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--bg-page)',
                border: '1px solid var(--border-hairline)',
                marginBottom: '10px',
              }}
            >
              <div
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  color: 'var(--slate)',
                }}
              >
                {completedPlanSteps.length === activePlan.steps.length
                  ? 'Plan completado'
                  : `Siguiente lectura • Paso ${nextPlanStep.stepNumber}`}
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '1.15rem',
                  fontWeight: 500,
                  marginTop: '3px',
                  color: 'var(--ink-charcoal)',
                }}
              >
                {nextPlanStep.reference}
              </div>
              <div
                style={{
                  fontSize: '0.8rem',
                  color: 'var(--ink-secondary)',
                  marginTop: '3px',
                }}
              >
                {nextPlanStep.focus}
              </div>

              {completedPlanSteps.length < activePlan.steps.length && (
                <button
                  id="btn-complete-next-bible-step"
                  type="button"
                  onClick={() =>
                    onToggleBiblePlanStep(activePlan.id, nextPlanStep.stepNumber)
                  }
                  className="btn-slate-tint"
                  style={{ marginTop: '10px', width: '100%' }}
                >
                  <Check size={15} />
                  Marcar {nextPlanStep.reference} como leído
                </button>
              )}
            </div>

            <button
              id="btn-toggle-bible-grid"
              type="button"
              onClick={() => setShowPlanGrid((v) => !v)}
              style={{
                fontSize: '0.76rem',
                fontWeight: 600,
                color: 'var(--ink-muted)',
              }}
            >
              {showPlanGrid
                ? 'Ocultar lista de capítulos ↑'
                : 'Ver todos los capítulos del plan ↓'}
            </button>

            {showPlanGrid && (
              <div
                style={{
                  marginTop: '10px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, 1fr)',
                  gap: '6px',
                }}
              >
                {activePlan.steps.map((st) => {
                  const done = completedPlanSteps.includes(st.stepNumber);
                  return (
                    <button
                      key={st.stepNumber}
                      type="button"
                      title={`${st.reference}: ${st.focus}`}
                      onClick={() =>
                        onToggleBiblePlanStep(activePlan.id, st.stepNumber)
                      }
                      className="tabular"
                      style={{
                        height: '32px',
                        borderRadius: '8px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: done
                          ? 'var(--lichen-tint)'
                          : 'var(--bg-page)',
                        color: done ? 'var(--lichen)' : 'var(--ink-secondary)',
                        border: `1px solid ${
                          done ? 'var(--lichen-border)' : 'var(--border-hairline)'
                        }`,
                      }}
                    >
                      {st.stepNumber}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Cuaderno de Oración, Gratitud y Reflexión */}
          <section
            className="nordic-card"
            aria-label="Diario de oración y gratitud"
          >
            <h2 className="section-title" style={{ marginBottom: '4px' }}>
              Cuaderno de oración y gratitud
            </h2>
            <p
              style={{
                margin: '0 0 12px',
                fontSize: '0.79rem',
                color: 'var(--ink-secondary)',
              }}
            >
              Anotá tus peticiones, agradecimientos o lo que Dios habló a tu corazón.
            </p>

            <form
              onSubmit={handleSavePrayer}
              style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
            >
              <div className="segmented-bar">
                {(
                  [
                    { key: 'oracion', label: 'Oración' },
                    { key: 'gratitud', label: 'Gratitud' },
                    { key: 'reflexion', label: 'Reflexión' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setNoteType(t.key)}
                    className={`segment-btn ${noteType === t.key ? 'active' : ''}`}
                    style={{ fontSize: '0.76rem' }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <textarea
                id="prayer-note-textarea"
                className="form-textarea"
                placeholder={
                  noteType === 'oracion'
                    ? 'Escribí acá tu petición de oración...'
                    : noteType === 'gratitud'
                    ? 'Hoy doy gracias a Dios por...'
                    : 'Una enseñanza o pensamiento para guardar...'
                }
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              />

              <button id="btn-save-prayer" type="submit" className="btn-soft">
                <Plus size={15} />
                Guardar en mi cuaderno
              </button>
            </form>

            {/* Filtros del cuaderno espiritual */}
            <div className="pill-strip" style={{ marginTop: '14px' }}>
              {(
                [
                  { key: 'todas', label: 'Todas' },
                  { key: 'oracion', label: 'Oraciones' },
                  { key: 'respondidas', label: 'Respondidas' },
                  { key: 'gratitud', label: 'Gratitud' },
                  { key: 'reflexion', label: 'Reflexión' },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setPrayerFilter(f.key)}
                  className={`filter-pill ${
                    prayerFilter === f.key ? 'active' : ''
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div
              style={{
                marginTop: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              {state.prayers
                .filter((item) => {
                  if (prayerFilter === 'todas') return true;
                  if (prayerFilter === 'respondidas')
                    return item.type === 'oracion' && Boolean(item.answered);
                  return item.type === prayerFilter;
                })
                .map((item) => {
                const isEditing = editingPrayerId === item.id;
                return (
                  <div
                    key={item.id}
                    style={{
                      padding: '12px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: item.answered
                        ? 'var(--lichen-tint)'
                        : 'var(--bg-page)',
                      border: `1px solid ${
                        item.answered
                          ? 'var(--lichen-border)'
                          : 'var(--border-hairline)'
                      }`,
                    }}
                  >
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!editPrayerText.trim()) return;
                          onEditPrayerNote(item.id, {
                            type: editPrayerType,
                            text: editPrayerText.trim(),
                          });
                          setEditingPrayerId(null);
                        }}
                        style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
                      >
                        <div className="segmented-bar">
                          {(
                            [
                              { key: 'oracion', label: 'Oración' },
                              { key: 'gratitud', label: 'Gratitud' },
                              { key: 'reflexion', label: 'Reflexión' },
                            ] as const
                          ).map((t) => (
                            <button
                              key={t.key}
                              type="button"
                              onClick={() => setEditPrayerType(t.key)}
                              className={`segment-btn ${
                                editPrayerType === t.key ? 'active' : ''
                              }`}
                              style={{ fontSize: '0.74rem' }}
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                        <textarea
                          id={`input-edit-prayer-${item.id}`}
                          className="form-textarea"
                          value={editPrayerText}
                          onChange={(e) => setEditPrayerText(e.target.value)}
                          autoFocus
                        />
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            id={`btn-save-prayer-${item.id}`}
                            type="submit"
                            className="btn-primary"
                            style={{ flex: 1, padding: '8px 12px' }}
                          >
                            Guardar cambios
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPrayerId(null)}
                            className="btn-soft"
                          >
                            Cancelar
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: '6px',
                          }}
                        >
                          <span
                            className={`quiet-badge ${
                              item.answered
                                ? 'lichen'
                                : item.type === 'gratitud'
                                ? 'lichen'
                                : 'slate'
                            }`}
                          >
                            {item.type === 'oracion'
                              ? item.answered
                                ? 'Oración respondida'
                                : 'Oración activa'
                              : item.type === 'gratitud'
                              ? 'Gratitud'
                              : 'Reflexión'}
                          </span>
                          <span
                            style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}
                          >
                            {item.date}
                          </span>
                        </div>

                        <p
                          style={{
                            margin: '0 0 8px',
                            fontSize: '0.86rem',
                            lineHeight: 1.45,
                            color: 'var(--ink-charcoal)',
                          }}
                        >
                          {item.text}
                        </p>

                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          {item.type === 'oracion' ? (
                            <button
                              type="button"
                              onClick={() => onTogglePrayerAnswered(item.id)}
                              style={{
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                color: item.answered
                                  ? 'var(--lichen)'
                                  : 'var(--slate)',
                              }}
                            >
                              {item.answered
                                ? '✓ Respondida'
                                : 'Marcar como respondida'}
                            </button>
                          ) : (
                            <span />
                          )}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <button
                              id={`prayer-edit-${item.id}`}
                              type="button"
                              aria-label="Modificar nota"
                              title="Modificar nota"
                              onClick={() => {
                                setEditingPrayerId(item.id);
                                setEditPrayerType(item.type);
                                setEditPrayerText(item.text);
                              }}
                              style={{ color: 'var(--ink-muted)' }}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              aria-label="Borrar nota"
                              title="Borrar nota"
                              onClick={() => onDeletePrayer(item.id)}
                              style={{ color: 'var(--ink-muted)' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        <>
          {/* Sección Hábito de Lectura */}
          {activeBook && (
            <section className="nordic-card" aria-label="Libro actual">
              <div className="section-header" style={{ alignItems: 'center' }}>
                <span className="quiet-badge slate">Leyendo actualmente</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="section-meta">
                    {Math.min(
                      100,
                      Math.round(
                        (activeBook.currentPage /
                          Math.max(1, activeBook.totalPages)) *
                          100
                      )
                    )}
                    %
                  </span>
                  <button
                    id="btn-edit-active-book"
                    type="button"
                    aria-label="Modificar libro actual"
                    title="Modificar título, autor o página"
                    onClick={() => {
                      setEditingBook(activeBook);
                      setEditBookTitle(activeBook.title);
                      setEditBookAuthor(activeBook.author);
                      setEditBookCurrentPage(String(activeBook.currentPage));
                      setEditBookTotalPages(String(activeBook.totalPages));
                    }}
                    className="icon-btn"
                    style={{ width: '30px', height: '30px' }}
                  >
                    <Pencil size={13} />
                  </button>
                </div>
              </div>

              <h2
                style={{
                  margin: '2px 0 2px',
                  fontFamily: 'var(--font-serif)',
                  fontSize: '1.3rem',
                  fontWeight: 500,
                }}
              >
                {activeBook.title}
              </h2>
              <div
                style={{
                  fontSize: '0.82rem',
                  color: 'var(--ink-secondary)',
                  marginBottom: '14px',
                }}
              >
                {activeBook.author}
              </div>

              <div
                className="progress-track"
                style={{ marginBottom: '10px', height: '8px' }}
              >
                <div
                  className={`progress-fill ${activeBook.completed ? 'done' : ''}`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (activeBook.currentPage /
                          Math.max(1, activeBook.totalPages)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '12px',
                }}
              >
                <span
                  className="tabular"
                  style={{ fontSize: '0.84rem', fontWeight: 600 }}
                >
                  Página {activeBook.currentPage} de {activeBook.totalPages}
                </span>
                <span style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                  {activeBook.completed
                    ? '¡Libro terminado!'
                    : (() => {
                        const readingGoal = state.goals.find(
                          (g) => g.category === 'lectura' && g.kind === 'target'
                        );
                        const pace = Math.max(5, readingGoal?.targetValue ?? 15);
                        const remaining = Math.max(
                          0,
                          activeBook.totalPages - activeBook.currentPage
                        );
                        const daysLeft = Math.ceil(remaining / pace);
                        return `~${daysLeft} ${
                          daysLeft === 1 ? 'día' : 'días'
                        } a ${pace} págs/día`;
                      })()}
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr',
                  gap: '8px',
                }}
              >
                <button
                  id="btn-read-plus-2"
                  type="button"
                  onClick={() => onAddPagesToBook(activeBook.id, 2)}
                  className="btn-soft"
                >
                  +2 págs
                </button>
                <button
                  id="btn-read-plus-5"
                  type="button"
                  onClick={() => onAddPagesToBook(activeBook.id, 5)}
                  className="btn-slate-tint"
                >
                  +5 págs
                </button>
                <button
                  id="btn-read-plus-10"
                  type="button"
                  onClick={() => onAddPagesToBook(activeBook.id, 10)}
                  className="btn-primary"
                >
                  +10 págs
                </button>
              </div>

              <div className="form-field" style={{ marginTop: '16px' }}>
                <label className="form-label" htmlFor="book-notes-textarea">
                  Ideas clave y apuntes de este libro
                </label>
                <textarea
                  id="book-notes-textarea"
                  className="form-textarea"
                  placeholder="Anotá frases o aprendizajes que no quieras olvidar..."
                  value={activeBook.notes}
                  onChange={(e) =>
                    onUpdateBookNotes(activeBook.id, e.target.value)
                  }
                />
              </div>
            </section>
          )}

          {/* Estantería / Agregar otro libro */}
          <section className="nordic-card" aria-label="Mi biblioteca">
            <div className="section-header">
              <h3 className="section-title">Mi biblioteca</h3>
              <button
                id="btn-toggle-new-book"
                type="button"
                onClick={() => setShowNewBook((v) => !v)}
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: 'var(--slate)',
                }}
              >
                {showNewBook ? 'Cancelar' : '+ Nuevo libro'}
              </button>
            </div>

            {showNewBook && (
              <form
                onSubmit={handleCreateBookSubmit}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  marginBottom: '14px',
                  paddingBottom: '14px',
                  borderBottom: '1px solid var(--border-hairline)',
                }}
              >
                <input
                  id="input-book-title"
                  type="text"
                  className="form-input"
                  placeholder="Título del libro (ej. Mero Cristianismo, Biblia, etc.)"
                  value={bookTitle}
                  onChange={(e) => setBookTitle(e.target.value)}
                  required
                />
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1.4fr 1fr',
                    gap: '8px',
                  }}
                >
                  <input
                    id="input-book-author"
                    type="text"
                    className="form-input"
                    placeholder="Autor"
                    value={bookAuthor}
                    onChange={(e) => setBookAuthor(e.target.value)}
                  />
                  <input
                    id="input-book-pages"
                    type="number"
                    min={10}
                    className="form-input"
                    placeholder="Páginas totales"
                    value={bookTotalPages}
                    onChange={(e) => setBookTotalPages(e.target.value)}
                  />
                </div>
                <button
                  id="btn-save-new-book"
                  type="submit"
                  className="btn-primary"
                >
                  Empezar este libro
                </button>
              </form>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {state.books.map((book) => {
                const isSelected = activeBook?.id === book.id;
                return (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => onSelectActiveBook(book.id)}
                    className="check-row"
                    style={{
                      borderColor: isSelected
                        ? 'var(--slate)'
                        : 'var(--border-hairline)',
                      backgroundColor: isSelected
                        ? 'var(--slate-tint)'
                        : 'var(--bg-page)',
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                        {book.title}
                      </div>
                      <div
                        style={{
                          fontSize: '0.75rem',
                          color: 'var(--ink-secondary)',
                        }}
                      >
                        {book.author} •{' '}
                        <span className="tabular">
                          {book.currentPage}/{book.totalPages} págs
                        </span>
                      </div>
                    </div>
                    {book.completed ? (
                      <span className="quiet-badge lichen">Terminado</span>
                    ) : isSelected ? (
                      <span className="quiet-badge slate">Activo</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* Modal para Modificar un Libro sin borrarlo */}
      {editingBook && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-edit-book-title"
          onClick={() => setEditingBook(null)}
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
                id="modal-edit-book-title"
                className="section-title"
                style={{ fontSize: '1.06rem' }}
              >
                Modificar libro
              </h3>
              <button
                type="button"
                onClick={() => setEditingBook(null)}
                className="btn-soft"
                style={{ padding: '6px 10px' }}
              >
                Cerrar
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!editBookTitle.trim()) return;
                const total = Math.max(1, Number(editBookTotalPages) || 200);
                const current = Math.max(
                  0,
                  Math.min(total, Number(editBookCurrentPage) || 0)
                );
                onEditBook(editingBook.id, {
                  title: editBookTitle.trim(),
                  author: editBookAuthor.trim() || 'Autor',
                  currentPage: current,
                  totalPages: total,
                });
                setEditingBook(null);
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div className="form-field">
                <label className="form-label" htmlFor="input-edit-book-title">
                  Título del libro
                </label>
                <input
                  id="input-edit-book-title"
                  type="text"
                  className="form-input"
                  value={editBookTitle}
                  onChange={(e) => setEditBookTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="input-edit-book-author">
                  Autor
                </label>
                <input
                  id="input-edit-book-author"
                  type="text"
                  className="form-input"
                  value={editBookAuthor}
                  onChange={(e) => setEditBookAuthor(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <div className="form-field">
                  <label className="form-label" htmlFor="input-edit-book-current">
                    Página actual
                  </label>
                  <input
                    id="input-edit-book-current"
                    type="number"
                    min={0}
                    className="form-input"
                    value={editBookCurrentPage}
                    onChange={(e) => setEditBookCurrentPage(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label" htmlFor="input-edit-book-total">
                    Páginas totales
                  </label>
                  <input
                    id="input-edit-book-total"
                    type="number"
                    min={1}
                    className="form-input"
                    value={editBookTotalPages}
                    onChange={(e) => setEditBookTotalPages(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  id="btn-save-edited-book"
                  type="submit"
                  className="btn-primary"
                  style={{ flex: 1 }}
                >
                  Guardar cambios
                </button>
                {state.books.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteBook(editingBook.id);
                      setEditingBook(null);
                    }}
                    className="btn-soft"
                    style={{ color: 'var(--clay)' }}
                  >
                    Eliminar
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
