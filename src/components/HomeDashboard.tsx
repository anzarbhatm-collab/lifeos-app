import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Clock,
  Edit3,
  RefreshCw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { DAILY_MOTIVATIONS } from "../data/seedData";
import { useLifeOS } from "../context/LifeOSContext";
import { formatCurrency, formatDisplayDate } from "../i18n/translations";
import { DashboardCardId, DayOfWeek, TimetableCategory } from "../types/lifeos";
import studentAvatar from "../assets/images/student_avatar_profile_1796653124458.jpg";
import { ProgressRing } from "./Charts";

const CARD_META: { id: DashboardCardId; label: string }[] = [
  { id: "progress", label: "Daily Progress & Key Metrics" },
  { id: "timetable", label: "Today's School Timetable" },
  { id: "tasks", label: "Pending & Overdue Tasks" },
  { id: "reminders", label: "Upcoming Reminders" },
  { id: "finance", label: "Today & Monthly Finance" },
  { id: "study", label: "Study Hours & Focus Timer" },
  { id: "habits", label: "Daily Habits Checklist" },
  { id: "goals", label: "Goal Progress" },
  { id: "notes", label: "Quick Notes Scratchpad" },
  { id: "motivation", label: "Daily Motivational Note" },
];

export const HomeDashboard: React.FC = () => {
  const {
    t,
    settings,
    updateSettings,
    tasks,
    toggleTaskComplete,
    timetable,
    reminders,
    transactions,
    focusSessions,
    habits,
    toggleHabitToday,
    goals,
    notes,
    saveNotes,
    pomoRunning,
    pomoSecondsLeft,
    pomoSubject,
    setActiveTab,
    setPlannerSubTab,
    setFinanceSubTab,
    setGrowthSubTab,
    setProfileSubTab,
  } = useLifeOS();

  const [now, setNow] = useState(() => new Date());
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [quoteIdx, setQuoteIdx] = useState(() => new Date().getDate() % DAILY_MOTIVATIONS.length);
  const [quickNoteTitle, setQuickNoteTitle] = useState("");
  const [quickNoteBody, setQuickNoteBody] = useState("");
  const [noteSavedToast, setNoteSavedToast] = useState(false);
  const [homeTtCategory, setHomeTtCategory] = useState<"all" | TimetableCategory>("all");

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const todayISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const currentMonth = todayISO.slice(0, 7);

  const hour = now.getHours();
  const greeting =
    hour < 12
      ? t.greetingMorning
      : hour < 17
        ? t.greetingAfternoon
        : hour < 21
          ? t.greetingEvening
          : t.greetingNight;

  const formattedDate = now.toLocaleDateString(
    settings.language === "hi" ? "hi-IN" : settings.language === "ur" ? "ur-PK" : "en-IN",
    { weekday: "long", day: "numeric", month: "long", year: "numeric" }
  );

  const formattedClock = now
    .toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    })
    .toLowerCase();

  // Live aggregated metrics
  const todayTasks = tasks.filter((tk) => tk.date === todayISO);
  const overdueTasks = tasks.filter((tk) => !tk.completed && tk.date < todayISO);
  const pendingTasks = tasks.filter((tk) => !tk.completed);
  const completedTodayTasks = todayTasks.filter((tk) => tk.completed).length;

  const habitsCompletedToday = habits.filter((h) => h.completedDates.includes(todayISO)).length;
  const habitPct = habits.length > 0 ? Math.round((habitsCompletedToday / habits.length) * 100) : 0;

  const todayFocusMins = focusSessions
    .filter((f) => f.mode === "focus" && f.completedAt.startsWith(todayISO))
    .reduce((sum, f) => sum + f.durationMinutes, 0);

  const taskPct = todayTasks.length > 0 ? Math.round((completedTodayTasks / todayTasks.length) * 100) : 100;
  const studyTargetMetPct = Math.min(100, Math.round((todayFocusMins / 90) * 100));
  const dailyProgressPct = Math.round((taskPct + habitPct + studyTargetMetPct) / 3);

  const todayExpense = transactions
    .filter((tx) => tx.type === "expense" && tx.date === todayISO)
    .reduce((sum, tx) => sum + tx.amount, 0);

  const monthExpense = transactions
    .filter((tx) => tx.type === "expense" && tx.date.startsWith(currentMonth))
    .reduce((sum, tx) => sum + tx.amount, 0);

  const monthIncome = transactions
    .filter((tx) => tx.type === "income" && tx.date.startsWith(currentMonth))
    .reduce((sum, tx) => sum + tx.amount, 0);

  const goalOverallPct = useMemo(() => {
    if (goals.length === 0) return 0;
    const total = goals.reduce((acc, g) => {
      if (g.milestones.length === 0) return acc;
      const done = g.milestones.filter((m) => m.done).length;
      return acc + (done / g.milestones.length) * 100;
    }, 0);
    return Math.round(total / goals.length);
  }, [goals]);

  const weekdayIndex = now.getDay(); // 0=Sun..6=Sat
  const dayMap: Record<number, DayOfWeek> = {
    1: "Mon",
    2: "Tue",
    3: "Wed",
    4: "Thu",
    5: "Fri",
    6: "Sat",
  };
  const activeSchoolDay: DayOfWeek = dayMap[weekdayIndex] ?? "Mon";
  const isSunday = weekdayIndex === 0;
  const dayTimetable = timetable
    .filter((slot) => {
      const catMatch = homeTtCategory === "all" || (slot.category ?? "school") === homeTtCategory;
      const dayMatch = slot.day === "Daily" || slot.day === activeSchoolDay;
      return catMatch && dayMatch;
    })
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const upcomingReminders = reminders
    .filter((r) => r.date >= todayISO)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);

  const isVisible = (id: DashboardCardId) => settings.visibleDashboardCards.includes(id);

  const toggleCardVisibility = (id: DashboardCardId) => {
    const exists = settings.visibleDashboardCards.includes(id);
    const next = exists
      ? settings.visibleDashboardCards.filter((c) => c !== id)
      : [...settings.visibleDashboardCards, id];
    updateSettings({ visibleDashboardCards: next });
  };

  const handleSaveQuickNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickNoteBody.trim() && !quickNoteTitle.trim()) return;
    const newNote = {
      id: `note-${Date.now()}`,
      title: quickNoteTitle.trim() || "Quick Note",
      content: quickNoteBody.trim(),
      category: "Quick",
      pinned: false,
      updatedAt: new Date().toISOString(),
    };
    saveNotes([newNote, ...notes]);
    setQuickNoteTitle("");
    setQuickNoteBody("");
    setNoteSavedToast(true);
    window.setTimeout(() => setNoteSavedToast(false), 2200);
  };

  const pomoMM = String(Math.floor(pomoSecondsLeft / 60)).padStart(2, "0");
  const pomoSS = String(pomoSecondsLeft % 60).padStart(2, "0");

  return (
    <div className="space-y-6">
      {/* Greeting & Real-Time Live Clock Header */}
      <section className="rounded-2xl bg-gradient-to-br from-indigo-600 via-teal-600 to-emerald-600 dark:from-indigo-900 dark:via-teal-900 dark:to-emerald-950 text-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <img
              src={studentAvatar}
              alt={settings.userName}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-2xl object-cover border-2 border-white/30 shrink-0 bg-white/10"
            />
            <div className="min-w-0">
              <p className="text-xs text-indigo-100 truncate">
                {formattedDate} · {settings.studentClass || "Student"}
                {settings.schoolName ? ` · ${settings.schoolName}` : ""}
              </p>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-white truncate">
                  {greeting}, {settings.userName || "Mohammad Anzar"}
                </h1>
                <button
                  onClick={() => setCustomizeOpen(true)}
                  aria-label="Edit profile and dashboard"
                  title="Edit name, class, or dashboard"
                  className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-white/80 hover:text-white hover:bg-white/15 shrink-0 transition-colors"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 text-white font-mono text-sm sm:text-base font-semibold tabular-nums flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-200" />
              <span>{formattedClock}</span>
            </div>
            <button
              onClick={() => setCustomizeOpen(true)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>{t.customizeDashboard}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Daily Progress & 4-KPI Summary */}
      {isVisible("progress") && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex items-center gap-4">
            <ProgressRing percent={dailyProgressPct} size={84} strokeWidth={8} label="Today" />
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.dailyProgress}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {completedTodayTasks}/{todayTasks.length} tasks · {habitsCompletedToday}/{habits.length} habits · {todayFocusMins}m focus
              </p>
              {overdueTasks.length > 0 && (
                <button
                  onClick={() => {
                    setActiveTab("planner");
                    setPlannerSubTab("tasks");
                  }}
                  className="mt-2 inline-block px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/60 text-xs font-medium text-rose-700 dark:text-rose-300 hover:underline"
                >
                  {overdueTasks.length} overdue task{overdueTasks.length > 1 ? "s" : ""}
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              onClick={() => {
                setActiveTab("planner");
                setPlannerSubTab("pomodoro");
              }}
              className="text-left bg-indigo-50/80 dark:bg-indigo-950/35 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 p-4 hover:border-indigo-400 dark:hover:border-indigo-700 transition-colors"
            >
              <p className="text-xs font-medium text-indigo-700 dark:text-indigo-300">{t.studyHours}</p>
              <p className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {(todayFocusMins / 60).toFixed(1)}h
              </p>
              <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1 tabular-nums">
                {todayFocusMins} mins today
              </p>
            </button>

            <button
              onClick={() => {
                setActiveTab("finance");
                setFinanceSubTab("overview");
              }}
              className="text-left bg-emerald-50/80 dark:bg-emerald-950/35 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 p-4 hover:border-emerald-400 dark:hover:border-emerald-700 transition-colors"
            >
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">{t.todayExpenses}</p>
              <p className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {formatCurrency(todayExpense, settings.currency)}
              </p>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                Month: {formatCurrency(monthExpense, settings.currency)}
              </p>
            </button>

            <button
              onClick={() => {
                setActiveTab("planner");
                setPlannerSubTab("habits");
              }}
              className="text-left bg-teal-50/80 dark:bg-teal-950/35 rounded-2xl border border-teal-200/80 dark:border-teal-900/60 p-4 hover:border-teal-400 dark:hover:border-teal-700 transition-colors"
            >
              <p className="text-xs font-medium text-teal-700 dark:text-teal-300">{t.habitCompletion}</p>
              <p className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {habitPct}%
              </p>
              <p className="text-xs text-teal-700 dark:text-teal-400 mt-1 tabular-nums">
                {habitsCompletedToday} of {habits.length} done
              </p>
            </button>

            <button
              onClick={() => {
                setActiveTab("growth");
                setGrowthSubTab("goals");
              }}
              className="text-left bg-amber-50/80 dark:bg-amber-950/35 rounded-2xl border border-amber-200/80 dark:border-amber-900/60 p-4 hover:border-amber-400 dark:hover:border-amber-700 transition-colors"
            >
              <p className="text-xs font-medium text-amber-800 dark:text-amber-300">{t.goalProgress}</p>
              <p className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {goalOverallPct}%
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-400 mt-1 tabular-nums">
                {goals.length} active goals
              </p>
            </button>
          </div>
        </section>
      )}

      {/* Main Customizable Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left / Primary Column */}
        <div className="lg:col-span-7 space-y-5">
          {isVisible("tasks") && (
            <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {t.pendingTasks}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {pendingTasks.length} remaining · {overdueTasks.length} overdue
                  </p>
                </div>
                <button
                  onClick={() => {
                    setActiveTab("planner");
                    setPlannerSubTab("tasks");
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <span>Open Planner</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-1">
                {pendingTasks.slice(0, 5).length === 0 ? (
                  <p className="py-6 text-sm text-slate-500 dark:text-slate-400 text-center">
                    All tasks are completed. Great discipline today.
                  </p>
                ) : (
                  pendingTasks.slice(0, 5).map((tk) => {
                    const isOver = tk.date < todayISO;
                    const priorityBadge = isOver
                      ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                      : tk.priority === "high"
                        ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                        : tk.priority === "medium"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                          : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300";
                    return (
                      <div key={tk.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            onClick={() => toggleTaskComplete(tk.id)}
                            aria-label={`Mark ${tk.title} complete`}
                            className="mt-0.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 min-w-[28px] min-h-[28px] flex items-center justify-center"
                          >
                            {tk.completed ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Circle className="w-5 h-5" />
                            )}
                          </button>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                              {tk.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {tk.category} · {formatDisplayDate(tk.date)} {tk.time}
                            </p>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium capitalize shrink-0 ${priorityBadge}`}>
                          {isOver ? "Overdue" : tk.priority}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}

          {isVisible("timetable") && (
            <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {t.todayTimetable}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {settings.schoolName} · {isSunday ? "Sunday (Daily + Mon)" : activeSchoolDay} · Break {settings.breakTime}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setActiveTab("planner");
                    setPlannerSubTab("school");
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <span>Manage Lists</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl mt-3 overflow-x-auto">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "school", label: "School Classes" },
                    { id: "study", label: "Self-Study / Coding" },
                    { id: "sports", label: "Sports" },
                    { id: "routine", label: "Daily Routine" },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setHomeTtCategory(cat.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      homeTtCategory === cat.id
                        ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-2">
                {dayTimetable.length === 0 ? (
                  <p className="py-6 text-sm text-slate-500 dark:text-slate-400 text-center">
                    No entries scheduled for this category today.
                  </p>
                ) : (
                  dayTimetable.map((slot) => {
                    const cat = slot.category ?? "school";
                    const badgeClass =
                      cat === "school"
                        ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : cat === "study"
                          ? "bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"
                          : cat === "sports"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300";
                    const catLabel =
                      cat === "school"
                        ? "School"
                        : cat === "study"
                          ? "Study"
                          : cat === "sports"
                            ? "Sports"
                            : "Routine";
                    return (
                      <div key={slot.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium shrink-0 ${badgeClass}`}>
                              {catLabel}
                            </span>
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                              {slot.subject}
                            </p>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {slot.teacher} · {slot.classroom} · {slot.day}
                          </p>
                        </div>
                        <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                          {slot.startTime} – {slot.endTime}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}

          {isVisible("habits") && (
            <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {t.habitCompletion}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {habitsCompletedToday} of {habits.length} completed today ({habitPct}%)
                  </p>
                </div>
                <button
                  onClick={() => {
                    setActiveTab("planner");
                    setPlannerSubTab("habits");
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <span>All Habits</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                {habits.slice(0, 6).map((h) => {
                  const done = h.completedDates.includes(todayISO);
                  return (
                    <button
                      key={h.id}
                      onClick={() => toggleHabitToday(h.id)}
                      className={`min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center gap-2.5 transition-colors ${
                        done
                          ? "border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-slate-900 dark:text-slate-100"
                          : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span className="text-xs font-medium truncate">{h.title}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Right / Secondary Column */}
        <div className="lg:col-span-5 space-y-5">
          {isVisible("finance") && (
            <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {t.monthlySpending}
                </h2>
                <button
                  onClick={() => {
                    setActiveTab("finance");
                    setFinanceSubTab("overview");
                  }}
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
                >
                  Open Finance
                </button>
              </div>
              <div className="grid grid-cols-3 gap-3 mt-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Spent</p>
                  <p className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                    {formatCurrency(monthExpense, settings.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Income</p>
                  <p className="text-base font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {formatCurrency(monthIncome, settings.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Budget Left</p>
                  <p
                    className={`text-base font-bold tabular-nums mt-0.5 ${
                      settings.monthlyBudget - monthExpense < 0
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-slate-900 dark:text-slate-100"
                    }`}
                  >
                    {formatCurrency(settings.monthlyBudget - monthExpense, settings.currency)}
                  </p>
                </div>
              </div>
              <div className="mt-4">
                <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      monthExpense > settings.monthlyBudget
                        ? "bg-rose-600"
                        : "bg-emerald-600 dark:bg-emerald-500"
                    }`}
                    style={{
                      width: `${Math.min(100, Math.round((monthExpense / Math.max(1, settings.monthlyBudget)) * 100))}%`,
                    }}
                  />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
                  {Math.round((monthExpense / Math.max(1, settings.monthlyBudget)) * 100)}% of {formatCurrency(settings.monthlyBudget, settings.currency)} monthly budget used
                </p>
              </div>
            </section>
          )}

          {isVisible("study") && (
            <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Focus Timer
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Subject: {pomoSubject} · {pomoRunning ? "Running" : "Ready"}
                  </p>
                </div>
                <div className="text-2xl font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {pomoMM}:{pomoSS}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {todayFocusMins} mins logged today
                </span>
                <button
                  onClick={() => {
                    setActiveTab("planner");
                    setPlannerSubTab("pomodoro");
                  }}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium whitespace-nowrap transition-colors"
                >
                  Open Focus Timer
                </button>
              </div>
            </section>
          )}

          {isVisible("reminders") && (
            <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {t.upcomingReminders}
                </h2>
                <button
                  onClick={() => {
                    setActiveTab("planner");
                    setPlannerSubTab("calendar");
                  }}
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
                >
                  Calendar
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-1">
                {upcomingReminders.length === 0 ? (
                  <p className="py-4 text-xs text-slate-500 dark:text-slate-400">No upcoming reminders.</p>
                ) : (
                  upcomingReminders.map((r) => (
                    <div key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {r.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {r.kind.replace("_", " ")} · {r.note || r.time}
                        </p>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                        {formatDisplayDate(r.date)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {isVisible("goals") && (
            <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {t.goalProgress}
                </h2>
                <button
                  onClick={() => {
                    setActiveTab("growth");
                    setGrowthSubTab("goals");
                  }}
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
                >
                  All Goals
                </button>
              </div>
              <div className="space-y-3 mt-3">
                {goals.slice(0, 3).map((g) => {
                  const done = g.milestones.filter((m) => m.done).length;
                  const pct = g.milestones.length ? Math.round((done / g.milestones.length) * 100) : 0;
                  return (
                    <div key={g.id}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate">{g.title}</span>
                        <span className="tabular-nums text-slate-500 dark:text-slate-400 shrink-0 ml-2">{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-teal-600 dark:bg-teal-400" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {isVisible("notes") && (
            <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {t.quickNotes}
                </h2>
                <button
                  onClick={() => {
                    setActiveTab("profile");
                    setProfileSubTab("notes");
                  }}
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
                >
                  Open Vault & Notes
                </button>
              </div>
              <form onSubmit={handleSaveQuickNote} className="space-y-2.5 mt-3">
                <input
                  type="text"
                  value={quickNoteTitle}
                  onChange={(e) => setQuickNoteTitle(e.target.value)}
                  placeholder="Note title (optional)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <textarea
                  rows={2}
                  value={quickNoteBody}
                  onChange={(e) => setQuickNoteBody(e.target.value)}
                  placeholder="Jot down a formula, homework note, or idea..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <div className="flex items-center justify-between">
                  <span className="text-xs text-emerald-600 dark:text-emerald-400">
                    {noteSavedToast ? "Saved to Quick Notes" : `${notes.length} notes stored locally`}
                  </span>
                  <button
                    type="submit"
                    className="min-h-[38px] px-4 py-1.5 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white text-xs font-medium hover:opacity-90 whitespace-nowrap"
                  >
                    Save Note
                  </button>
                </div>
              </form>
            </section>
          )}

          {isVisible("motivation") && (
            <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-center justify-between gap-3 mb-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.dailyMotivation}
                </h2>
                <button
                  onClick={() => setQuoteIdx((i) => (i + 1) % DAILY_MOTIVATIONS.length)}
                  aria-label="Next motivational note"
                  className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                “{DAILY_MOTIVATIONS[quoteIdx]}”
              </p>
            </section>
          )}
        </div>
      </div>

      {/* Customize Dashboard Modal */}
      {customizeOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.customizeDashboard}
              </h3>
              <button
                onClick={() => setCustomizeOpen(false)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 max-h-[65vh] overflow-y-auto">
              <div className="space-y-2.5 pb-4 border-b border-slate-100 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Profile & School Details
                </p>
                <div>
                  <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={settings.userName}
                    onChange={(e) => updateSettings({ userName: e.target.value })}
                    placeholder="Enter your name"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                      Class / Stream
                    </label>
                    <input
                      type="text"
                      value={settings.studentClass}
                      onChange={(e) => updateSettings({ studentClass: e.target.value })}
                      placeholder="e.g. Class 11 · Science"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                      School Name
                    </label>
                    <input
                      type="text"
                      value={settings.schoolName}
                      onChange={(e) => updateSettings({ schoolName: e.target.value })}
                      placeholder="Your school name"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Visible Dashboard Cards
                </p>
                {CARD_META.map((card) => {
                  const checked = isVisible(card.id);
                  return (
                    <label
                      key={card.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                        {card.label}
                      </span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCardVisibility(card.id)}
                        className="w-4 h-4 accent-indigo-600"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setCustomizeOpen(false)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
