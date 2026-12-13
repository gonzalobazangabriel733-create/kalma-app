import type {
  DailyRecord,
  Goal,
  GoalCategory,
  IfThenRule,
  KalmaState,
  ReminderSettings,
  ScrollTriggerKey,
  ThemePreference,
} from './types';

export const DEFAULT_REMINDERS: ReminderSettings = {
  enabled: false,
  morningTime: '07:30',
  afternoonTime: '14:30',
  nightTime: '22:15',
};

export function resolveEffectiveTheme(pref: ThemePreference): 'nordic' | 'night' {
  if (pref === 'nordic' || pref === 'night') return pref;
  const h = new Date().getHours();
  return h >= 20 || h < 7 ? 'night' : 'nordic';
}

export function getTimeGreeting(userName?: string): string {
  const h = new Date().getHours();
  const base =
    h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  const clean = userName?.trim();
  return clean ? `${base}, ${clean}` : base;
}

export const STORAGE_KEY = 'kalma_nordic_pwa_v1';
export const STEP_GOAL_ID = 'goal-pasos';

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

export const SCROLL_TRIGGER_LABELS: Record<ScrollTriggerKey, string> = {
  inercia: 'Por inercia / aburrimiento',
  cansancio: 'Cansancio mental',
  ansiedad: 'Ansiedad o estrés',
  cama: 'En la cama / noche',
};

export interface BiblePlanStep {
  stepNumber: number;
  reference: string;
  focus: string;
}

export interface BiblePlan {
  id: string;
  title: string;
  subtitle: string;
  steps: BiblePlanStep[];
}

export const BIBLE_PLANS: BiblePlan[] = [
  {
    id: 'proverbios-31',
    title: 'Proverbios en 31 pasos',
    subtitle: 'Sabiduría práctica, carácter y dominio propio (1 capítulo por día)',
    steps: Array.from({ length: 31 }, (_, i) => {
      const ch = i + 1;
      const themes: Record<number, string> = {
        1: 'El principio de la sabiduría y escuchar el buen consejo',
        2: 'Buscar el discernimiento como a un tesoro',
        3: 'Confiar en Dios de todo corazón y no en la propia prudencia',
        4: 'Guardar el corazón porque de él mana la vida',
        6: 'Vencer la pereza con constancia diaria',
        12: 'Amar la disciplina es amar el conocimiento',
        16: 'Encomendar a Dios las obras para afirmar los pensamientos',
        21: 'La diligencia frente a la prisa impulsiva',
        25: 'El hombre sin dominio propio es como ciudad sin muralla',
        31: 'Sabiduría aplicada a la vida íntegra y fiel',
      };
      return {
        stepNumber: ch,
        reference: `Proverbios ${ch}`,
        focus: themes[ch] ?? 'Sabiduría práctica para tus decisiones, palabras y hábitos de hoy',
      };
    }),
  },
  {
    id: 'juan-21',
    title: 'Evangelio de Juan (21 pasos)',
    subtitle: 'Conocer de cerca la vida, las palabras y la paz de Jesús',
    steps: Array.from({ length: 21 }, (_, i) => {
      const ch = i + 1;
      const themes: Record<number, string> = {
        1: 'El Verbo hecho carne: luz en medio de las tinieblas',
        3: 'Nacer de nuevo y el amor de Dios al mundo',
        4: 'El agua viva que sacia la sed más profunda',
        6: 'Jesús, el pan de vida',
        8: 'La verdad que nos hace verdaderamente libres',
        10: 'El Buen Pastor que da vida en abundancia',
        14: '“Mi paz os dejo, mi paz os doy”',
        15: 'Permanecer en la Vid verdadera para llevar fruto',
        17: 'La oración de Jesús por quienes creen en Él',
        20: 'Resurrección, fe y nueva esperanza',
        21: 'Restauración y el llamado simple: “Sígueme”',
      };
      return {
        stepNumber: ch,
        reference: `Juan ${ch}`,
        focus: themes[ch] ?? 'Caminar con Jesús y escuchar Su voz en lo cotidiano',
      };
    }),
  },
  {
    id: 'salmos-14',
    title: 'Salmos de Quietud (14 pasos)',
    subtitle: 'Oraciones bíblicas para calmar la mente, agradecer y fortalecer la fe',
    steps: [
      { stepNumber: 1, reference: 'Salmos 1', focus: 'Plantado junto a corrientes de aguas' },
      { stepNumber: 2, reference: 'Salmos 16', focus: 'Gozo y plenitud en la presencia de Dios' },
      { stepNumber: 3, reference: 'Salmos 19', focus: 'La perfección de la Palabra y la creación' },
      { stepNumber: 4, reference: 'Salmos 23', focus: 'Jehová es mi pastor; nada me faltará' },
      { stepNumber: 5, reference: 'Salmos 27', focus: 'Luz y confianza frente al temor' },
      { stepNumber: 6, reference: 'Salmos 34', focus: 'Buscar a Dios y gustar Su bondad' },
      { stepNumber: 7, reference: 'Salmos 37:1–11', focus: 'Deleitarse en el Señor y esperar en silencio' },
      { stepNumber: 8, reference: 'Salmos 46', focus: 'Estad quietos y conoced que Yo soy Dios' },
      { stepNumber: 9, reference: 'Salmos 51', focus: 'Crea en mí un corazón limpio y espíritu recto' },
      { stepNumber: 10, reference: 'Salmos 63', focus: 'De madrugada te buscaré; mi alma tiene sed de Ti' },
      { stepNumber: 11, reference: 'Salmos 91', focus: 'Habitar al abrigo del Altísimo' },
      { stepNumber: 12, reference: 'Salmos 103', focus: 'No olvidar ninguno de Sus beneficios' },
      { stepNumber: 13, reference: 'Salmos 121', focus: 'Mi socorro viene de Jehová' },
      { stepNumber: 14, reference: 'Salmos 139', focus: 'Conocidos y guiados por Dios en cada paso' },
    ],
  },
];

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

