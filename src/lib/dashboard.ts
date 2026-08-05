export type Priority = "Urgent" | "Important" | "Normal";
export type TaskStatus = "À faire" | "En cours" | "Terminée" | "Reportée";

export type Task = {
  id: number;
  title: string;
  category: string;
  priority: Priority;
  status: TaskStatus;
  dueAt: string;
  estimatedMinutes: number;
  actualMinutes: number;
};

export type FinanceEntry = {
  id: number;
  title: string;
  type: "Revenu" | "Dépense";
  category: string;
  amount: number;
  occurredAt: string;
};

export type Habit = {
  id: number;
  title: string;
  target: string;
  icon: string;
  color: string;
};

export type HabitLog = { habitId: number; completedOn: string; completed: boolean };

export type Goal = {
  id: number;
  title: string;
  description: string;
  progress: number;
  startDate: string;
  targetDate: string;
  status: string;
  nextStep: string;
};

export type Project = {
  id: number;
  title: string;
  description: string;
  progress: number;
  deadline: string;
  status: string;
  risk: string;
};

export type AgendaEvent = {
  id: number;
  title: string;
  kind: string;
  startsAt: string;
  durationMinutes: number;
};

export type Profile = { name: string; monthlyBudget: number; savingsTarget: number };

export type AppState = {
  version: number;
  updatedAt: string;
  profile: Profile;
  tasks: Task[];
  finance: FinanceEntry[];
  habits: Habit[];
  habitLogs: HabitLog[];
  goals: Goal[];
  projects: Project[];
  events: AgendaEvent[];
};

export type ComputedHabit = Habit & {
  completedToday: boolean;
  streak: number;
  weeklyRate: number;
  monthlyRate: number;
};

export type ComputedTask = Task & { dueLabel: string; timeLabel: string };

export type Dashboard = ReturnType<typeof computeDashboard>;

export const STORAGE_KEY = "focusly.state.v1";
export const STATE_VERSION = 1;

const priorityWeight: Record<Priority, number> = { Urgent: 0, Important: 1, Normal: 2 };

export const expenseCategoriesList = [
  "Nourriture",
  "Transport",
  "Logement",
  "Études",
  "Internet",
  "Santé",
  "Loisirs",
  "Épargne",
  "Investissements",
  "Autres",
];

export function dayKey(value: Date | string) {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function makeDate(offset: number, hour: number, minute = 0) {
  const result = new Date();
  result.setHours(hour, minute, 0, 0);
  result.setDate(result.getDate() + offset);
  return result;
}

export function formatFrenchDate(value: Date | string) {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(value));
}

