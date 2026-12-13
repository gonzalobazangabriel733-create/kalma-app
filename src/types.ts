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
 * - 'target': Meta acumulativa diaria (ej. "Leer 15 páginas", "Entrenar 30 min")
 * - 'limit': Límite máximo saludable (ej. "Scroll en redes <= 45 min")
 */
export type GoalKind = 'check' | 'target' | 'limit';

export interface Goal {
  id: string;
  title: string;
  category: GoalCategory;
  kind: GoalKind;
  targetValue: number; // 1 para check, ej. 15 para páginas, 45 para límite de min de scroll
  unit: string; // 'vez', 'págs', 'min', 'vasos', 'km', etc.
  stepIncrement: number; // ej. 5 para páginas o 10 para minutos
  why?: string; // Propósito personal para mantener la disciplina
  createdAt: string;
  archived?: boolean;
}

export type RoutinePeriod = 'manana' | 'tarde' | 'noche';

export interface RoutineStep {
  id: string;
  period: RoutinePeriod;
  title: string;
  durationHint?: string; // ej. "10 min"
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
}

export interface KalmaState {
  userName: string;
  theme: 'nordic' | 'night';
  goals: Goal[];
  routines: RoutineStep[];
  books: BookItem[];
  activeBookId: string | null;
  prayers: PrayerNote[];
  days: Record<string, DailyRecord>;
}
