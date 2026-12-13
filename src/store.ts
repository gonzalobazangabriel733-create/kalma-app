import type { DailyRecord, Goal, GoalCategory, KalmaState } from './types';

export const STORAGE_KEY = 'kalma_nordic_pwa_v1';

export function getTodayISO(offsetDays = 0): string {
  const now = new Date();
  if (offsetDays !== 0) {
    now.setDate(now.getDate() + offsetDays);
  }
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLast7Days(): { iso: string; label: string; isToday: boolean }[] {
  const labels = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const result: { iso: string; label: string; isToday: boolean }[] = [];
  for (let i = -6; i <= 0; i++) {
    const dt = new Date();
    dt.setDate(dt.getDate() + i);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    result.push({
      iso: `${y}-${m}-${d}`,
      label: labels[dt.getDay()],
      isToday: i === 0,
    });
  }
  return result;
}

export const CATEGORY_LABELS: Record<GoalCategory, string> = {
  espiritual: 'Buscar a Dios',
  lectura: 'Lectura',
  'anti-scroll': 'Menos Scroll',
  rutina: 'Disciplina',
  salud: 'Ejercicio y Salud',
  enfoque: 'Enfoque',
  otro: 'Personal',
};

export interface DevotionalPassage {
  reference: string;
  text: string;
  prompt: string;
}

export const DEVOTIONAL_PASSAGES: DevotionalPassage[] = [
  {
    reference: 'Lamentaciones 3:22–23',
    text: 'Por la misericordia de Jehová no hemos sido consumidos, porque nunca decayeron sus misericordias. Nuevas son cada mañana; grande es tu fidelidad.',
    prompt: '¿Qué carga de ayer podés entregar hoy a Dios para empezar esta mañana con paz?',
  },
  {
    reference: 'Salmos 46:10',
    text: 'Estad quietos, y conoced que yo soy Dios.',
    prompt: 'Antes de mirar pantallas o notificaciones, regalate dos minutos de silencio delante de Dios.',
  },
  {
    reference: '2 Timoteo 1:7',
    text: 'Porque no nos ha dado Dios espíritu de cobardía, sino de poder, de amor y de dominio propio.',
    prompt: 'La disciplina nace del dominio propio: ¿en qué pequeña decisión de hoy vas a elegir propósito sobre impulso?',
  },
  {
    reference: 'Proverbios 4:23',
    text: 'Sobre toda cosa guardada, guarda tu corazón; porque de él mana la vida.',
    prompt: 'Lo que consumimos moldea el corazón. Cuidá hoy tus ojos y tu atención del ruido innecesario.',
  },
  {
    reference: 'Salmos 119:105',
    text: 'Lámpara es a mis pies tu palabra, y lumbrera a mi camino.',
    prompt: 'No hace falta tener todo el año resuelto; basta con dar el paso fiel que Dios ilumina hoy.',
  },
  {
    reference: 'Filipenses 4:6–7',
    text: 'Por nada estéis afanosos, sino sean conocidas vuestras peticiones delante de Dios en toda oración y ruego, con acción de gracias.',
    prompt: 'Anotá un motivo concreto de gratitud y una petición sincera para presentar hoy en oración.',
  },
  {
    reference: 'Colosenses 3:23',
    text: 'Y todo lo que hagáis, hacedlo de corazón, como para el Señor y no para los hombres.',
    prompt: 'Tu rutina cotidiana —estudiar, trabajar, entrenar, descansar— también puede ser una forma de honrar a Dios.',
  },
];

export function getPassageForToday(): DevotionalPassage {
  const now = new Date();
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000
  );
  return DEVOTIONAL_PASSAGES[dayOfYear % DEVOTIONAL_PASSAGES.length];
}

export interface GoalTemplate {
  title: string;
  category: GoalCategory;
  kind: 'check' | 'target' | 'limit';
  targetValue: number;
  unit: string;
  stepIncrement: number;
  why: string;
}

