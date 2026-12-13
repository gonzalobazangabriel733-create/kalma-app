export type TabKey = 'hoy' | 'metas' | 'espacio' | 'calma';

export type GoalCategory =
  | 'espiritual'
  | 'lectura'
  | 'anti-scroll'
  | 'rutina'
  | 'salud'
  | 'enfoque'
  | 'otro';

/**
 * - 'check': Hábito diario binario (ej. "Tiempo con Dios y oración", "Hacer ejercicio")
 * - 'target': Meta acumulativa diaria (ej. "Leer 15 páginas", "Caminar 8000 pasos")
 * - 'limit': Límite máximo saludable (ej. "Scroll en redes <= 45 min")
 */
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

export interface DailyRecord {
  date: string; // YYYY-MM-DD
  goalValues: Record<string, number>;
  completedRoutines: string[]; // RoutineStep IDs
  intention?: string;
  scrollImpulsesPaused: number;
  focusMinutes: number;
  stepsCount?: number;
}

export interface KalmaState {
  userName: string;
  theme: 'nordic' | 'night';
  stepGoal: number;
  pedometerGranted?: boolean;
  goals: Goal[];
  routines: RoutineStep[];
  books: BookItem[];
  activeBookId: string | null;
  prayers: PrayerNote[];
  days: Record<string, DailyRecord>;
}