export function formatTime(value: Date | string) {
  return new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

export function money(value: number) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function duration(value: number) {
  if (value < 60) return `${value} min`;
  const rest = value % 60;
  return `${Math.floor(value / 60)} h${rest ? ` ${rest}` : ""}`;
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || "toi";
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "FO";
  return (parts[0][0] + (parts[1]?.[0] ?? parts[0][1] ?? "")).toUpperCase();
}

function nextId(items: Array<{ id: number }>) {
  return items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
}

export function createSeedState(name = "Camille Martin"): AppState {
  const today = dayKey(new Date());
  const yesterday = dayKey(makeDate(-1, 9));
  const earlier = dayKey(makeDate(-2, 9));

  return {
    version: STATE_VERSION,
    updatedAt: new Date().toISOString(),
    profile: { name, monthlyBudget: 900, savingsTarget: 150 },
    tasks: [
      { id: 1, title: "Finaliser le dossier de psychologie", category: "Études", priority: "Urgent", status: "En cours", dueAt: makeDate(0, 11, 30).toISOString(), estimatedMinutes: 75, actualMinutes: 35 },
      { id: 2, title: "Préparer le budget du mois", category: "Finances", priority: "Important", status: "À faire", dueAt: makeDate(0, 14).toISOString(), estimatedMinutes: 35, actualMinutes: 0 },
      { id: 3, title: "Répondre au mail de l’université", category: "Administratif", priority: "Urgent", status: "À faire", dueAt: makeDate(0, 16, 30).toISOString(), estimatedMinutes: 15, actualMinutes: 0 },
      { id: 4, title: "Course légère — 30 min", category: "Santé", priority: "Important", status: "À faire", dueAt: makeDate(0, 18).toISOString(), estimatedMinutes: 30, actualMinutes: 0 },
      { id: 5, title: "Réviser le chapitre 4", category: "Études", priority: "Important", status: "À faire", dueAt: makeDate(1, 9).toISOString(), estimatedMinutes: 50, actualMinutes: 0 },
      { id: 6, title: "Planifier la semaine", category: "Organisation", priority: "Important", status: "Terminée", dueAt: makeDate(-1, 18).toISOString(), estimatedMinutes: 30, actualMinutes: 28 },
      { id: 7, title: "Commander les livres du semestre", category: "Études", priority: "Normal", status: "Reportée", dueAt: makeDate(-1, 12).toISOString(), estimatedMinutes: 15, actualMinutes: 0 },
    ],
    finance: [
      { id: 1, title: "Bourse étudiante", type: "Revenu", category: "Études", amount: 1250, occurredAt: makeDate(-4, 9).toISOString() },
      { id: 2, title: "Loyer", type: "Dépense", category: "Logement", amount: 540, occurredAt: makeDate(-3, 9).toISOString() },
      { id: 3, title: "Courses du marché", type: "Dépense", category: "Nourriture", amount: 68.4, occurredAt: makeDate(-1, 17).toISOString() },
      { id: 4, title: "Abonnement transport", type: "Dépense", category: "Transport", amount: 32, occurredAt: makeDate(-7, 9).toISOString() },
      { id: 5, title: "Virement épargne", type: "Dépense", category: "Épargne", amount: 120, occurredAt: makeDate(-5, 9).toISOString() },
      { id: 6, title: "Café avec des amis", type: "Dépense", category: "Loisirs", amount: 14.5, occurredAt: makeDate(-2, 16).toISOString() },
    ],
    habits: [
      { id: 1, title: "Lire", target: "20 min", icon: "book", color: "violet" },
      { id: 2, title: "Hydratation", target: "2 L", icon: "drop", color: "blue" },
      { id: 3, title: "Bouger", target: "30 min", icon: "spark", color: "orange" },
      { id: 4, title: "Méditer", target: "10 min", icon: "sun", color: "pink" },
    ],
    habitLogs: [
      { habitId: 1, completedOn: today, completed: true },
      { habitId: 2, completedOn: today, completed: true },
      { habitId: 1, completedOn: yesterday, completed: true },
      { habitId: 2, completedOn: yesterday, completed: true },
      { habitId: 3, completedOn: yesterday, completed: true },
      { habitId: 4, completedOn: yesterday, completed: true },
      { habitId: 1, completedOn: earlier, completed: true },
      { habitId: 3, completedOn: earlier, completed: true },
    ],
    goals: [
      { id: 1, title: "Maîtriser Python", description: "Construire un projet personnel avant l’été.", progress: 58, startDate: makeDate(-44, 9).toISOString(), targetDate: makeDate(56, 18).toISOString(), status: "En bonne voie", nextStep: "Terminer les exercices sur les fonctions" },
      { id: 2, title: "Réussir le semestre", description: "Consolider les matières fondamentales chaque semaine.", progress: 42, startDate: makeDate(-25, 9).toISOString(), targetDate: makeDate(76, 18).toISOString(), status: "En cours", nextStep: "Planifier 2 sessions de statistiques" },
    ],
    projects: [
      { id: 1, title: "Portfolio créatif", description: "Mettre en ligne une vitrine claire de mes projets.", progress: 64, deadline: makeDate(18, 17).toISOString(), status: "Actif", risk: "Prévoir une session dédiée aux visuels" },
      { id: 2, title: "Dossier de recherche", description: "Synthèse et analyse des études sélectionnées.", progress: 38, deadline: makeDate(7, 11).toISOString(), status: "À surveiller", risk: "Échéance proche : prioriser la relecture" },
    ],
    events: [
      { id: 1, title: "Cours de statistiques", kind: "Cours", startsAt: makeDate(0, 10).toISOString(), durationMinutes: 90 },
      { id: 2, title: "Appel avec Léa", kind: "Rendez-vous", startsAt: makeDate(0, 17, 30).toISOString(), durationMinutes: 30 },
      { id: 3, title: "Examen de psychologie", kind: "Examen", startsAt: makeDate(12, 9).toISOString(), durationMinutes: 120 },
    ],
  };
}

export function computeDashboard(state: AppState) {
  const today = dayKey(new Date());
  const tomorrow = dayKey(makeDate(1, 12));
  const weekEnd = makeDate(7, 23, 59);
  const currentMonth = today.slice(0, 7);

  const sortedTasks: ComputedTask[] = [...state.tasks]
    .sort((a, b) => (priorityWeight[a.priority] - priorityWeight[b.priority]) || (+new Date(a.dueAt) - +new Date(b.dueAt)))
    .map((task) => ({ ...task, dueLabel: formatFrenchDate(task.dueAt), timeLabel: formatTime(task.dueAt) }));

  const todayTasks = sortedTasks.filter((task) => dayKey(task.dueAt) === today);
  const tomorrowTasks = sortedTasks.filter((task) => dayKey(task.dueAt) === tomorrow);
  const weekTasks = sortedTasks.filter(
    (task) => new Date(task.dueAt) <= weekEnd && new Date(task.dueAt) >= makeDate(-1, 0),
  );
  const completedTasks = state.tasks.filter((task) => task.status === "Terminée");
  const pendingTasks = state.tasks.filter((task) => task.status !== "Terminée");
  const lateTasks = state.tasks.filter((task) => task.status !== "Terminée" && new Date(task.dueAt) < makeDate(0, 0));
  const focusTasks = sortedTasks.filter((task) => task.status !== "Terminée").slice(0, 3);

  const monthEntries = state.finance.filter((entry) => dayKey(entry.occurredAt).startsWith(currentMonth));
  const income = monthEntries.filter((entry) => entry.type === "Revenu").reduce((sum, entry) => sum + entry.amount, 0);
  const expenses = monthEntries.filter((entry) => entry.type === "Dépense").reduce((sum, entry) => sum + entry.amount, 0);
  const balance = state.finance.reduce((sum, entry) => sum + (entry.type === "Revenu" ? entry.amount : -entry.amount), 0);
  const monthlyBudget = state.profile.monthlyBudget || 900;

  const grouped = monthEntries
    .filter((entry) => entry.type === "Dépense")
    .reduce<Record<string, number>>((accumulator, entry) => {
      accumulator[entry.category] = (accumulator[entry.category] ?? 0) + entry.amount;
      return accumulator;
    }, {});
  const categories = Object.entries(grouped)
    .map(([name, value]) => ({ name, value, percentage: Math.round((value / Math.max(expenses, 1)) * 100) }))
    .sort((a, b) => b.value - a.value);

  const sevenDays = Array.from({ length: 7 }, (_, index) => dayKey(makeDate(-index, 12)));
  const monthDays = Array.from({ length: 30 }, (_, index) => dayKey(makeDate(-index, 12)));

  const habits: ComputedHabit[] = state.habits.map((habit) => {
    const logs = state.habitLogs.filter((log) => log.habitId === habit.id && log.completed);
    let streak = 0;
    for (let day = 0; day < 90; day += 1) {
      const key = dayKey(makeDate(-day, 12));
      if (logs.some((log) => log.completedOn === key)) streak += 1;
      else if (day > 0) break;
    }
    return {
      ...habit,
      completedToday: logs.some((log) => log.completedOn === today),
      streak,
      weeklyRate: Math.round((logs.filter((log) => sevenDays.includes(log.completedOn)).length / 7) * 100),
      monthlyRate: Math.round((logs.filter((log) => monthDays.includes(log.completedOn)).length / 30) * 100),
    };
  });

  const goalAverage = state.goals.reduce((sum, goal) => sum + goal.progress, 0) / Math.max(state.goals.length, 1);
  const habitsDone = habits.filter((habit) => habit.completedToday).length;
  const overallProgress = Math.round(
    (completedTasks.length / Math.max(state.tasks.length, 1)) * 45 +
      goalAverage * 0.35 +
      (habitsDone / Math.max(habits.length, 1)) * 20,
  );

  const studyMinutes = state.tasks
    .filter((task) => task.category === "Études" && dayKey(task.dueAt) === today)
    .reduce((sum, task) => sum + (task.actualMinutes || (task.status === "Terminée" ? task.estimatedMinutes : 0)), 0);
  const workMinutes = completedTasks.reduce((sum, task) => sum + (task.actualMinutes || task.estimatedMinutes), 0);
  const weeklyDone = state.tasks.filter(
    (task) => task.status === "Terminée" && new Date(task.dueAt) >= makeDate(-7, 0),
  ).length;

  const alerts = [
    ...lateTasks.map((task) => ({ type: "danger", title: "Tâche en retard", detail: task.title })),
    ...todayTasks
      .filter((task) => task.priority === "Urgent" && task.status !== "Terminée")
      .map((task) => ({ type: "urgent", title: "À traiter aujourd’hui", detail: task.title })),
    ...(expenses > monthlyBudget
      ? [{ type: "budget", title: "Budget dépassé", detail: `Dépassement de ${Math.round(expenses - monthlyBudget)} €` }]
      : []),
    ...habits.filter((habit) => !habit.completedToday).slice(0, 2).map((habit) => ({
      type: "habit",
      title: "Habitude à préserver",
      detail: habit.title,
    })),
  ];

  return {
    overview: {
      date: new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date()),
      progress: Math.min(100, overallProgress),
      quote: "Les petits pas répétés font les grandes journées.",
    },
    tasks: sortedTasks,
    todayTasks,
    tomorrowTasks,
    weekTasks,
    focusTasks,
    goals: [...state.goals].sort((a, b) => b.progress - a.progress),
    projects: [...state.projects].sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline)),
    habits,
    events: [...state.events]
      .filter((event) => new Date(event.startsAt) >= makeDate(0, 0))
      .sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt)),
    finance: {
      balance,
      income,
      expenses,
      savings: Math.max(income - expenses, 0),
      savingsRate: income ? Math.round(((income - expenses) / income) * 100) : 0,
      monthlyBudget,
      budgetRemaining: monthlyBudget - expenses,
      budgetUsed: Math.round((expenses / Math.max(monthlyBudget, 1)) * 100),
      categories,
      warning: categories[0]
        ? `${categories[0].name} représente ${categories[0].percentage}% de tes dépenses ce mois-ci.`
        : "Aucune dépense enregistrée ce mois-ci.",
    },
    stats: {
      totalTasks: state.tasks.length,
      completedTasks: completedTasks.length,
      remainingTasks: pendingTasks.length,
      lateTasks: lateTasks.length,
      completionRate: Math.round((completedTasks.length / Math.max(state.tasks.length, 1)) * 100),
      dailyProductivity: Math.round(
        (todayTasks.filter((task) => task.status === "Terminée").length / Math.max(todayTasks.length, 1)) * 100,
      ),
      weeklyProductivity: Math.min(100, weeklyDone * 18 + 32),
      monthlyProductivity: Math.min(100, completedTasks.length * 11 + 27),
      workMinutes,
      breakMinutes: Math.max(30, Math.round(workMinutes * 0.18)),
      studyMinutes,
      leisureMinutes: 90,
      habitsDone,
      habitsTotal: habits.length,
    },
    alerts,
    recommendations: [
      focusTasks[0]
        ? `Bloque ${focusTasks[0].estimatedMinutes} minutes sans notification pour « ${focusTasks[0].title} ».`
        : "Choisis une seule priorité pour lancer ta journée.",
      "Regroupe les petites tâches administratives en un seul créneau de 20 minutes.",
      "Garde 30 minutes libres ce soir pour une pause active ou un imprévu.",
    ],
  };
}