export const DEFAULT_IF_THEN_RULES: IfThenRule[] = [
  {
    id: 'rule-1',
    ifTrigger: 'Quiero abrir Instagram apenas me despierto',
    thenAction: 'Primero hago 2 min de oración y tomo un vaso de agua',
  },
  {
    id: 'rule-2',
    ifTrigger: 'Vuelvo cansado a la tarde y busco scrollear en el sillón',
    thenAction: 'Leo 3 páginas de mi libro o camino 10 minutos sin auriculares',
  },
  {
    id: 'rule-3',
    ifTrigger: 'Son las 23:00 y me voy a acostar',
    thenAction: 'Hago el Cierre Nocturno y dejo el S25 Ultra cargando lejos de la cama',
  },
];

export const DEFAULT_BLOCKED_APPS = [
  'Instagram',
  'TikTok',
  'YouTube Shorts',
  'X / Twitter',
];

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
    biblePlansProgress: {
      'proverbios-31': [],
      'juan-21': [],
      'salmos-14': [],
    },
    activeBiblePlanId: 'proverbios-31',
    reminders: DEFAULT_REMINDERS,
    ifThenRules: DEFAULT_IF_THEN_RULES,
    blockedApps: DEFAULT_BLOCKED_APPS,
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
        blockedMinutes: 0,
        stepsCount: 0,
        triggerCounts: {},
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
    const hasStepsGoal = parsed.goals.some(
      (g) => g.id === STEP_GOAL_ID || g.unit === 'pasos'
    );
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
      reminders: parsed.reminders ?? DEFAULT_REMINDERS,
      biblePlansProgress: parsed.biblePlansProgress ?? {
        'proverbios-31': [],
        'juan-21': [],
        'salmos-14': [],
      },
      activeBiblePlanId: parsed.activeBiblePlanId ?? 'proverbios-31',
      ifThenRules:
        Array.isArray(parsed.ifThenRules) && parsed.ifThenRules.length > 0
          ? parsed.ifThenRules
          : DEFAULT_IF_THEN_RULES,
      blockedApps:
        Array.isArray(parsed.blockedApps) && parsed.blockedApps.length > 0
          ? parsed.blockedApps
          : DEFAULT_BLOCKED_APPS,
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
    blockedMinutes: 0,
    stepsCount: 0,
    triggerCounts: {},
  };
}

export function isGoalMet(
  goal: Goal,
  rawValue: number | undefined,
  hasDayRecord: boolean
): boolean {
  const val = rawValue ?? 0;
  if (goal.kind === 'check') {
    return val >= 1;
  }
  if (goal.kind === 'target') {
    return val >= goal.targetValue;
  }
  if (!hasDayRecord) return false;
  return val <= goal.targetValue;
}

export function hasDayActivity(day: DailyRecord | undefined): boolean {
  if (!day) return false;
  if (day.completedRoutines.length > 0) return true;
  if (day.scrollImpulsesPaused > 0 || day.focusMinutes > 0 || (day.blockedMinutes ?? 0) > 0) {
    return true;
  }
  if ((day.stepsCount ?? 0) > 0) return true;
  if (day.nightClosure?.completed) return true;
  if (day.intention && day.intention.trim().length > 0) return true;
  return Object.values(day.goalValues).some((v) => v > 0);
}

export function calculateDisciplineStreak(state: KalmaState): number {
  let streak = 0;
  for (let offset = 0; offset >= -365; offset--) {
    const iso = getTodayISO(offset);
    const day = state.days[iso];
    const active = hasDayActivity(day);
    if (active) {
      streak++;
    } else {
      if (offset === 0) continue;
      break;
    }
  }
  return streak;
}

/**
 * Regla "Nunca fallar dos días seguidos":
 * - Si ayer faltaste pero tuviste días activos recientes, hoy es un "Día de Recuperación" sin culpa.
 * - Calcula también una racha resiliente (permite 1 día aislado de descanso siempre que no haya 2 seguidos vacíos).
 */
