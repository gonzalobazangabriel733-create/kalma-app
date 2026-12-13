import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Compass,
  Moon,
  SlidersHorizontal,
  Sun,
  Target,
  Wind,
} from 'lucide-react';
import type {
  BookItem,
  Goal,
  IfThenRule,
  KalmaState,
  NightClosure,
  PrayerNote,
  ReminderSettings,
  RoutinePeriod,
  RoutineStep,
  ScrollTriggerKey,
  TabKey,
  ThemePreference,
} from './types';
import {
  STEP_GOAL_ID,
  ensureDayRecord,
  getTodayISO,
  loadState,
  resolveEffectiveTheme,
  saveState,
} from './store';
import { usePedometer } from './hooks/usePedometer';
import { kalmaNative } from './native/kalmaNative';
import { HoyView } from './components/HoyView';
import { MetasView } from './components/MetasView';
import { CalendarioView } from './components/CalendarioView';
import { EspacioView } from './components/EspacioView';
import { CalmaView } from './components/CalmaView';
import { WeeklySummaryModal } from './components/WeeklySummaryModal';
import {
  type BeforeInstallPromptEvent,
  SettingsModal,
} from './components/SettingsModal';

function formatSpanishHeaderDate(): string {
  const formatter = new Intl.DateTimeFormat('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
  return formatter.format(new Date());
}

const TAB_TITLES: Record<TabKey, string> = {
  hoy: 'Kalma',
  metas: 'Mis Metas',
  calendario: 'Calendario y Logros',
  espacio: 'Espacio Interior',
  calma: 'Calma y Foco',
};

export const App: React.FC = () => {
  const [state, setState] = useState<KalmaState>(() => loadState());
  const [activeTab, setActiveTab] = useState<TabKey>('hoy');
  const [showSettings, setShowSettings] = useState(false);
  const [showWeeklySummary, setShowWeeklySummary] = useState(false);
  const [autoStartBreathing, setAutoStartBreathing] = useState(false);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const todayISO = getTodayISO();
  const todayRecord = ensureDayRecord(state, todayISO);
  const effectiveTheme = resolveEffectiveTheme(state.theme);

  // Persist changes locally
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Apply Nordic light or Focus Black AMOLED theme + Android system bar colors
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', effectiveTheme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        effectiveTheme === 'night' ? '#08090B' : '#F6F5F0'
      );
    }
    void kalmaNative.setSystemBarTheme(effectiveTheme === 'night', false);
  }, [effectiveTheme]);

  // Listen for PWA install prompt on Android/Chrome
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Step counter handlers
  const handleAddSteps = useCallback(
    (deltaSteps: number) => {
      setState((prev) => {
        const rec = ensureDayRecord(prev, todayISO);
        const currentSteps =
          rec.stepsCount ?? rec.goalValues[STEP_GOAL_ID] ?? 0;
        const nextSteps = Math.max(0, currentSteps + deltaSteps);
        const stepGoalObj = prev.goals.find(
          (g) => g.id === STEP_GOAL_ID || g.unit === 'pasos'
        );
        const nextGoalValues = { ...rec.goalValues };
        if (stepGoalObj) {
          nextGoalValues[stepGoalObj.id] = nextSteps;
        }
        return {
          ...prev,
          days: {
            ...prev.days,
            [todayISO]: {
              ...rec,
              stepsCount: nextSteps,
              goalValues: nextGoalValues,
            },
          },
        };
      });
    },
    [todayISO]
  );

  const handleSetExactSteps = useCallback(
    (exactSteps: number) => {
      setState((prev) => {
        const rec = ensureDayRecord(prev, todayISO);
        const cleanSteps = Math.max(0, Math.round(exactSteps));
        const stepGoalObj = prev.goals.find(
          (g) => g.id === STEP_GOAL_ID || g.unit === 'pasos'
        );
        const nextGoalValues = { ...rec.goalValues };
        if (stepGoalObj) {
          nextGoalValues[stepGoalObj.id] = cleanSteps;
        }
        return {
          ...prev,
          days: {
            ...prev.days,
            [todayISO]: {
              ...rec,
              stepsCount: cleanSteps,
              goalValues: nextGoalValues,
            },
          },
        };
      });
    },
    [todayISO]
  );

  const handleHardwareStepsSynced = useCallback(
    (hardwareSteps: number) => {
      setState((prev) => {
        const rec = ensureDayRecord(prev, todayISO);
        const existing = rec.stepsCount ?? rec.goalValues[STEP_GOAL_ID] ?? 0;
        const merged = Math.max(existing, Math.round(hardwareSteps));
        if (merged === existing) return prev;
        const stepGoalObj = prev.goals.find(
          (g) => g.id === STEP_GOAL_ID || g.unit === 'pasos'
        );
        const nextGoalValues = { ...rec.goalValues };
        if (stepGoalObj) {
          nextGoalValues[stepGoalObj.id] = merged;
        }
        return {
          ...prev,
          days: {
            ...prev.days,
            [todayISO]: {
              ...rec,
              stepsCount: merged,
              goalValues: nextGoalValues,
            },
          },
        };
      });
    },
    [todayISO]
  );

  const handleUpdateStepGoal = useCallback((newGoal: number) => {
    const cleanTarget = Math.max(500, Math.round(newGoal));
    setState((prev) => ({
      ...prev,
      stepGoal: cleanTarget,
      goals: prev.goals.map((g) =>
        g.id === STEP_GOAL_ID || g.unit === 'pasos'
          ? { ...g, targetValue: cleanTarget }
          : g
      ),
    }));
  }, []);

  const {
    sensorStatus,
    sensorHint,
    keepAwake,
    startPedometer,
    stopPedometer,
    toggleKeepAwake,
    syncNativeHardwareSteps,
  } = usePedometer({
    onStepsDetected: handleAddSteps,
    onHardwareStepsSynced: handleHardwareStepsSynced,
  });

  const handleStartSensor = async () => {
    const granted = await startPedometer();
    if (granted) {
      setState((prev) => ({ ...prev, pedometerGranted: true }));
    }
  };

  const handleTriggerInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const handleQuickToggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: effectiveTheme === 'nordic' ? 'night' : 'nordic',
    }));
  };

  const handleSetThemePreference = (theme: ThemePreference) => {
    setState((prev) => ({ ...prev, theme }));
  };

  const handleUpdateUserName = (userName: string) => {
    setState((prev) => ({ ...prev, userName }));
  };

  const handleUpdateReminders = (reminders: ReminderSettings) => {
    setState((prev) => ({ ...prev, reminders }));
    void kalmaNative.scheduleDailyReminders(reminders);
  };

  // Routine handlers
  const handleToggleRoutine = (stepId: string) => {
    setState((prev) => {
      const rec = ensureDayRecord(prev, todayISO);
      const exists = rec.completedRoutines.includes(stepId);
      const nextCompleted = exists
        ? rec.completedRoutines.filter((id) => id !== stepId)
        : [...rec.completedRoutines, stepId];

      const step = prev.routines.find((r) => r.id === stepId);
      const nextGoalValues = { ...rec.goalValues };
      if (step?.linkedGoalId) {
        const linkedGoal = prev.goals.find((g) => g.id === step.linkedGoalId);
        if (linkedGoal && linkedGoal.kind === 'check') {
          nextGoalValues[linkedGoal.id] = exists ? 0 : 1;
        }
      }

      return {
        ...prev,
        days: {
          ...prev.days,
          [todayISO]: {
            ...rec,
            completedRoutines: nextCompleted,
            goalValues: nextGoalValues,
          },
        },
      };
    });
  };

  const handleReorderPeriodRoutines = (
    period: RoutinePeriod,
    orderedIds: string[]
  ) => {
    setState((prev) => {
      const periodMap = new Map(
        prev.routines.filter((r) => r.period === period).map((r) => [r.id, r])
      );
      const reorderedForPeriod: RoutineStep[] = [];
      for (const id of orderedIds) {
        const item = periodMap.get(id);
        if (item) {
          reorderedForPeriod.push(item);
          periodMap.delete(id);
        }
      }
      for (const leftover of periodMap.values()) {
        reorderedForPeriod.push(leftover);
      }

      let cursor = 0;
      const nextRoutines = prev.routines.map((r) => {
        if (r.period !== period) return r;
        const replacement = reorderedForPeriod[cursor];
        cursor++;
        return replacement;
      });

      return {
        ...prev,
        routines: nextRoutines,
      };
    });
  };

  const handleAddRoutineStep = (
    period: RoutinePeriod,
    title: string,
    durationHint: string
  ) => {
    const newStep: RoutineStep = {
      id: `rut-${Date.now()}`,
      period,
      title,
      durationHint: durationHint || undefined,
    };
    setState((prev) => ({
      ...prev,
      routines: [...prev.routines, newStep],
    }));
  };

  const handleEditRoutineStep = (
    stepId: string,
    updated: { title: string; durationHint?: string; period: RoutinePeriod }
  ) => {
    setState((prev) => ({
      ...prev,
      routines: prev.routines.map((r) =>
        r.id === stepId
          ? {
              ...r,
              title: updated.title,
              durationHint: updated.durationHint,
              period: updated.period,
            }
          : r
      ),
    }));
  };

  const handleDeleteRoutineStep = (stepId: string) => {
    setState((prev) => ({
      ...prev,
      routines: prev.routines.filter((r) => r.id !== stepId),
    }));
  };

  const handleUpdateIntentionForDate = (dateISO: string, text: string) => {
    setState((prev) => {
      const rec = ensureDayRecord(prev, dateISO);
      return {
        ...prev,
        days: {
          ...prev.days,
          [dateISO]: { ...rec, intention: text },
        },
      };
    });
  };

  // Night Closure handler
  const handleCompleteNightClosure = (closure: NightClosure) => {
    const tomorrowISO = getTodayISO(1);
    setState((prev) => {
      const rec = ensureDayRecord(prev, todayISO);
      const tomorrowRec = ensureDayRecord(prev, tomorrowISO);
      const nextGoalValues = { ...rec.goalValues };

      if (closure.phoneAway) {
        const sleepGoal = prev.goals.find((g) => g.id === 'goal-disciplina');
        if (sleepGoal) {
          nextGoalValues[sleepGoal.id] = 1;
        }
      }

      const nextPrayers =
        closure.gratitude.length > 0
          ? [
              {
                id: `pray-night-${Date.now()}`,
                date: todayISO,
                type: 'gratitud' as const,
                text: closure.gratitude,
              },
              ...prev.prayers,
            ]
          : prev.prayers;

      return {
        ...prev,
        theme: prev.theme === 'auto' ? 'auto' : 'night',
        prayers: nextPrayers,
        days: {
          ...prev.days,
          [todayISO]: {
            ...rec,
            goalValues: nextGoalValues,
            nightClosure: closure,
          },
          [tomorrowISO]: {
            ...tomorrowRec,
            intention: closure.tomorrowPriority || tomorrowRec.intention,
          },
        },
      };
    });
  };

  // Goal handlers (for today or retroactive date from Calendar)
  const handleUpdateGoalForDate = (
    dateISO: string,
    goalId: string,
    delta: number
  ) => {
    setState((prev) => {
      const rec = ensureDayRecord(prev, dateISO);
      const goal = prev.goals.find((g) => g.id === goalId);
      const isStepGoal = goalId === STEP_GOAL_ID || goal?.unit === 'pasos';
      const current = isStepGoal
        ? rec.stepsCount ?? rec.goalValues[goalId] ?? 0
        : rec.goalValues[goalId] ?? 0;

      const nextVal =
        goal?.kind === 'check'
          ? Math.max(0, Math.min(1, current + delta))
          : Math.max(0, current + delta);

      return {
        ...prev,
        days: {
          ...prev.days,
          [dateISO]: {
            ...rec,
            stepsCount: isStepGoal ? nextVal : rec.stepsCount,
            goalValues: {
              ...rec.goalValues,
              [goalId]: nextVal,
            },
          },
        },
      };
    });
  };

  const handleUpdateGoalValue = (goalId: string, delta: number) => {
    handleUpdateGoalForDate(todayISO, goalId, delta);
  };

  const handleCreateGoal = (newGoalData: Omit<Goal, 'id' | 'createdAt'>) => {
    const newGoal: Goal = {
      ...newGoalData,
      id: `goal-${Date.now()}`,
      createdAt: todayISO,
    };
    setState((prev) => ({
      ...prev,
      goals: [...prev.goals, newGoal],
    }));
  };

  const handleEditGoal = (
    goalId: string,
    updated: Omit<Goal, 'id' | 'createdAt'>
  ) => {
    setState((prev) => {
      const isStepGoal = goalId === STEP_GOAL_ID || updated.unit === 'pasos';
      return {
        ...prev,
        stepGoal: isStepGoal
          ? Math.max(500, updated.targetValue)
          : prev.stepGoal,
        goals: prev.goals.map((g) =>
          g.id === goalId ? { ...g, ...updated } : g
        ),
      };
    });
  };

  const handleDeleteGoal = (goalId: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== goalId),
    }));
  };

  // Reading, Bible Plans & Devotional handlers
  const handleAddPagesToBook = (bookId: string, pages: number) => {
    setState((prev) => {
      const nextBooks = prev.books.map((b) => {
        if (b.id !== bookId) return b;
        const updatedPage = Math.min(b.totalPages, b.currentPage + pages);
        return {
          ...b,
          currentPage: updatedPage,
          completed: updatedPage >= b.totalPages,
        };
      });

      const readingGoal = prev.goals.find(
        (g) => !g.archived && g.category === 'lectura' && g.kind === 'target'
      );
      const rec = ensureDayRecord(prev, todayISO);
      const nextGoalValues = { ...rec.goalValues };
      if (readingGoal) {
        nextGoalValues[readingGoal.id] =
          (nextGoalValues[readingGoal.id] ?? 0) + pages;
      }

      return {
        ...prev,
        books: nextBooks,
        days: {
          ...prev.days,
          [todayISO]: {
            ...rec,
            goalValues: nextGoalValues,
          },
        },
      };
    });
  };

  const handleUpdateBookNotes = (bookId: string, notes: string) => {
    setState((prev) => ({
      ...prev,
      books: prev.books.map((b) => (b.id === bookId ? { ...b, notes } : b)),
    }));
  };

  const handleCreateBook = (
    title: string,
    author: string,
    totalPages: number
  ) => {
    const newBook: BookItem = {
      id: `book-${Date.now()}`,
      title,
      author,
      currentPage: 0,
      totalPages,
      notes: '',
      completed: false,
    };
    setState((prev) => ({
      ...prev,
      books: [newBook, ...prev.books],
      activeBookId: newBook.id,
    }));
  };

  const handleEditBook = (
    bookId: string,
    updated: {
      title: string;
      author: string;
      currentPage: number;
      totalPages: number;
    }
  ) => {
    setState((prev) => ({
      ...prev,
      books: prev.books.map((b) =>
        b.id === bookId
          ? {
              ...b,
              title: updated.title,
              author: updated.author,
              currentPage: updated.currentPage,
              totalPages: updated.totalPages,
              completed: updated.currentPage >= updated.totalPages,
            }
          : b
      ),
    }));
  };

  const handleDeleteBook = (bookId: string) => {
    setState((prev) => {
      const remaining = prev.books.filter((b) => b.id !== bookId);
      const nextActive =
        prev.activeBookId === bookId
          ? remaining[0]?.id ?? null
          : prev.activeBookId;
      return {
        ...prev,
        books: remaining,
        activeBookId: nextActive,
      };
    });
  };

  const handleSelectActiveBook = (bookId: string) => {
    setState((prev) => ({ ...prev, activeBookId: bookId }));
  };

  const handleAddPrayerNote = (type: PrayerNote['type'], text: string) => {
    const note: PrayerNote = {
      id: `pray-${Date.now()}`,
      date: todayISO,
      type,
      text,
      answered: false,
    };
    setState((prev) => ({
      ...prev,
      prayers: [note, ...prev.prayers],
    }));
  };

  const handleEditPrayerNote = (
    prayerId: string,
    updated: { type: PrayerNote['type']; text: string }
  ) => {
    setState((prev) => ({
      ...prev,
      prayers: prev.prayers.map((p) =>
        p.id === prayerId
          ? { ...p, type: updated.type, text: updated.text }
          : p
      ),
    }));
  };

  const handleTogglePrayerAnswered = (prayerId: string) => {
    setState((prev) => ({
      ...prev,
      prayers: prev.prayers.map((p) =>
        p.id === prayerId ? { ...p, answered: !p.answered } : p
      ),
    }));
  };

  const handleDeletePrayer = (prayerId: string) => {
    setState((prev) => ({
      ...prev,
      prayers: prev.prayers.filter((p) => p.id !== prayerId),
    }));
  };

  const handleMarkSpiritualGoalDone = () => {
    setState((prev) => {
      const rec = ensureDayRecord(prev, todayISO);
      const spiritualGoal = prev.goals.find(
        (g) => !g.archived && g.category === 'espiritual'
      );
      const nextGoalValues = { ...rec.goalValues };
      if (spiritualGoal) {
        const cur = nextGoalValues[spiritualGoal.id] ?? 0;
        nextGoalValues[spiritualGoal.id] =
          spiritualGoal.kind === 'check' ? (cur >= 1 ? 0 : 1) : cur + 1;
      }
      return {
        ...prev,
        days: {
          ...prev.days,
          [todayISO]: {
            ...rec,
            goalValues: nextGoalValues,
          },
        },
      };
    });
  };

  const handleSelectBiblePlan = (planId: string) => {
    setState((prev) => ({
      ...prev,
      activeBiblePlanId: planId,
    }));
  };

  const handleToggleBiblePlanStep = (planId: string, stepNumber: number) => {
    setState((prev) => {
      const currentList = prev.biblePlansProgress?.[planId] ?? [];
      const exists = currentList.includes(stepNumber);
      const nextList = exists
        ? currentList.filter((n) => n !== stepNumber)
        : [...currentList, stepNumber].sort((a, b) => a - b);

      const rec = ensureDayRecord(prev, todayISO);
      const nextGoalValues = { ...rec.goalValues };
      if (!exists) {
        const spiritualGoal = prev.goals.find(
          (g) => !g.archived && g.category === 'espiritual'
        );
        if (spiritualGoal) {
          nextGoalValues[spiritualGoal.id] =
            spiritualGoal.kind === 'check'
              ? 1
              : (nextGoalValues[spiritualGoal.id] ?? 0) + 1;
        }
      }

      return {
        ...prev,
        biblePlansProgress: {
          ...prev.biblePlansProgress,
          [planId]: nextList,
        },
        days: {
          ...prev.days,
          [todayISO]: {
            ...rec,
            goalValues: nextGoalValues,
          },
        },
      };
    });
  };

  // Focus, Blocker, Anti-Scroll Triggers & If-Then Rules handlers
  const handleRecordScrollImpulsePaused = (trigger?: ScrollTriggerKey) => {
    setState((prev) => {
      const rec = ensureDayRecord(prev, todayISO);
      const nextTriggers = { ...(rec.triggerCounts ?? {}) };
      if (trigger) {
        nextTriggers[trigger] = (nextTriggers[trigger] ?? 0) + 1;
      }
      return {
        ...prev,
        days: {
          ...prev.days,
          [todayISO]: {
            ...rec,
            scrollImpulsesPaused: rec.scrollImpulsesPaused + 1,
            triggerCounts: nextTriggers,
          },
        },
      };
    });
  };

  const handleRecordFocusMinutes = useCallback(
    (minutes: number) => {
      setState((prev) => {
        const rec = ensureDayRecord(prev, todayISO);
        return {
          ...prev,
          days: {
            ...prev.days,
            [todayISO]: {
              ...rec,
              focusMinutes: rec.focusMinutes + minutes,
            },
          },
        };
      });
    },
    [todayISO]
  );

  const handleRecordBlockedMinutes = useCallback(
    (minutes: number) => {
      setState((prev) => {
        const rec = ensureDayRecord(prev, todayISO);
        return {
          ...prev,
          days: {
            ...prev.days,
            [todayISO]: {
              ...rec,
              blockedMinutes: (rec.blockedMinutes ?? 0) + minutes,
            },
          },
        };
      });
    },
    [todayISO]
  );

  const handleAddBlockedApp = (appName: string) => {
    setState((prev) => {
      if (prev.blockedApps.includes(appName)) return prev;
      return {
        ...prev,
        blockedApps: [...prev.blockedApps, appName],
      };
    });
  };

  const handleRemoveBlockedApp = (appName: string) => {
    setState((prev) => ({
      ...prev,
      blockedApps: prev.blockedApps.filter((a) => a !== appName),
    }));
  };

  const handleAddIfThenRule = (ifTrigger: string, thenAction: string) => {
    const rule: IfThenRule = {
      id: `rule-${Date.now()}`,
      ifTrigger,
      thenAction,
    };
    setState((prev) => ({
      ...prev,
      ifThenRules: [rule, ...prev.ifThenRules],
    }));
  };

  const handleEditIfThenRule = (
    ruleId: string,
    ifTrigger: string,
    thenAction: string
  ) => {
    setState((prev) => ({
      ...prev,
      ifThenRules: prev.ifThenRules.map((r) =>
        r.id === ruleId ? { ...r, ifTrigger, thenAction } : r
      ),
    }));
  };

  const handleDeleteIfThenRule = (ruleId: string) => {
    setState((prev) => ({
      ...prev,
      ifThenRules: prev.ifThenRules.filter((r) => r.id !== ruleId),
    }));
  };

  const resetScrollTop = () => {
    document.querySelector('.screen-content')?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  };

  const openAntiScrollRescue = () => {
    setAutoStartBreathing(false);
    setActiveTab('calma');
    resetScrollTop();
  };

  const handleTabSwitch = (tab: TabKey) => {
    if (tab !== 'calma') {
      setAutoStartBreathing(false);
    }
    setActiveTab(tab);
    resetScrollTop();
  };

  return (
    <div className="app-outer">
      <div className="app-shell">
        <header className="top-header">
          <div className="brand-group">
            <span className="brand-date">{formatSpanishHeaderDate()}</span>
            <h1 className="brand-title">{TAB_TITLES[activeTab]}</h1>
          </div>

          <div className="header-actions">
            <button
              id="btn-header-theme"
              type="button"
              aria-label="Cambiar entre Blanco Nórdico y Negro Foco"
              onClick={handleQuickToggleTheme}
              className="icon-btn"
              title="Cambiar entre Blanco Nórdico y Negro Foco AMOLED"
            >
              {effectiveTheme === 'nordic' ? (
                <Moon size={17} />
              ) : (
                <Sun size={17} />
              )}
            </button>
            <button
              id="btn-header-settings"
              type="button"
              aria-label="Ajustes y permisos nativos"
              onClick={() => setShowSettings(true)}
              className="icon-btn"
              title="Ajustes, permisos nativos y respaldo"
            >
              <SlidersHorizontal size={17} />
            </button>
          </div>
        </header>

        <main className="screen-content">
          {installPrompt && !kalmaNative.isNative() && (
            <div
              className="nordic-card"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                backgroundColor: 'var(--slate-tint)',
                borderColor: 'var(--slate-border)',
                padding: '12px 14px',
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
                  Instalar Kalma en tu Galaxy
                </div>
                <div
                  style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)' }}
                >
                  Agregala a tu cajón de apps para usarla a pantalla completa y sin conexión
                </div>
              </div>
              <button
                id="btn-banner-install-pwa"
                type="button"
                onClick={handleTriggerInstall}
                className="btn-primary"
                style={{ flexShrink: 0, padding: '8px 14px' }}
              >
                Instalar
              </button>
            </div>
          )}

          {activeTab === 'hoy' && (
            <HoyView
              state={state}
              todayRecord={todayRecord}
              sensorStatus={sensorStatus}
              sensorHint={sensorHint}
              keepAwake={keepAwake}
              onStartSensor={handleStartSensor}
              onStopSensor={stopPedometer}
              onSyncHardware={() => void syncNativeHardwareSteps()}
              onToggleKeepAwake={toggleKeepAwake}
              onAddSteps={handleAddSteps}
              onSetExactSteps={handleSetExactSteps}
              onUpdateStepGoal={handleUpdateStepGoal}
              onToggleRoutine={handleToggleRoutine}
              onReorderPeriodRoutines={handleReorderPeriodRoutines}
              onAddRoutineStep={handleAddRoutineStep}
              onEditRoutineStep={handleEditRoutineStep}
              onDeleteRoutineStep={handleDeleteRoutineStep}
              onUpdateIntention={(text) =>
                handleUpdateIntentionForDate(todayISO, text)
              }
              onQuickGoalDelta={handleUpdateGoalValue}
              onNavigateTab={handleTabSwitch}
              onOpenAntiScrollPause={openAntiScrollRescue}
              onOpenWeeklySummary={() => setShowWeeklySummary(true)}
              onCompleteNightClosure={handleCompleteNightClosure}
            />
          )}

          {activeTab === 'metas' && (
            <MetasView
              state={state}
              todayRecord={todayRecord}
              onUpdateGoalValue={handleUpdateGoalValue}
              onCreateGoal={handleCreateGoal}
              onEditGoal={handleEditGoal}
              onDeleteGoal={handleDeleteGoal}
            />
          )}

          {activeTab === 'calendario' && (
            <CalendarioView
              state={state}
              onUpdateGoalForDate={handleUpdateGoalForDate}
              onUpdateIntentionForDate={handleUpdateIntentionForDate}
            />
          )}

          {activeTab === 'espacio' && (
            <EspacioView
              state={state}
              todayRecord={todayRecord}
              onAddPagesToBook={handleAddPagesToBook}
              onUpdateBookNotes={handleUpdateBookNotes}
              onCreateBook={handleCreateBook}
              onEditBook={handleEditBook}
              onDeleteBook={handleDeleteBook}
              onSelectActiveBook={handleSelectActiveBook}
              onAddPrayerNote={handleAddPrayerNote}
              onEditPrayerNote={handleEditPrayerNote}
              onTogglePrayerAnswered={handleTogglePrayerAnswered}
              onDeletePrayer={handleDeletePrayer}
              onMarkSpiritualGoalDone={handleMarkSpiritualGoalDone}
              onSelectBiblePlan={handleSelectBiblePlan}
              onToggleBiblePlanStep={handleToggleBiblePlanStep}
            />
          )}

          {activeTab === 'calma' && (
            <CalmaView
              todayRecord={todayRecord}
              blockedApps={state.blockedApps}
              ifThenRules={state.ifThenRules}
              autoStartBreathing={autoStartBreathing}
              onRecordScrollImpulsePaused={handleRecordScrollImpulsePaused}
              onRecordFocusMinutes={handleRecordFocusMinutes}
              onRecordBlockedMinutes={handleRecordBlockedMinutes}
              onAddBlockedApp={handleAddBlockedApp}
              onRemoveBlockedApp={handleRemoveBlockedApp}
              onAddIfThenRule={handleAddIfThenRule}
              onEditIfThenRule={handleEditIfThenRule}
              onDeleteIfThenRule={handleDeleteIfThenRule}
            />
          )}
        </main>

        <nav className="bottom-nav" aria-label="Navegación principal">
          <button
            id="nav-tab-hoy"
            type="button"
            onClick={() => handleTabSwitch('hoy')}
            className={`nav-tab ${activeTab === 'hoy' ? 'active' : ''}`}
          >
            <span className="nav-icon-wrap">
              <Compass size={18} strokeWidth={activeTab === 'hoy' ? 2.3 : 1.9} />
            </span>
            <span>Hoy</span>
          </button>

          <button
            id="nav-tab-metas"
            type="button"
            onClick={() => handleTabSwitch('metas')}
            className={`nav-tab ${activeTab === 'metas' ? 'active' : ''}`}
          >
            <span className="nav-icon-wrap">
              <Target size={18} strokeWidth={activeTab === 'metas' ? 2.3 : 1.9} />
            </span>
            <span>Metas</span>
          </button>

          <button
            id="nav-tab-calendario"
            type="button"
            onClick={() => handleTabSwitch('calendario')}
            className={`nav-tab ${activeTab === 'calendario' ? 'active' : ''}`}
          >
            <span className="nav-icon-wrap">
              <Calendar
                size={18}
                strokeWidth={activeTab === 'calendario' ? 2.3 : 1.9}
              />
            </span>
            <span>Calendario</span>
          </button>

          <button
            id="nav-tab-espacio"
            type="button"
            onClick={() => handleTabSwitch('espacio')}
            className={`nav-tab ${activeTab === 'espacio' ? 'active' : ''}`}
          >
            <span className="nav-icon-wrap">
              <BookOpen
                size={18}
                strokeWidth={activeTab === 'espacio' ? 2.3 : 1.9}
              />
            </span>
            <span>Espacio</span>
          </button>

          <button
            id="nav-tab-calma"
            type="button"
            onClick={() => handleTabSwitch('calma')}
            className={`nav-tab ${activeTab === 'calma' ? 'active' : ''}`}
          >
            <span className="nav-icon-wrap">
              <Wind size={18} strokeWidth={activeTab === 'calma' ? 2.3 : 1.9} />
            </span>
            <span>Calma</span>
          </button>
        </nav>

        {showWeeklySummary && (
          <WeeklySummaryModal
            state={state}
            onClose={() => setShowWeeklySummary(false)}
          />
        )}

        {showSettings && (
          <SettingsModal
            state={state}
            installPrompt={installPrompt}
            onClose={() => setShowSettings(false)}
            onSetThemePreference={handleSetThemePreference}
            onUpdateUserName={handleUpdateUserName}
            onUpdateReminders={handleUpdateReminders}
            onRequestStepSensor={() => void handleStartSensor()}
            onTriggerInstall={handleTriggerInstall}
            onImportState={(nextState) => setState(nextState)}
          />
        )}
      </div>
    </div>
  );
};

export default App;