export function buildReport(state: AppState, period: "hebdomadaire" | "mensuel") {
  const days = period === "hebdomadaire" ? 7 : 30;
  const since = makeDate(-days, 0);
  const done = state.tasks.filter((task) => task.status === "Terminée" && new Date(task.dueAt) >= since).length;
  const entries = state.finance.filter((entry) => new Date(entry.occurredAt) >= since);
  const income = entries.filter((entry) => entry.type === "Revenu").reduce((sum, entry) => sum + entry.amount, 0);
  const spent = entries.filter((entry) => entry.type === "Dépense").reduce((sum, entry) => sum + entry.amount, 0);
  const saved = income ? Math.round(((income - spent) / income) * 100) : 0;
  return `Rapport ${period} : ${done} tâche(s) terminée(s), ${money(spent)} dépensés, ${saved}% économisés.`;
}

type Mutation =
  | { action: "toggleTask"; taskId: number }
  | { action: "toggleHabit"; habitId: number }
  | { action: "addTask"; title: string; category: string; priority: Priority; dueAt: string; estimatedMinutes: number }
  | { action: "addEntry"; title: string; type: "Revenu" | "Dépense"; category: string; amount: number }
  | { action: "addGoal"; title: string; description: string; targetDate: string }
  | { action: "addProject"; title: string; description: string; deadline: string }
  | { action: "renameProfile"; name: string }
  | { action: "updateBudget"; monthlyBudget: number };