export const GOAL_TEMPLATES: GoalTemplate[] = [
  {
    title: 'Hacer ejercicio físico',
    category: 'salud',
    kind: 'target',
    targetValue: 30,
    unit: 'min',
    stepIncrement: 10,
    why: 'Cuidar el cuerpo y ganar energía limpia sin pantallas.',
  },
  {
    title: 'Salir a caminar al aire libre',
    category: 'salud',
    kind: 'target',
    targetValue: 20,
    unit: 'min',
    stepIncrement: 10,
    why: 'Despejar la mente y conectar con el día real.',
  },
  {
    title: 'Hidratación consciente',
    category: 'salud',
    kind: 'target',
    targetValue: 8,
    unit: 'vasos',
    stepIncrement: 1,
    why: 'Mantener claridad mental y vitalidad durante el día.',
  },
  {
    title: 'Primera hora del día sin redes',
    category: 'anti-scroll',
    kind: 'check',
    targetValue: 1,
    unit: 'vez',
    stepIncrement: 1,
    why: 'Empezar la mañana con intención propia y no reaccionando al algoritmo.',
  },
  {
    title: 'Lectura bíblica / meditación',
    category: 'espiritual',
    kind: 'target',
    targetValue: 1,
    unit: 'capítulo',
    stepIncrement: 1,
    why: 'Alimentar el espíritu todos los días con constancia.',
  },
  {
    title: 'Bloque de estudio o trabajo profundo',
    category: 'enfoque',
    kind: 'target',
    targetValue: 50,
    unit: 'min',
    stepIncrement: 25,
    why: 'Avanzar en lo importante sin multitarea.',
  },
];

export const STEP_GOAL_ID = 'goal-pasos';

export function createInitialState(): KalmaState {
  const today = getTodayISO();
  return {
    userName: '',
    theme: 'nordic',
    stepGoal: 8000,
    pedometerGranted: false,
    goals: [
      {
        id: 'goal-dios',
        title: 'Buscar a Dios (oración y Palabra)',
        category: 'espiritual',
        kind: 'check',
        targetValue: 1,
        unit: 'vez',
        stepIncrement: 1,
        why: 'Poner a Dios en primer lugar antes del ruido del día.',
        createdAt: today,
      },
      {
        id: 'goal-lectura',
        title: 'Hábito de lectura diaria',
        category: 'lectura',
        kind: 'target',
        targetValue: 15,
        unit: 'págs',
        stepIncrement: 5,
        why: 'Reemplazar estímulos rápidos por sabiduría y concentración profunda.',
        createdAt: today,
      },
      {
        id: 'goal-scroll',
        title: 'Límite máximo de scroll en redes',
        category: 'anti-scroll',
        kind: 'limit',
        targetValue: 45,
        unit: 'min',
        stepIncrement: 10,
        why: 'Recuperar mi tiempo, mi atención y mi paz mental.',
        createdAt: today,
      },
      {
        id: STEP_GOAL_ID,
        title: 'Objetivo diario de pasos',
        category: 'salud',
        kind: 'target',
        targetValue: 8000,
        unit: 'pasos',
        stepIncrement: 1000,
        why: 'Mantener el cuerpo en movimiento y despejar la mente lejos de pantallas.',
        createdAt: today,
      },
      {
        id: 'goal-disciplina',
        title: 'Dormir dejando el celular lejos',
        category: 'rutina',
        kind: 'check',
        targetValue: 1,
        unit: 'vez',
        stepIncrement: 1,
        why: 'Cerrar el día en calma para sostener la rutina mañana.',
        createdAt: today,
      },
    ],
    routines: [
      {
        id: 'rut-m1',
        period: 'manana',
        title: 'Despertar sin abrir redes sociales',
        durationHint: '15 min',
      },
      {
        id: 'rut-m2',
        period: 'manana',
        title: 'Oración y lectura devocional',
        durationHint: '10 min',
        linkedGoalId: 'goal-dios',
      },
      {
        id: 'rut-m3',
        period: 'manana',
        title: 'Definir la prioridad principal del día',
        durationHint: '5 min',
      },
      {
        id: 'rut-t1',
        period: 'tarde',
        title: 'Bloque de enfoque sin notificaciones',
        durationHint: '25 min',
      },
      {
        id: 'rut-t2',
        period: 'tarde',
        title: 'Pausa consciente lejos de pantallas',
        durationHint: '10 min',
      },
      {
        id: 'rut-n1',
        period: 'noche',
        title: 'Leer páginas del libro actual',
        durationHint: '20 min',
      },
      {
        id: 'rut-n2',
        period: 'noche',
        title: 'Agradecer a Dios por el día y descansar',
        durationHint: '5 min',
        linkedGoalId: 'goal-disciplina',
      },
    ],
    books: [
      {
        id: 'book-1',
        title: 'Hábitos Atómicos',
        author: 'James Clear',
        currentPage: 20,
        totalPages: 320,
        notes: 'Pequeñas mejoras diarias del 1% construyen una disciplina duradera.',
        completed: false,
      },
    ],
    activeBookId: 'book-1',
    prayers: [
      {
        id: 'pray-1',
        date: today,
        type: 'oracion',
        text: 'Constancia para sostener esta nueva etapa, sabiduría en mis decisiones y menos distracción.',
        answered: false,
      },
    ],
    days: {
      [today]: {
        date: today,
        goalValues: {
          'goal-dios': 0,
          'goal-lectura': 0,
          'goal-scroll': 0,
          [STEP_GOAL_ID]: 0,
          'goal-disciplina': 0,
        },
        completedRoutines: [],
        intention: '',
        scrollImpulsesPaused: 0,
        focusMinutes: 0,
        stepsCount: 0,
      },
    },
  };
}