export function getTwoDayRuleStatus(state: KalmaState): {
  isRecoveryDay: boolean;
  recoveryProtectedToday: boolean;
  resilientStreak: number;
  activeDaysLast7: number;
} {
  const todayActive = hasDayActivity(state.days[getTodayISO(0)]);
  const yesterdayActive = hasDayActivity(state.days[getTodayISO(-1)]);
  const hadPriorActivity = [-2, -3, -4, -5, -6].some((off) =>
    hasDayActivity(state.days[getTodayISO(off)])
  );

  const isRecoveryDay = !yesterdayActive && hadPriorActivity;
  const recoveryProtectedToday = isRecoveryDay && todayActive;

  let resilientStreak = 0;
  let consecutiveMisses = 0;
  let seenAnyActive = false;

  for (let offset = 0; offset >= -90; offset--) {
    const active = hasDayActivity(state.days[getTodayISO(offset)]);
    if (active) {
      resilientStreak++;
      consecutiveMisses = 0;
      seenAnyActive = true;
    } else {
      if (offset === 0) continue;
      consecutiveMisses++;
      if (consecutiveMisses >= 2) {
        break;
      }
    }
  }

  if (!seenAnyActive) resilientStreak = 0;

  let activeDaysLast7 = 0;
  for (let offset = -6; offset <= 0; offset++) {
    if (hasDayActivity(state.days[getTodayISO(offset)])) {
      activeDaysLast7++;
    }
  }

  return {
    isRecoveryDay,
    recoveryProtectedToday,
    resilientStreak,
    activeDaysLast7,
  };
}

export interface WeeklyHarvest {
  activeDays: number;
  pagesRead: number;
  stepsWalked: number;
  focusAndBlockMinutes: number;
  impulsesWon: number;
  daysSeekingGod: number;
  routinesCompleted: number;
  topTrigger: { key: ScrollTriggerKey; count: number } | null;
}

export function getWeeklyHarvest(state: KalmaState): WeeklyHarvest {
  const readingGoal = state.goals.find(
    (g) => g.category === 'lectura' && g.kind === 'target'
  );
  const spiritualGoal = state.goals.find((g) => g.category === 'espiritual');

  let activeDays = 0;
  let pagesRead = 0;
  let stepsWalked = 0;
  let focusAndBlockMinutes = 0;
  let impulsesWon = 0;
  let daysSeekingGod = 0;
  let routinesCompleted = 0;
  const triggerTotals: Record<ScrollTriggerKey, number> = {
    inercia: 0,
    cansancio: 0,
    ansiedad: 0,
    cama: 0,
  };

  for (let offset = -6; offset <= 0; offset++) {
    const rec = state.days[getTodayISO(offset)];
    if (!rec) continue;
    if (hasDayActivity(rec)) activeDays++;
    if (readingGoal) {
      pagesRead += rec.goalValues[readingGoal.id] ?? 0;
    }
    stepsWalked += rec.stepsCount ?? rec.goalValues[STEP_GOAL_ID] ?? 0;
    focusAndBlockMinutes += (rec.focusMinutes ?? 0) + (rec.blockedMinutes ?? 0);
    impulsesWon += rec.scrollImpulsesPaused ?? 0;
    routinesCompleted += rec.completedRoutines.length;

    if (spiritualGoal && (rec.goalValues[spiritualGoal.id] ?? 0) >= 1) {
      daysSeekingGod++;
    }

    if (rec.triggerCounts) {
      for (const k of Object.keys(triggerTotals) as ScrollTriggerKey[]) {
        triggerTotals[k] += rec.triggerCounts[k] ?? 0;
      }
    }
  }

  let topTrigger: { key: ScrollTriggerKey; count: number } | null = null;
  for (const k of Object.keys(triggerTotals) as ScrollTriggerKey[]) {
    if (triggerTotals[k] > 0 && (!topTrigger || triggerTotals[k] > topTrigger.count)) {
      topTrigger = { key: k, count: triggerTotals[k] };
    }
  }

  return {
    activeDays,
    pagesRead,
    stepsWalked,
    focusAndBlockMinutes,
    impulsesWon,
    daysSeekingGod,
    routinesCompleted,
    topTrigger,
  };
}

export interface DayTrendPoint {
  iso: string;
  dayNum: string;
  routinePct: number;
  steps: number;
  focusMin: number;
  isToday: boolean;
}

export function getLast14DaysTrend(state: KalmaState): DayTrendPoint[] {
  const totalRoutines = Math.max(1, state.routines.length);
  const points: DayTrendPoint[] = [];

  for (let offset = -13; offset <= 0; offset++) {
    const iso = getTodayISO(offset);
    const rec = state.days[iso];
    const dayNum = String(Number(iso.slice(8, 10)));
    const routinePct = rec
      ? Math.min(100, Math.round((rec.completedRoutines.length / totalRoutines) * 100))
      : 0;
    const steps = rec?.stepsCount ?? rec?.goalValues[STEP_GOAL_ID] ?? 0;
    const focusMin = (rec?.focusMinutes ?? 0) + (rec?.blockedMinutes ?? 0);

    points.push({
      iso,
      dayNum,
      routinePct,
      steps,
      focusMin,
      isToday: offset === 0,
    });
  }
  return points;
}