export function applyMutation(state: AppState, mutation: Mutation): AppState {
  const next: AppState = { ...state, updatedAt: new Date().toISOString() };

  switch (mutation.action) {
    case "toggleTask": {
      next.tasks = state.tasks.map((task) => {
        if (task.id !== mutation.taskId) return task;
        const complete = task.status !== "Terminée";
        return {
          ...task,
          status: complete ? ("Terminée" as TaskStatus) : ("À faire" as TaskStatus),
          actualMinutes: complete ? task.actualMinutes || task.estimatedMinutes : 0,
        };
      });
      return next;
    }
    case "toggleHabit": {
      const today = dayKey(new Date());
      const existing = state.habitLogs.find((log) => log.habitId === mutation.habitId && log.completedOn === today);
      next.habitLogs = existing
        ? state.habitLogs.map((log) =>
            log === existing ? { ...log, completed: !log.completed } : log,
          )
        : [...state.habitLogs, { habitId: mutation.habitId, completedOn: today, completed: true }];
      return next;
    }
    case "addTask": {
      next.tasks = [
        ...state.tasks,
        {
          id: nextId(state.tasks),
          title: mutation.title,
          category: mutation.category,
          priority: mutation.priority,
          status: "À faire",
          dueAt: mutation.dueAt,
          estimatedMinutes: Math.max(5, mutation.estimatedMinutes),
          actualMinutes: 0,
        },
      ];
      return next;
    }
    case "addEntry": {
      next.finance = [
        ...state.finance,
        {
          id: nextId(state.finance),
          title: mutation.title,
          type: mutation.type,
          category: mutation.category,
          amount: Math.max(0, mutation.amount),
          occurredAt: new Date().toISOString(),
        },
      ];
      return next;
    }
    case "addGoal": {
      next.goals = [
        ...state.goals,
        {
          id: nextId(state.goals),
          title: mutation.title,
          description: mutation.description || "Objectif à découper en petites étapes.",
          progress: 0,
          startDate: new Date().toISOString(),
          targetDate: mutation.targetDate || makeDate(30, 18).toISOString(),
          status: "En cours",
          nextStep: "Définir la première action de moins de 30 min",
        },
      ];
      return next;
    }
    case "addProject": {
      next.projects = [
        ...state.projects,
        {
          id: nextId(state.projects),
          title: mutation.title,
          description: mutation.description || "Projet à organiser",
          progress: 0,
          deadline: mutation.deadline || makeDate(21, 18).toISOString(),
          status: "Actif",
          risk: "Définir la première échéance",
        },
      ];
      return next;
    }
    case "renameProfile": {
      const name = mutation.name.trim().slice(0, 40);
      next.profile = { ...state.profile, name: name || state.profile.name };
      return next;
    }
    case "updateBudget": {
      next.profile = { ...state.profile, monthlyBudget: Math.max(0, mutation.monthlyBudget) };
      return next;
    }
    default:
      return state;
  }
}

export function loadLocalState(): AppState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || parsed.version !== STATE_VERSION || !Array.isArray(parsed.tasks)) return null;
    return { ...createSeedState(parsed.profile?.name ?? "Camille Martin"), ...parsed };
  } catch {
    return null;
  }
}

export function saveLocalState(state: AppState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* stockage indisponible : l’application continue en mémoire */
  }
}
