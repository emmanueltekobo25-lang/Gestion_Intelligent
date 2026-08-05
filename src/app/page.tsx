"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  applyMutation,
  buildReport,
  computeDashboard,
  createSeedState,
  duration,
  expenseCategoriesList,
  firstName,
  formatFrenchDate,
  formatTime,
  initials,
  loadLocalState,
  money,
  saveLocalState,
  type AppState,
  type Priority as TaskPriority,
} from "@/lib/dashboard";

type View =
  | "dashboard"
  | "today"
  | "week"
  | "budget"
  | "habits"
  | "goals"
  | "projects"
  | "studies"
  | "stats";

type ModalType = "task" | "expense" | "goal" | "project" | "commands" | "profile" | null;
type SyncState = "local" | "syncing" | "synced" | "offline";

const CLOUD_SYNC = process.env.NEXT_PUBLIC_MOBILE !== "1";
const DEVICE_KEY = "focusly.device.id";

const navItems: Array<{ view: View; label: string; icon: string }> = [
  { view: "dashboard", label: "Tableau de bord", icon: "grid" },
  { view: "today", label: "Aujourd’hui", icon: "sun" },
  { view: "week", label: "Cette semaine", icon: "calendar" },
  { view: "budget", label: "Budget", icon: "wallet" },
  { view: "habits", label: "Habitudes", icon: "check" },
  { view: "goals", label: "Objectifs", icon: "target" },
  { view: "projects", label: "Projets", icon: "layers" },
  { view: "studies", label: "Études", icon: "book" },
  { view: "stats", label: "Statistiques", icon: "chart" },
];

const commandItems: Array<{ view: View; label: string; description: string; report?: "hebdomadaire" | "mensuel"; profile?: boolean }> = [
  { view: "dashboard", label: "Tableau de bord", description: "Vue d’ensemble intelligente" },
  { view: "today", label: "Aujourd’hui", description: "Planning et 3 priorités" },
  { view: "week", label: "Cette semaine", description: "Planning hebdomadaire" },
  { view: "budget", label: "Budget", description: "Finances et dépenses" },
  { view: "habits", label: "Habitudes", description: "Suivi quotidien" },
  { view: "goals", label: "Objectifs", description: "Progression et prochaines étapes" },
  { view: "projects", label: "Projets", description: "Échéances et risques" },
  { view: "studies", label: "Études", description: "Révisions et examens" },
  { view: "stats", label: "Statistiques", description: "Indicateurs de performance" },
  { view: "stats", label: "Rapport hebdomadaire", description: "Bilan de tes 7 derniers jours", report: "hebdomadaire" },
  { view: "stats", label: "Rapport mensuel", description: "Synthèse complète du mois", report: "mensuel" },
  { view: "dashboard", label: "Mon profil", description: "Changer mon nom et mon budget", profile: true },
];

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    wallet: <><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H19a2 2 0 0 1 2 2v12H5a2 2 0 0 1-2-2V7.5Z" /><path d="M3 8h16M16 13h5" /><circle cx="16" cy="13" r=".8" fill="currentColor" /></>,
    check: <><rect x="4" y="3" width="16" height="18" rx="3" /><path d="m8 12 2.5 2.5L16 9" /></>,
    target: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /><path d="m15 9 6-6M17 3h4v4" /></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 16l9 5 9-5" /></>,
    book: <><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5v-17Z" /><path d="M4 19a2.5 2.5 0 0 1 2.5-2.5H20M8 6h8" /></>,
    chart: <><path d="M4 19V5M4 19h17" /><rect x="7" y="12" width="3" height="5" rx=".5" /><rect x="12" y="8" width="3" height="9" rx=".5" /><rect x="17" y="5" width="3" height="12" rx=".5" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    bell: <><path d="M18 9a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 22h4" /></>,
    more: <><circle cx="5" cy="12" r="1" fill="currentColor" /><circle cx="12" cy="12" r="1" fill="currentColor" /><circle cx="19" cy="12" r="1" fill="currentColor" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    flag: <><path d="M5 21V4m0 1h11l-1 4 1 4H5" /></>,
    spark: <path d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Z" />,
    drop: <path d="M12 3s6 6.1 6 11a6 6 0 0 1-12 0c0-4.9 6-11 6-11Z" />,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    bolt: <path d="m13 2-8 12h6l-1 8 8-12h-6l1-8Z" />,
    trend: <><path d="M4 17 10 11l4 4 6-8" /><path d="M15 7h5v5" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.6-4 4.4-6 8-6s6.4 2 8 6" /></>,
    edit: <><path d="M4 20h4L19 9a2.5 2.5 0 0 0-3.5-3.5L4 16.5V20Z" /><path d="m14.5 6.5 3 3" /></>,
    cloud: <><path d="M7 18a4 4 0 0 1-.6-8A6 6 0 0 1 18 9.5a3.75 3.75 0 0 1-.4 8.5H7Z" /></>,
    offline: <><path d="M3 3l18 18" /><path d="M7 18a4 4 0 0 1-.6-8 6 6 0 0 1 8.3-3.9M18.9 10.2A3.75 3.75 0 0 1 17.6 18H10" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] ?? paths.grid}</svg>;
}