export function loadState(): KalmaState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as KalmaState;
    if (!parsed || !Array.isArray(parsed.goals) || !Array.isArray(parsed.routines)) {
      return createInitialState();
    }
    const stepGoal =
      typeof parsed.stepGoal === 'number' && parsed.stepGoal >= 500
        ? parsed.stepGoal
        : 8000;
    const hasStepsGoal = parsed.goals.some((g) => g.id === STEP_GOAL_ID || g.unit === 'pasos');
    const goals = hasStepsGoal
      ? parsed.goals
      : [
          ...parsed.goals,
          {
            id: STEP_GOAL_ID,
            title: 'Objetivo diario de pasos',
            category: 'salud' as const,
            kind: 'target' as const,
            targetValue: stepGoal,
            unit: 'pasos',
            stepIncrement: 1000,
            why: 'Mantener el cuerpo en movimiento y despejar la mente lejos de pantallas.',
            createdAt: getTodayISO(),
          },
        ];
    return {
      ...parsed,
      stepGoal,
      goals,
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state: KalmaState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors safely
  }
}

export function ensureDayRecord(state: KalmaState, dateISO: string): DailyRecord {
  const existing = state.days[dateISO];
  if (existing) return existing;
  return {
    date: dateISO,
    goalValues: {},
    completedRoutines: [],
    intention: '',
    scrollImpulsesPaused: 0,
    focusMinutes: 0,
    stepsCount: 0,
  };
}

export function isGoalMet(goal: Goal, rawValue: number | undefined, hasDayRecord: boolean): boolean {
  const val = rawValue ?? 0;
  if (goal.kind === 'check') {
    return val >= 1;
  }
  if (goal.kind === 'target') {
    return val >= goal.targetValue;
  }
  // Para metas de límite ('limit' como scroll): cuenta como cumplida si existe actividad ese día y se mantuvo <= límite
  if (!hasDayRecord) return false;
  return val <= goal.targetValue;
}

export function hasDayActivity(day: DailyRecord | undefined): boolean {
  if (!day) return false;
  if (day.completedRoutines.length > 0) return true;
  if (day.scrollImpulsesPaused > 0 || day.focusMinutes > 0) return true;
  if (day.intention && day.intention.trim().length > 0) return true;
  return Object.values(day.goalValues).some((v) => v > 0);
}

/**
 * Calcula la racha de días consecutivos con disciplina activa (al menos 1 paso de rutina o 1 meta cumplida).
 */
export function calculateDisciplineStreak(state: KalmaState): number {
  let streak = 0;
  for (let offset = 0; offset >= -365; offset--) {
    const iso = getTodayISO(offset);
    const day = state.days[iso];
    const active = hasDayActivity(day);
    if (active) {
      streak++;
    } else {
      // Si hoy todavía recién empieza y ayer sí hubo disciplina, mantenemos visible la racha de ayer
      if (offset === 0) continue;
      break;
    }
  }
  return streak;
}
