export type TabKey = 'hoy' | 'metas' | 'calendario' | 'espacio' | 'calma';

export type ThemePreference = 'nordic' | 'night' | 'auto';

export type AmbientSoundKey = 'none' | 'rain' | 'brown' | 'wind';

export type GoalCategory =
  | 'espiritual'
  | 'lectura'
  | 'anti-scroll'
  | 'rutina'
  | 'salud'
  | 'enfoque'
  | 'otro';

export type GoalKind = 'check' | 'target' | 'limit';

export interface Goal {
  id: string;
  title: string;
  category: GoalCategory;
  kind: GoalKind;
  targetValue: number;
  unit: string;
  stepIncrement: number;
  why?: string;
  createdAt: string;
  archived?: boolean;
}

export type RoutinePeriod = 'manana' | 'tarde' | 'noche';

export interface RoutineStep {
  id: string;
  period: RoutinePeriod;
  title: string;
  durationHint?: string;
  linkedGoalId?: string;
}

export interface BookItem {
  id: string;
  title: string;
  author: string;
  currentPage: number;
  totalPages: number;
  notes: string;
  completed: boolean;
}

export interface PrayerNote {
  id: string;
  date: string;
  type: 'oracion' | 'gratitud' | 'reflexion';
  text: string;
  answered?: boolean;
}

export type ScrollTriggerKey = 'inercia' | 'cansancio' | 'ansiedad' | 'cama';

export interface NightClosure {
  gratitude: string;
  tomorrowPriority: string;
  phoneAway: boolean;
  completed: boolean;
}

export interface IfThenRule {
  id: string;
  ifTrigger: string;
  thenAction: string;
}

export interface ReminderSettings {
  enabled: boolean;
  morningTime: string; // HH:MM
  afternoonTime: string; // HH:MM
  nightTime: string; // HH:MM
}

export interface DailyRecord {
  date: string; // YYYY-MM-DD
  goalValues: Record<string, number>;
  completedRoutines: string[];
  intention?: string;
  scrollImpulsesPaused: number;
  focusMinutes: number;
  blockedMinutes?: number;
  stepsCount?: number;
  triggerCounts?: Partial<Record<ScrollTriggerKey, number>>;
  nightClosure?: NightClosure;
}

export interface KalmaState {
  userName: string;
  theme: ThemePreference;
  stepGoal: number;
  pedometerGranted?: boolean;
  reminders: ReminderSettings;
  goals: Goal[];
  routines: RoutineStep[];
  books: BookItem[];
  activeBookId: string | null;
  prayers: PrayerNote[];
  biblePlansProgress: Record<string, number[]>;
  activeBiblePlanId: string;
  ifThenRules: IfThenRule[];
  blockedApps: string[];
  days: Record<string, DailyRecord>;
}