function Progress({ value, tone = "violet", large = false }: { value: number; tone?: string; large?: boolean }) {
  return <div className={`progress-track ${large ? "progress-large" : ""}`}><span className={`progress-fill ${tone}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div>;
}

function Priority({ priority }: { priority: TaskPriority }) {
  return <span className={`priority priority-${priority.toLowerCase()}`}>{priority}</span>;
}

export default function HomePage() {
  const [state, setState] = useState<AppState | null>(null);
  const [booted, setBooted] = useState(false);
  const [view, setView] = useState<View>("dashboard");
  const [modal, setModal] = useState<ModalType>(null);
  const [toast, setToast] = useState("");
  const [sync, setSync] = useState<SyncState>("local");
  const [online, setOnline] = useState(true);
  const [isFirstRun, setIsFirstRun] = useState(false);
  const deviceId = useRef("");
  const syncTimer = useRef<number | null>(null);

  useEffect(() => {
    let id = window.localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `dev-${Date.now()}`;
      window.localStorage.setItem(DEVICE_KEY, id);
    }
    deviceId.current = id;
    setOnline(navigator.onLine);

    const boot = async () => {
      const local = loadLocalState();
      if (local) {
        setState(local);
        setBooted(true);
        return;
      }
      if (CLOUD_SYNC && navigator.onLine) {
        try {
          const response = await fetch(`/api/state?deviceId=${encodeURIComponent(id!)}`, { cache: "no-store" });
          const body = await response.json();
          if (body?.state) {
            setState(body.state as AppState);
            saveLocalState(body.state as AppState);
            setBooted(true);
            setSync("synced");
            return;
          }
        } catch {
          /* hors-ligne : on démarre en local */
        }
      }
      const seeded = createSeedState();
      setState(seeded);
      saveLocalState(seeded);
      setIsFirstRun(true);
      setModal("profile");
      setBooted(true);
    };

    void boot();

    const goOnline = () => setOnline(true);
    const goOffline = () => { setOnline(false); setSync("offline"); };
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 3600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const pushToCloud = useCallback((snapshot: AppState) => {
    if (!CLOUD_SYNC || !navigator.onLine) { setSync(navigator.onLine ? "local" : "offline"); return; }
    if (syncTimer.current) window.clearTimeout(syncTimer.current);
    setSync("syncing");
    syncTimer.current = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/state", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ deviceId: deviceId.current, state: snapshot }),
        });
        setSync(response.ok ? "synced" : "local");
      } catch {
        setSync("offline");
      }
    }, 700);
  }, []);

  const mutate = useCallback((mutation: Parameters<typeof applyMutation>[1], message?: string) => {
    setState((current) => {
      if (!current) return current;
      const next = applyMutation(current, mutation);
      saveLocalState(next);
      pushToCloud(next);
      return next;
    });
    if (message) setToast(message);
  }, [pushToCloud]);

  const dashboard = useMemo(() => (state ? computeDashboard(state) : null), [state]);

  const schedule = useMemo(() => {
    if (!dashboard) return [];
    const taskItems = dashboard.todayTasks.map((task) => ({
      id: `task-${task.id}`,
      title: task.title,
      kind: task.category,
      startsAt: task.dueAt,
      durationMinutes: task.estimatedMinutes,
      priority: task.priority as string,
      taskId: task.id,
      taskStatus: task.status as string,
    }));
    const eventItems = dashboard.events
      .filter((event) => new Date(event.startsAt).toDateString() === new Date().toDateString())
      .map((event) => ({
        id: `event-${event.id}`,
        title: event.title,
        kind: event.kind,
        startsAt: event.startsAt,
        durationMinutes: event.durationMinutes,
        priority: "Normal",
        taskId: null as number | null,
        taskStatus: "",
      }));
    return [...taskItems, ...eventItems].sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
  }, [dashboard]);

  if (!booted || !state || !dashboard) {
    return <main className="loading-screen"><div className="loader-orb" /><p>Préparation de ton espace Focusly…</p></main>;
  }

  const data = dashboard;
  const profileName = state.profile.name;
  const viewTitle = navItems.find((item) => item.view === view)?.label ?? "Tableau de bord";
  const currentHour = formatTime(new Date());
  const weekDayTitle = new Intl.DateTimeFormat("fr-FR", { weekday: "long" }).format(new Date());
  const toggleTask = (taskId: number) => mutate({ action: "toggleTask", taskId });
  const toggleHabit = (habitId: number) => mutate({ action: "toggleHabit", habitId });
  const syncLabel = !online ? "Hors-ligne" : sync === "synced" ? "Sauvegardé" : sync === "syncing" ? "Sauvegarde…" : "Sur l’appareil";

  const renderOverview = () => (
    <>
      <section className="hero-card">
        <div className="hero-copy">
          <div className="eyebrow"><span className="live-dot" /> Ton rythme du jour</div>
          <h1>Bonjour, {firstName(profileName)} <span>✦</span></h1>
          <p>On avance avec calme et intention. Tes priorités sont prêtes, il ne reste qu’à commencer.</p>
          <div className="hero-actions">
            <button className="primary-button" onClick={() => setView("today")}>Voir mon planning <Icon name="arrow" size={16} /></button>
            <button className="text-button" onClick={() => setModal("task")}><Icon name="plus" size={16} /> Ajouter une tâche</button>
          </div>
        </div>
        <div className="score-cluster">
          <div className="score-ring" style={{ "--score": `${data.overview.progress * 3.6}deg` } as React.CSSProperties}>
            <div className="score-center"><strong>{data.overview.progress}<small>%</small></strong><span>élan global</span></div>
          </div>
          <div className="score-note"><Icon name="trend" size={16} /><span><b>{data.stats.completionRate}%</b> de tâches faites</span></div>
        </div>
        <div className="hero-art art-a" /><div className="hero-art art-b" />
      </section>

      <section className="section-block focus-section">
        <div className="section-heading"><div><span className="section-kicker">FOCUS DU JOUR</span><h2>Les 3 actions qui comptent</h2></div><button className="icon-button" onClick={() => setView("today")} aria-label="Voir toutes les tâches"><Icon name="arrow" size={18} /></button></div>
        <div className="focus-grid">
          {data.focusTasks.map((task, index) => <article className={`focus-task focus-${index + 1}`} key={task.id}>
            <div className="focus-number">0{index + 1}</div>
            <Priority priority={task.priority} />
            <h3>{task.title}</h3>
            <div className="focus-footer"><span><Icon name="clock" size={14} /> {task.estimatedMinutes} min</span><button onClick={() => toggleTask(task.id)}>Terminer <Icon name="arrow" size={14} /></button></div>
          </article>)}
          {!data.focusTasks.length && <p className="empty-inline">Tout est fait pour aujourd’hui. Profite d’une vraie pause.</p>}
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="panel schedule-panel">
          <div className="section-heading"><div><span className="section-kicker">{weekDayTitle}</span><h2>Ton planning</h2></div><button className="subtle-button" onClick={() => setView("today")}>Tout voir</button></div>
          <div className="schedule-list">
            {schedule.length ? schedule.map((item) => <div className="schedule-row" key={item.id}>
              <div className="schedule-time"><b>{formatTime(item.startsAt)}</b><span>{duration(item.durationMinutes)}</span></div>
              <div className={`schedule-marker ${item.priority.toLowerCase()}`} />
              <div className="schedule-content"><span className="schedule-kind">{item.kind}</span><p>{item.title}</p></div>
              {item.taskId !== null && <button className="schedule-check" onClick={() => toggleTask(item.taskId!)} aria-label="Terminer la tâche"><Icon name="check" size={14} /></button>}
            </div>) : <p className="empty-inline">Ta journée est libre — parfait pour respirer.</p>}
          </div>
          <div className="break-callout"><div className="break-icon"><Icon name="spark" size={17} /></div><div><b>Pause conseillée dans 45 min</b><p>Un temps de récupération protège ton énergie.</p></div><button onClick={() => setToast("Pause de 10 minutes ajoutée à ton intention du jour.")}>Prévoir</button></div>
        </section>

        <section className="panel budget-mini">
          <div className="section-heading"><div><span className="section-kicker">ARGENT SEREIN</span><h2>Budget du mois</h2></div><button className="icon-button" onClick={() => setView("budget")} aria-label="Voir le budget"><Icon name="arrow" size={18} /></button></div>
          <div className="balance-line"><div><span>Solde actuel</span><strong>{money(data.finance.balance)}</strong></div><div className="balance-badge"><Icon name="trend" size={15} /> {data.finance.savingsRate}%</div></div>
          <div className="budget-progress-label"><span>Budget utilisé</span><b>{data.finance.budgetUsed}%</b></div>
          <Progress value={data.finance.budgetUsed} tone="coral" large />
          <div className="budget-breakdown"><div><span>Dépenses</span><b>{money(data.finance.expenses)}</b></div><div><span>Restant</span><b className="positive">{money(data.finance.budgetRemaining)}</b></div></div>
          <p className="insight-line"><Icon name="bolt" size={15} /> {data.finance.warning}</p>
        </section>
      </div>

      <div className="two-col-grid">
        <section className="panel habits-panel">
          <div className="section-heading"><div><span className="section-kicker">RITUELS</span><h2>Habitudes du jour</h2></div><button className="subtle-button" onClick={() => setView("habits")}>Voir le suivi</button></div>
          <div className="habit-list">
            {data.habits.map((habit) => <button className={`habit-row ${habit.completedToday ? "done" : ""}`} key={habit.id} onClick={() => toggleHabit(habit.id)}>
              <span className={`habit-icon habit-${habit.color}`}><Icon name={habit.icon} size={17} /></span>
              <span className="habit-copy"><b>{habit.title}</b><small>{habit.target}</small></span>
              <span className="habit-streak">{habit.streak > 0 ? `${habit.streak} j` : "À faire"}</span>
              <span className="habit-toggle">{habit.completedToday && <Icon name="check" size={14} />}</span>
            </button>)}
          </div>
        </section>

        <section className="panel goal-panel">
          <div className="section-heading"><div><span className="section-kicker">CAP SUR L’ESSENTIEL</span><h2>Objectifs en mouvement</h2></div><button className="subtle-button" onClick={() => setView("goals")}>Détails</button></div>
          <div className="goal-list">
            {data.goals.slice(0, 2).map((goal) => <article className="goal-row" key={goal.id}>
              <div className="goal-icon"><Icon name="target" size={18} /></div><div className="goal-content"><div><b>{goal.title}</b><span>{goal.progress}%</span></div><Progress value={goal.progress} /><small>Prochaine étape : {goal.nextStep}</small></div>
            </article>)}
          </div>
        </section>
      </div>

      <section className="recommendation-strip"><div className="recommendation-symbol">✦</div><div><span>CONSEIL PERSONNALISÉ</span><p>{data.recommendations[0]}</p></div><button onClick={() => setView("today")}>Passer à l’action <Icon name="arrow" size={15} /></button></section>
    </>
  );

  const renderToday = () => (
    <div className="content-columns">
      <section className="panel wide-panel">
        <div className="section-heading"><div><span className="section-kicker">JOURNÉE STRUCTURÉE</span><h2>Ton planning réaliste</h2><p className="section-description">{data.todayTasks.length} tâches prévues · {data.todayTasks.reduce((sum, task) => sum + task.estimatedMinutes, 0)} min de concentration · des pauses incluses</p></div><button className="primary-button small" onClick={() => setModal("task")}><Icon name="plus" size={16} /> Tâche</button></div>
        <div className="timeline">
          {schedule.map((item) => <div className="timeline-item" key={item.id}><div className="timeline-hour">{formatTime(item.startsAt)}</div><div className="timeline-line"><span className={`timeline-dot ${item.priority.toLowerCase()}`} /></div><div className="timeline-card"><span>{item.kind}</span><b>{item.title}</b><small><Icon name="clock" size={13} /> {duration(item.durationMinutes)}</small>{item.taskId !== null && <button className="mini-action" onClick={() => toggleTask(item.taskId!)}>{item.taskStatus === "Terminée" ? "Réouvrir" : "Terminer"}</button>}</div></div>)}
          <div className="timeline-item break-item"><div className="timeline-hour">15:10</div><div className="timeline-line"><span className="timeline-dot break" /></div><div className="timeline-card"><span>Récupération</span><b>Pause sans écran</b><small><Icon name="spark" size={13} /> 15 min pour retrouver de l’énergie</small></div></div>
        </div>
      </section>
      <aside className="aside-stack">
        <section className="panel priorities-panel"><span className="section-kicker">PRIORITÉS INTELLIGENTES</span><h2>À ne pas laisser filer</h2>{data.focusTasks.map((task, index) => <div className="priority-line" key={task.id}><span>0{index + 1}</span><div><b>{task.title}</b><small>{task.priority} · {task.estimatedMinutes} min</small></div></div>)}</section>
        <section className="panel mini-alert-panel"><div className="alert-icon"><Icon name="bell" size={18} /></div><div><b>Rappel doux</b><p>Tu as accompli {data.stats.dailyProductivity}% du programme. Un petit pas maintenant suffit.</p></div></section>
      </aside>
    </div>
  );

  const renderWeek = () => {
    const days = Array.from({ length: 7 }, (_, index) => { const date = new Date(); date.setDate(date.getDate() + index); return date; });
    const keyOf = (value: Date | string) => { const date = new Date(value); return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`; };
    return <section className="panel week-panel"><div className="section-heading"><div><span className="section-kicker">SEMAINE EN COURS</span><h2>Une vue claire, sans surcharge</h2><p className="section-description">Les urgences sont concentrées tôt, les tâches normales restent flexibles.</p></div><button className="subtle-button" onClick={() => setModal("task")}>+ Ajouter</button></div><div className="week-grid">{days.map((date) => { const entries = data.weekTasks.filter((task) => keyOf(task.dueAt) === keyOf(date)); return <div className={`day-column ${keyOf(date) === keyOf(new Date()) ? "today-column" : ""}`} key={date.toISOString()}><div className="day-head"><span>{new Intl.DateTimeFormat("fr-FR", { weekday: "short" }).format(date)}</span><b>{date.getDate()}</b></div>{entries.length ? entries.map((task) => <button className={`week-task ${task.priority.toLowerCase()}`} key={task.id} onClick={() => toggleTask(task.id)}><span>{formatTime(task.dueAt)}</span>{task.title}</button>) : <div className="day-empty">Libre</div>}</div>; })}</div><div className="week-summary"><div><Icon name="spark" size={18} /><span><b>Conseil de charge</b> Garde vendredi après-midi léger : la semaine contient {data.weekTasks.filter((task) => task.priority === "Urgent").length} priorité(s) urgente(s).</span></div><button onClick={() => setToast("Les tâches normales peuvent être déplacées à vendredi.")}>Optimiser ma semaine</button></div></section>;
  };

  const renderBudget = () => <div className="content-columns budget-page"><section className="panel wide-panel"><div className="section-heading"><div><span className="section-kicker">FINANCES DU MOIS</span><h2>Ton argent, sans stress</h2><p className="section-description">Chaque mouvement est classé pour que tu gardes la main.</p></div><button className="primary-button small" onClick={() => setModal("expense")}><Icon name="plus" size={16} /> Mouvement</button></div><div className="finance-cards"><article><span>Solde actuel</span><strong>{money(data.finance.balance)}</strong><small>Après tous les mouvements enregistrés</small></article><article><span>Revenus du mois</span><strong className="green">{money(data.finance.income)}</strong><small>Épargne estimée {data.finance.savingsRate}%</small></article><article><span>Dépenses du mois</span><strong className="coral-text">{money(data.finance.expenses)}</strong><small>{money(data.finance.budgetRemaining)} avant la limite</small></article></div><div className="category-section"><div className="section-heading tight"><div><h3>Dépenses par catégorie</h3><p>{data.finance.warning}</p></div></div>{data.finance.categories.map((category, index) => <div className="category-row" key={category.name}><span className={`category-mark mark-${index}`}>{category.name.slice(0, 1)}</span><div><div><b>{category.name}</b><span>{money(category.value)}</span></div><Progress value={category.percentage} tone={index === 0 ? "coral" : index === 1 ? "violet" : "teal"} /></div><small>{category.percentage}%</small></div>)}{!data.finance.categories.length && <p className="empty-inline">Aucune dépense enregistrée ce mois-ci.</p>}</div></section><aside className="aside-stack"><section className="panel savings-card"><span className="section-kicker">OBJECTIF ÉPARGNE</span><div className="savings-amount"><strong>{money(data.finance.savings)}</strong><span>ce mois</span></div><Progress value={Math.max(0, data.finance.savingsRate)} tone="teal" large /><p>Tu as économisé <b>{data.finance.savingsRate}%</b> de tes revenus.</p><button onClick={() => setModal("profile")}>Ajuster mon budget</button></section><section className="panel advice-card"><div className="advice-star">✦</div><h3>Un geste simple</h3><p>Prévois un plafond loisir pour garder tes petites dépenses choisies, pas subies.</p><button onClick={() => setToast("Astuce sauvegardée dans tes recommandations.")}>J’en tiens compte</button></section></aside></div>;

  const renderHabits = () => <section className="panel habits-full"><div className="section-heading"><div><span className="section-kicker">SUIVI QUOTIDIEN</span><h2>Les gestes qui font ton équilibre</h2><p className="section-description">Coche ce qui est fait, sans pression : la régularité compte plus que la perfection.</p></div><div className="habit-score"><b>{data.stats.habitsDone}/{data.stats.habitsTotal}</b><span>aujourd’hui</span></div></div><div className="habit-full-grid">{data.habits.map((habit) => <article className={`habit-card ${habit.completedToday ? "complete" : ""}`} key={habit.id}><div className={`habit-icon habit-${habit.color}`}><Icon name={habit.icon} size={22} /></div><button className={`habit-big-check ${habit.completedToday ? "checked" : ""}`} onClick={() => toggleHabit(habit.id)} aria-label="Mettre à jour l’habitude">{habit.completedToday && <Icon name="check" size={16} />}</button><h3>{habit.title}</h3><p>Objectif · {habit.target}</p><div className="habit-stat-line"><span><b>{habit.streak}</b> jours de série</span><span><b>{habit.weeklyRate}%</b> semaine</span></div><Progress value={habit.weeklyRate} tone={habit.color === "orange" ? "coral" : habit.color === "blue" ? "teal" : "violet"} /></article>)}</div><div className="habit-week-summary"><Icon name="trend" size={20} /><p>Choisis une habitude oubliée et fais une version de 2 minutes aujourd’hui : c’est ce qui protège tes séries.</p></div></section>;

  const renderGoals = () => <div className="content-columns"><section className="panel wide-panel"><div className="section-heading"><div><span className="section-kicker">DIRECTION & PROGRESSION</span><h2>Objectifs en cours</h2><p className="section-description">Chaque grand cap est découpé en une prochaine action concrète.</p></div><button className="primary-button small" onClick={() => setModal("goal")}><Icon name="plus" size={16} /> Objectif</button></div><div className="goal-full-list">{data.goals.map((goal) => <article className="goal-full-card" key={goal.id}><div className="goal-full-top"><div className="large-goal-icon"><Icon name="target" size={20} /></div><div><span className="goal-status">{goal.status}</span><h3>{goal.title}</h3><p>{goal.description}</p></div><div className="goal-percent"><b>{goal.progress}%</b><span>réalisé</span></div></div><Progress value={goal.progress} large /><div className="goal-details"><span><b>Démarré</b>{formatFrenchDate(goal.startDate)}</span><span><b>Date cible</b>{formatFrenchDate(goal.targetDate)}</span><span><b>Étape suivante</b>{goal.nextStep}</span></div></article>)}</div></section><aside className="aside-stack"><section className="panel action-plan"><span className="section-kicker">PLAN D’ACTION</span><h3>Prochaine séance</h3><div className="plan-step"><span>1</span><p>Ouvre ton support et choisis un seul exercice.</p></div><div className="plan-step"><span>2</span><p>Programme 25 minutes sans notifications.</p></div><div className="plan-step"><span>3</span><p>Note ce qui bloque avant de fermer.</p></div><button onClick={() => setView("today")}>Placer dans mon planning <Icon name="arrow" size={15} /></button></section></aside></div>;

  const renderProjects = () => <section className="panel projects-page"><div className="section-heading"><div><span className="section-kicker">PROJETS ACTIFS</span><h2>Avancer étape par étape</h2><p className="section-description">Les risques sont visibles assez tôt pour ajuster le plan.</p></div><button className="primary-button small" onClick={() => setModal("project")}><Icon name="plus" size={16} /> Projet</button></div><div className="project-list">{data.projects.map((project) => <article className="project-card" key={project.id}><div className="project-head"><div className="project-symbol"><Icon name="layers" size={20} /></div><div><span>{project.status}</span><h3>{project.title}</h3><p>{project.description}</p></div><b className="project-percent">{project.progress}%</b></div><Progress value={project.progress} tone="violet" large /><div className="project-foot"><span><Icon name="calendar" size={14} /> Échéance {formatFrenchDate(project.deadline)}</span><span className="risk"><Icon name="flag" size={14} /> {project.risk}</span><button onClick={() => setToast("Le prochain jalon a été ajouté à tes priorités.")}>Voir les étapes <Icon name="arrow" size={14} /></button></div></article>)}</div></section>;

  const renderStudies = () => <div className="content-columns"><section className="panel wide-panel"><div className="section-heading"><div><span className="section-kicker">APPRENTISSAGE</span><h2>Études & révisions</h2><p className="section-description">Un rythme régulier vaut mieux qu’une longue session au dernier moment.</p></div><button className="subtle-button" onClick={() => setModal("task")}>Planifier une révision</button></div><div className="study-hero"><div><span>Temps étudié aujourd’hui</span><strong>{duration(data.stats.studyMinutes)}</strong><p>Objectif : 1 h 30 de travail profond</p></div><div className="study-ring"><b>{Math.min(100, Math.round((data.stats.studyMinutes / 90) * 100))}%</b><span>objectif</span></div></div><div className="subject-list"><div className="subject-row"><div className="subject-dot violet" /><div><b>Psychologie</b><span>Chapitre 4 · dossier à rendre</span></div><Progress value={65} /><span className="subject-status">En cours</span></div><div className="subject-row"><div className="subject-dot teal" /><div><b>Statistiques</b><span>Révision des probabilités</span></div><Progress value={42} tone="teal" /><span className="subject-status">À revoir</span></div><div className="subject-row"><div className="subject-dot coral" /><div><b>Python</b><span>Fonctions et listes</span></div><Progress value={58} tone="coral" /><span className="subject-status">En progrès</span></div></div></section><aside className="aside-stack"><section className="panel exam-card"><span className="section-kicker">PROCHAIN EXAMEN</span><h3>{data.events.find((event) => event.kind === "Examen")?.title ?? "Aucun examen planifié"}</h3><p><Icon name="calendar" size={14} /> {data.events.find((event) => event.kind === "Examen") ? formatFrenchDate(data.events.find((event) => event.kind === "Examen")!.startsAt) : "À programmer"}</p><Progress value={54} tone="coral" /><b>54% de préparation</b><button onClick={() => setToast("Calendrier de révision : 3 sessions de 45 min recommandées.")}>Créer le calendrier de révision</button></section></aside></div>;

  const renderStats = () => <section className="panel stats-page"><div className="section-heading"><div><span className="section-kicker">TA PROGRESSION</span><h2>Statistiques qui aident à décider</h2><p className="section-description">Les chiffres servent à ajuster ton rythme, jamais à te juger.</p></div><button className="subtle-button" onClick={() => setToast(buildReport(state, "hebdomadaire"))}>Rapport hebdomadaire</button></div><div className="metrics-grid"><article><span>Productivité du jour</span><strong>{data.stats.dailyProductivity}%</strong><Progress value={data.stats.dailyProductivity} tone="violet" /></article><article><span>Productivité semaine</span><strong>{data.stats.weeklyProductivity}%</strong><Progress value={data.stats.weeklyProductivity} tone="teal" /></article><article><span>Productivité mois</span><strong>{data.stats.monthlyProductivity}%</strong><Progress value={data.stats.monthlyProductivity} tone="coral" /></article><article><span>Taux de réalisation</span><strong>{data.stats.completionRate}%</strong><Progress value={data.stats.completionRate} tone="violet" /></article></div><div className="stat-columns"><div><h3>Répartition de ton temps</h3><div className="time-bars"><div><span>Travail</span><i><b style={{ width: "76%" }} /></i><strong>{duration(data.stats.workMinutes)}</strong></div><div><span>Études</span><i><b className="teal" style={{ width: "48%" }} /></i><strong>{duration(data.stats.studyMinutes)}</strong></div><div><span>Pauses</span><i><b className="coral" style={{ width: "28%" }} /></i><strong>{duration(data.stats.breakMinutes)}</strong></div><div><span>Loisirs</span><i><b className="yellow" style={{ width: "44%" }} /></i><strong>{duration(data.stats.leisureMinutes)}</strong></div></div></div><div className="stats-insight"><div className="advice-star">✦</div><h3>Lecture du rythme</h3><p>Tu avances bien quand tes journées ont une priorité forte et un créneau de récupération. Tâches en retard : <b>{data.stats.lateTasks}</b>.</p><button onClick={() => setView("today")}>Ajuster ma journée</button></div></div></section>;

  const mainContent: Record<View, () => React.ReactNode> = { dashboard: renderOverview, today: renderToday, week: renderWeek, budget: renderBudget, habits: renderHabits, goals: renderGoals, projects: renderProjects, studies: renderStudies, stats: renderStats };

  const handleForm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries()) as Record<string, string>;
    if (modal === "task") mutate({ action: "addTask", title: values.title, category: values.category, priority: values.priority as TaskPriority, dueAt: values.dueAt ? new Date(values.dueAt).toISOString() : new Date().toISOString(), estimatedMinutes: Number(values.estimatedMinutes) }, "Nouvelle tâche ajoutée au planning.");
    if (modal === "expense") mutate({ action: "addEntry", title: values.title, type: values.type as "Revenu" | "Dépense", category: values.category, amount: Number(values.amount) }, values.type === "Revenu" ? "Revenu enregistré." : "Dépense enregistrée.");
    if (modal === "goal") mutate({ action: "addGoal", title: values.title, description: values.description, targetDate: values.targetDate ? new Date(values.targetDate).toISOString() : "" }, "Objectif créé avec sa première étape.");
    if (modal === "project") mutate({ action: "addProject", title: values.title, description: values.description, deadline: values.deadline ? new Date(values.deadline).toISOString() : "" }, "Projet ajouté à ton espace.");
    if (modal === "profile") {
      mutate({ action: "renameProfile", name: values.name });
      mutate({ action: "updateBudget", monthlyBudget: Number(values.monthlyBudget) }, isFirstRun ? `Bienvenue ${firstName(values.name)} ! Ton espace est prêt.` : "Profil mis à jour.");
      setIsFirstRun(false);
    }
    setModal(null);
  };

  return <main className="app-root">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><span>f</span></div><div><b>focusly</b><small>Ton espace personnel</small></div></div>
      <nav className="side-nav" aria-label="Navigation principale">{navItems.map((item, index) => <button className={`${view === item.view ? "active" : ""} ${index === 3 ? "nav-spacer" : ""}`} key={item.view} onClick={() => setView(item.view)}><Icon name={item.icon} size={18} /><span>{item.label}</span>{item.view === "today" && data.alerts.length > 0 && <i>{data.alerts.length}</i>}</button>)}</nav>
      <div className="sidebar-bottom">
        <button className="mini-profile" onClick={() => setModal("profile")} title="Modifier mon profil"><div className="avatar">{initials(profileName)}</div><div><b>{profileName}</b><span>Modifier mon nom</span></div><Icon name="edit" size={16} /></button>
      </div>
    </aside>

    <section className="workspace">
      <header className="topbar">
        <div className="mobile-brand"><div className="brand-mark"><span>f</span></div><b>focusly</b></div>
        <div className="topbar-title"><span>{data.overview.date} · {currentHour}</span><h1>{viewTitle}</h1></div>
        <div className="topbar-actions">
          <span className={`sync-pill ${!online ? "is-offline" : sync === "synced" ? "is-synced" : ""}`} title="Tes données sont enregistrées sur cet appareil"><Icon name={online ? "cloud" : "offline"} size={14} /> {syncLabel}</span>
          <button className="command-button" onClick={() => setModal("commands")}><Icon name="menu" size={17} /><span>Commandes</span><kbd>⌘ K</kbd></button>
          <button className="round-button" onClick={() => setModal("profile")} aria-label="Modifier mon profil"><Icon name="user" size={18} /></button>
          <button className="mobile-menu round-button" onClick={() => setModal("commands")} aria-label="Ouvrir le menu"><Icon name="menu" size={19} /></button>
        </div>
      </header>
      <div className="page-content">{mainContent[view]()}</div>
    </section>

    <nav className="bottom-nav" aria-label="Navigation mobile">{navItems.slice(0, 5).map((item) => <button className={view === item.view ? "active" : ""} key={item.view} onClick={() => setView(item.view)}><Icon name={item.icon} size={18} /><span>{item.label === "Tableau de bord" ? "Accueil" : item.label}</span></button>)}</nav>

    {toast && <div className="toast"><Icon name="check" size={16} /> {toast}</div>}

    {modal && modal !== "commands" && <div className="modal-backdrop" onMouseDown={() => !isFirstRun && setModal(null)}>
      <form className="modal-card" onSubmit={handleForm} onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <div><span className="section-kicker">{modal === "profile" ? (isFirstRun ? "BIENVENUE" : "MON PROFIL") : "AJOUT RAPIDE"}</span><h2>{modal === "task" ? "Nouvelle tâche" : modal === "expense" ? "Mouvement financier" : modal === "goal" ? "Nouvel objectif" : modal === "project" ? "Nouveau projet" : isFirstRun ? "Comment dois-je t’appeler ?" : "Modifier mon nom"}</h2></div>
          {!isFirstRun && <button type="button" className="icon-button" onClick={() => setModal(null)}><Icon name="close" size={18} /></button>}
        </div>
        {modal === "profile" && <>
          <label>Ton nom<input required name="name" defaultValue={isFirstRun ? "" : profileName} placeholder="Ex. Camille Martin" maxLength={40} autoFocus /></label>
          <label>Budget mensuel (€)<input name="monthlyBudget" type="number" min="0" step="10" defaultValue={state.profile.monthlyBudget} /></label>
          <p className="form-note"><Icon name="bolt" size={14} /> Tes données restent sur cet appareil et fonctionnent hors-ligne.</p>
        </>}
        {modal === "task" && <>
          <label>Nom de la tâche<input required name="title" placeholder="Ex. Réviser le chapitre 5" autoFocus /></label>
          <div className="form-grid"><label>Priorité<select name="priority" defaultValue="Important"><option>Urgent</option><option>Important</option><option>Normal</option></select></label><label>Catégorie<select name="category" defaultValue="Études"><option>Études</option><option>Personnel</option><option>Finances</option><option>Administratif</option><option>Santé</option><option>Organisation</option></select></label></div>
          <div className="form-grid"><label>Échéance<input name="dueAt" type="datetime-local" defaultValue={new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)} /></label><label>Temps estimé<input name="estimatedMinutes" type="number" min="5" step="5" defaultValue="30" /></label></div>
        </>}
        {modal === "expense" && <>
          <label>Libellé<input required name="title" placeholder="Ex. Déjeuner" autoFocus /></label>
          <div className="form-grid"><label>Type<select name="type" defaultValue="Dépense"><option>Dépense</option><option>Revenu</option></select></label><label>Montant (€)<input required name="amount" type="number" min="0" step="0.01" placeholder="0,00" /></label></div>
          <label>Catégorie<select name="category" defaultValue="Nourriture">{expenseCategoriesList.map((category) => <option key={category}>{category}</option>)}</select></label>
        </>}
        {modal === "goal" && <>
          <label>Objectif<input required name="title" placeholder="Ex. Apprendre Python" autoFocus /></label>
          <label>Pourquoi est-ce important ?<textarea name="description" placeholder="Une intention qui t’aide à rester motivé(e)." /></label>
          <label>Date cible<input name="targetDate" type="date" /></label>
          <p className="form-note"><Icon name="spark" size={14} /> Nous créons automatiquement une première étape réalisable.</p>
        </>}
        {modal === "project" && <>
          <label>Nom du projet<input required name="title" placeholder="Ex. Lancer mon portfolio" autoFocus /></label>
          <label>Description<textarea name="description" placeholder="Résultat attendu et périmètre du projet." /></label>
          <label>Échéance<input name="deadline" type="date" /></label>
        </>}
        <div className="modal-actions">{!isFirstRun && <button type="button" className="secondary-button" onClick={() => setModal(null)}>Annuler</button>}<button className="primary-button">{isFirstRun ? "Commencer" : "Enregistrer"} <Icon name="arrow" size={16} /></button></div>
      </form>
    </div>}

    {modal === "commands" && <div className="modal-backdrop" onMouseDown={() => setModal(null)}><div className="command-modal" onMouseDown={(event) => event.stopPropagation()}><div className="command-search"><Icon name="menu" size={17} /><span>Tape une commande ou choisis une vue</span><kbd>ESC</kbd></div><div className="command-list">{commandItems.map((command) => <button key={command.label} onClick={() => { if (command.profile) { setModal("profile"); return; } setView(command.view); setModal(null); if (command.report) setToast(buildReport(state, command.report)); }}><span className="command-icon"><Icon name={command.profile ? "user" : navItems.find((item) => item.view === command.view)?.icon ?? "grid"} size={17} /></span><span><b>{command.label}</b><small>{command.description}</small></span><Icon name="arrow" size={16} /></button>)}</div><div className="command-footer"><span><kbd>↵</kbd> sélectionner</span><span><kbd>esc</kbd> fermer</span></div></div></div>}
  </main>;
}
