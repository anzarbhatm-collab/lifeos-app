import React, { useMemo, useState } from "react";
import {
  Bell,
  BookOpen,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Edit3,
  GraduationCap,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
  Trash2,
  Award,
} from "lucide-react";
import { useLifeOS } from "../context/LifeOSContext";
import { formatDisplayDate, getTodayISO } from "../i18n/translations";
import {
  CalendarReminder,
  DayOfWeek,
  ExamRecord,
  TaskCategory,
  TaskItem,
  TaskPriority,
  TaskRepeat,
  TimetableCategory,
  TimetableSlot,
} from "../types/lifeos";
import { triggerLocalNotification } from "../utils/soundAndNotify";
import { SimpleBarChart } from "./Charts";

const DAYS: DayOfWeek[] = ["Daily", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TIMETABLE_CATEGORIES: {
  id: TimetableCategory;
  label: string;
  badgeClass: string;
  subjectLabel: string;
  teacherLabel: string;
  roomLabel: string;
}[] = [
  {
    id: "school",
    label: "School Classes",
    badgeClass: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
    subjectLabel: "Subject name (e.g. Mathematics)",
    teacherLabel: "Teacher name",
    roomLabel: "Classroom #",
  },
  {
    id: "study",
    label: "Self-Study / Coding",
    badgeClass: "bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300",
    subjectLabel: "Topic / Skill (e.g. Python Loops)",
    teacherLabel: "Resource / Book / Course",
    roomLabel: "Study spot",
  },
  {
    id: "sports",
    label: "Sports / Practice",
    badgeClass: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    subjectLabel: "Sport / Activity (e.g. Cricket)",
    teacherLabel: "Coach / Group",
    roomLabel: "Ground / Court",
  },
  {
    id: "routine",
    label: "Daily Routine",
    badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    subjectLabel: "Routine item (e.g. Morning Prep)",
    teacherLabel: "Habit / Note",
    roomLabel: "Location",
  },
];
const TASK_CATEGORIES: TaskCategory[] = ["Study", "School", "Coding", "Personal", "Family", "Health"];

export const PlannerView: React.FC = () => {
  const {
    t,
    plannerSubTab,
    setPlannerSubTab,
    settings,
    updateSettings,
    tasks,
    saveTasks,
    toggleTaskComplete,
    timetable,
    saveTimetable,
    subjects,
    saveSubjects,
    exams,
    saveExams,
    scholarships,
    saveScholarships,
    habits,
    saveHabits,
    toggleHabitToday,
    reminders,
    saveReminders,
    focusSessions,
    pomoMode,
    pomoSecondsLeft,
    pomoRunning,
    pomoSubject,
    pomoCycleCount,
    setPomoSubject,
    startPausePomodoro,
    resetPomodoro,
    switchPomodoroMode,
  } = useLifeOS();

  const todayISO = getTodayISO();

  // ---------------- TASKS STATE ----------------
  const [taskFilter, setTaskFilter] = useState<"all" | "today" | "week" | "month" | "overdue" | "completed">("all");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskDate, setTaskDate] = useState(todayISO);
  const [taskTime, setTaskTime] = useState("17:00");
  const [taskPriority, setTaskPriority] = useState<TaskPriority>("medium");
  const [taskCat, setTaskCat] = useState<TaskCategory>("Study");
  const [taskRepeat, setTaskRepeat] = useState<TaskRepeat>("none");
  const [taskNotify, setTaskNotify] = useState(true);
  const [taskError, setTaskError] = useState("");

  const filteredTasks = useMemo(() => {
    const dtNow = new Date();
    const weekLater = new Date(dtNow);
    weekLater.setDate(dtNow.getDate() + 7);
    const weekISO = weekLater.toISOString().slice(0, 10);
    const monthPrefix = todayISO.slice(0, 7);

    return tasks
      .filter((tk) => {
        if (taskFilter === "today") return tk.date === todayISO;
        if (taskFilter === "week") return tk.date >= todayISO && tk.date <= weekISO;
        if (taskFilter === "month") return tk.date.startsWith(monthPrefix);
        if (taskFilter === "overdue") return !tk.completed && tk.date < todayISO;
        if (taskFilter === "completed") return tk.completed;
        return true;
      })
      .sort((a, b) => Number(a.completed) - Number(b.completed) || a.date.localeCompare(b.date));
  }, [tasks, taskFilter, todayISO]);

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) {
      setTaskError("Please enter a task title.");
      return;
    }
    setTaskError("");
    if (editingTaskId) {
      const next = tasks.map((tk) =>
        tk.id === editingTaskId
          ? {
              ...tk,
              title: taskTitle.trim(),
              description: taskDesc.trim(),
              date: taskDate,
              time: taskTime,
              priority: taskPriority,
              category: taskCat,
              repeat: taskRepeat,
              notify: taskNotify,
            }
          : tk
      );
      saveTasks(next);
      setEditingTaskId(null);
    } else {
      const newTask: TaskItem = {
        id: `task-${Date.now()}`,
        title: taskTitle.trim(),
        description: taskDesc.trim(),
        date: taskDate,
        time: taskTime,
        priority: taskPriority,
        category: taskCat,
        repeat: taskRepeat,
        completed: false,
        notify: taskNotify,
        createdAt: new Date().toISOString(),
      };
      saveTasks([newTask, ...tasks]);
    }
    setTaskTitle("");
    setTaskDesc("");
  };

  const startEditTask = (tk: TaskItem) => {
    setEditingTaskId(tk.id);
    setTaskTitle(tk.title);
    setTaskDesc(tk.description);
    setTaskDate(tk.date);
    setTaskTime(tk.time);
    setTaskPriority(tk.priority);
    setTaskCat(tk.category);
    setTaskRepeat(tk.repeat);
    setTaskNotify(tk.notify);
  };

  // ---------------- CALENDAR STATE ----------------
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedCalDate, setSelectedCalDate] = useState(todayISO);
  const [remTitle, setRemTitle] = useState("");
  const [remTime, setRemTime] = useState("09:00");
  const [remKind, setRemKind] = useState<CalendarReminder["kind"]>("personal");
  const [remNote, setRemNote] = useState("");

  const calendarDays = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { iso: string; day: number }[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push({ iso: "", day: 0 });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ iso, day: d });
    }
    return cells;
  }, [calMonth]);

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim()) return;
    const item: CalendarReminder = {
      id: `rem-${Date.now()}`,
      title: remTitle.trim(),
      date: selectedCalDate,
      time: remTime,
      kind: remKind,
      note: remNote.trim(),
      notify: true,
    };
    saveReminders([item, ...reminders]);
    setRemTitle("");
    setRemNote("");
  };

  // ---------------- SCHOOL & EXAM STATE ----------------
  const [schoolSection, setSchoolSection] = useState<"timetable" | "study" | "exams" | "scholarship">("timetable");
  const [ttCategory, setTtCategory] = useState<TimetableCategory>("school");
  const [selectedDay, setSelectedDay] = useState<"All" | DayOfWeek>("All");
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [ttFormDay, setTtFormDay] = useState<DayOfWeek>("Mon");
  const [ttSubject, setTtSubject] = useState("");
  const [ttTeacher, setTtTeacher] = useState("");
  const [ttRoom, setTtRoom] = useState("");
  const [ttPeriod, setTtPeriod] = useState(1);
  const [ttStart, setTtStart] = useState("08:10");
  const [ttEnd, setTtEnd] = useState("08:55");

  const [newSubjectName, setNewSubjectName] = useState("");
  const [chapterInputs, setChapterInputs] = useState<Record<string, string>>({});

  const [exTitle, setExTitle] = useState("");
  const [exSubject, setExSubject] = useState("Mathematics");
  const [exDate, setExDate] = useState(todayISO);
  const [exTarget, setExTarget] = useState(45);
  const [exTotal, setExTotal] = useState(50);
  const [exObtained, setExObtained] = useState("");
  const [exRevision, setExRevision] = useState("");
  const [iqInputs, setIqInputs] = useState<Record<string, { q: string; a: string }>>({});

  const [schTopicInputs, setSchTopicInputs] = useState<Record<string, string>>({});
  const [schMockInputs, setSchMockInputs] = useState<Record<string, { score: string; outOf: string }>>({});

  const activeCategoryMeta =
    TIMETABLE_CATEGORIES.find((c) => c.id === ttCategory) ?? TIMETABLE_CATEGORIES[0];

  const handleSaveTimetableSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ttSubject.trim()) return;
    if (editingSlotId) {
      saveTimetable(
        timetable.map((s) =>
          s.id === editingSlotId
            ? {
                ...s,
                category: ttCategory,
                day: ttFormDay,
                periodNumber: ttPeriod,
                subject: ttSubject.trim(),
                teacher: ttTeacher.trim() || (ttCategory === "school" ? "Faculty" : "Self"),
                classroom: ttRoom.trim() || "Home",
                startTime: ttStart,
                endTime: ttEnd,
              }
            : s
        )
      );
      setEditingSlotId(null);
    } else {
      const slot: TimetableSlot = {
        id: `tt-${Date.now()}`,
        category: ttCategory,
        day: ttFormDay,
        periodNumber: ttPeriod,
        subject: ttSubject.trim(),
        teacher: ttTeacher.trim() || (ttCategory === "school" ? "Faculty" : "Self"),
        classroom: ttRoom.trim() || "Home",
        startTime: ttStart,
        endTime: ttEnd,
        notifyBefore: true,
      };
      saveTimetable([...timetable, slot]);
      setTtPeriod((p) => p + 1);
    }
    setTtSubject("");
    setTtTeacher("");
    setTtRoom("");
  };

  const startEditSlot = (slot: TimetableSlot) => {
    setEditingSlotId(slot.id);
    setTtCategory(slot.category ?? "school");
    setTtFormDay(slot.day);
    setTtPeriod(slot.periodNumber);
    setTtSubject(slot.subject);
    setTtTeacher(slot.teacher);
    setTtRoom(slot.classroom);
    setTtStart(slot.startTime);
    setTtEnd(slot.endTime);
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    saveSubjects([
      ...subjects,
      {
        id: `sub-${Date.now()}`,
        name: newSubjectName.trim(),
        targetHoursPerWeek: 4,
        loggedMinutes: 0,
        weakSubject: false,
        chapters: [],
        notes: "",
      },
    ]);
    setNewSubjectName("");
  };

  const handleAddExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exTitle.trim()) return;
    const rec: ExamRecord = {
      id: `ex-${Date.now()}`,
      title: exTitle.trim(),
      subject: exSubject,
      date: exDate,
      targetMarks: Number(exTarget) || 40,
      totalMarks: Number(exTotal) || 50,
      obtainedMarks: exObtained ? Number(exObtained) : undefined,
      revisionSchedule: exRevision.trim() || "Daily 30 min revision",
      importantQuestions: [],
    };
    saveExams([rec, ...exams]);
    setExTitle("");
    setExObtained("");
    setExRevision("");
  };

  // ---------------- HABITS STATE ----------------
  const [newHabitTitle, setNewHabitTitle] = useState("");
  const [newHabitCat, setNewHabitCat] = useState("Study");
  const last7Days = useMemo(() => {
    const arr: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      arr.push(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
      );
    }
    return arr;
  }, []);

  const calcHabitStreak = (dates: string[]) => {
    let streak = 0;
    const set = new Set(dates);
    for (let i = 0; i < 60; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      if (set.has(iso)) streak++;
      else if (i > 0) break;
    }
    return streak;
  };

  // ---------------- POMODORO HELPERS ----------------
  const pomoMM = String(Math.floor(pomoSecondsLeft / 60)).padStart(2, "0");
  const pomoSS = String(pomoSecondsLeft % 60).padStart(2, "0");
  const todayFocusList = focusSessions.filter((s) => s.mode === "focus" && s.completedAt.startsWith(todayISO));
  const todayFocusMinutes = todayFocusList.reduce((sum, s) => sum + s.durationMinutes, 0);

  return (
    <div className="space-y-5">
      {/* Sub-navigation tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl overflow-x-auto">
        {(
          [
            { id: "tasks", label: "Daily Tasks" },
            { id: "calendar", label: "Calendar & Reminders" },
            { id: "school", label: "School & Exams" },
            { id: "habits", label: "Habits" },
            { id: "pomodoro", label: "Focus Timer" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setPlannerSubTab(tab.id)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              plannerSubTab === tab.id
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. DAILY TASKS */}
      {plannerSubTab === "tasks" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleSaveTask}
            className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 h-fit"
          >
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {editingTaskId ? "Edit Task" : t.addTask}
            </h2>
            {taskError && <p className="text-xs text-rose-600 dark:text-rose-400">{taskError}</p>}
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Task title (e.g. Solve 10 Algebra equations)"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-900 dark:text-slate-100"
            />
            <textarea
              rows={2}
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              placeholder="Description or chapters..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-900 dark:text-slate-100"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Date</label>
                <input
                  type="date"
                  value={taskDate}
                  onChange={(e) => setTaskDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Time</label>
                <input
                  type="time"
                  value={taskTime}
                  onChange={(e) => setTaskTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Priority</label>
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Category</label>
                <select
                  value={taskCat}
                  onChange={(e) => setTaskCat(e.target.value as TaskCategory)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-900 dark:text-slate-100"
                >
                  {TASK_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Repeat</label>
                <select
                  value={taskRepeat}
                  onChange={(e) => setTaskRepeat(e.target.value as TaskRepeat)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="none">Once</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 pt-1">
              <input
                type="checkbox"
                checked={taskNotify}
                onChange={(e) => setTaskNotify(e.target.checked)}
                className="accent-indigo-600"
              />
              Enable reminder notification
            </label>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className="min-h-[42px] flex-1 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors"
              >
                {editingTaskId ? "Update Task" : t.addTask}
              </button>
              {editingTaskId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingTaskId(null);
                    setTaskTitle("");
                    setTaskDesc("");
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-300"
                >
                  {t.cancel}
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-1">
                {(["all", "today", "week", "month", "overdue", "completed"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setTaskFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize whitespace-nowrap ${
                      taskFilter === f
                        ? "bg-slate-900 dark:bg-indigo-600 text-white"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {filteredTasks.length} shown
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-1">
              {filteredTasks.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  No tasks match this filter. Add a task using the form.
                </p>
              ) : (
                filteredTasks.map((tk) => {
                  const isOver = !tk.completed && tk.date < todayISO;
                  return (
                    <div key={tk.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          onClick={() => toggleTaskComplete(tk.id)}
                          className="mt-0.5 min-w-[28px] min-h-[28px] flex items-center justify-center text-slate-400 hover:text-indigo-600"
                        >
                          {tk.completed ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium ${
                              tk.completed
                                ? "line-through text-slate-400"
                                : "text-slate-900 dark:text-slate-100"
                            }`}
                          >
                            {tk.title}
                          </p>
                          {tk.description && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{tk.description}</p>
                          )}
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            {tk.category} · {formatDisplayDate(tk.date)} {tk.time} · {tk.priority} priority
                            {tk.repeat !== "none" ? ` · repeats ${tk.repeat}` : ""}
                            {isOver ? (
                              <span className="text-rose-600 dark:text-rose-400 font-medium"> · Overdue</span>
                            ) : null}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => startEditTask(tk)}
                          aria-label="Edit task"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => saveTasks(tasks.filter((x) => x.id !== tk.id))}
                          aria-label="Delete task"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. CALENDAR & REMINDERS */}
      {plannerSubTab === "calendar" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {calMonth.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
              </h2>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-500 dark:text-slate-400 mb-2">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} className="py-1 font-medium">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((cell, idx) => {
                if (!cell.iso) return <div key={`empty-${idx}`} className="h-12" />;
                const hasItems =
                  tasks.some((tk) => tk.date === cell.iso) ||
                  reminders.some((r) => r.date === cell.iso) ||
                  exams.some((ex) => ex.date === cell.iso);
                const selected = selectedCalDate === cell.iso;
                const isToday = cell.iso === todayISO;
                return (
                  <button
                    key={cell.iso}
                    onClick={() => setSelectedCalDate(cell.iso)}
                    className={`h-12 rounded-xl flex flex-col items-center justify-center text-xs tabular-nums transition-colors ${
                      selected
                        ? "bg-indigo-600 text-white font-semibold"
                        : isToday
                          ? "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-semibold"
                          : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <span>{cell.day}</span>
                    {hasItems && (
                      <span
                        className={`text-[9px] leading-none mt-0.5 ${
                          selected ? "text-indigo-100" : "text-indigo-600 dark:text-indigo-400"
                        }`}
                      >
                        •
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Schedule for {formatDisplayDate(selectedCalDate)}
                </h3>
                <button
                  onClick={() => void triggerLocalNotification("LIFEOS Reminder Check", `You have ${reminders.filter((r) => r.date === selectedCalDate).length} reminders on ${formatDisplayDate(selectedCalDate)}.`)}
                  className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                >
                  <Bell className="w-3.5 h-3.5" /> Test Alert
                </button>
              </div>
              <div className="space-y-2 text-xs">
                {reminders
                  .filter((r) => r.date === selectedCalDate)
                  .map((r) => (
                    <div
                      key={r.id}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">{r.title}</p>
                        <p className="text-slate-500 dark:text-slate-400">
                          {r.kind.replace("_", " ")} · {r.time} {r.note ? `· ${r.note}` : ""}
                        </p>
                      </div>
                      <button
                        onClick={() => saveReminders(reminders.filter((x) => x.id !== r.id))}
                        className="text-slate-400 hover:text-rose-600 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                {exams
                  .filter((ex) => ex.date === selectedCalDate)
                  .map((ex) => (
                    <div key={ex.id} className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30">
                      <p className="font-medium text-amber-900 dark:text-amber-200">Exam: {ex.title}</p>
                      <p className="text-amber-700 dark:text-amber-300">{ex.subject} · Target {ex.targetMarks}/{ex.totalMarks}</p>
                    </div>
                  ))}
                {tasks
                  .filter((tk) => tk.date === selectedCalDate)
                  .map((tk) => (
                    <div key={tk.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                      <p className="font-medium text-slate-900 dark:text-slate-100">Task: {tk.title}</p>
                      <p className="text-slate-500 dark:text-slate-400">{tk.time} · {tk.category}</p>
                    </div>
                  ))}
                {reminders.filter((r) => r.date === selectedCalDate).length === 0 &&
                  exams.filter((ex) => ex.date === selectedCalDate).length === 0 &&
                  tasks.filter((tk) => tk.date === selectedCalDate).length === 0 && (
                    <p className="text-slate-500 dark:text-slate-400 py-2">Nothing scheduled on this day yet.</p>
                  )}
              </div>
            </div>

            <form
              onSubmit={handleAddReminder}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3"
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Add Reminder ({formatDisplayDate(selectedCalDate)})
              </h3>
              <input
                type="text"
                value={remTitle}
                onChange={(e) => setRemTitle(e.target.value)}
                placeholder="Reminder title (Birthday, Fee, Assignment...)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={remKind}
                  onChange={(e) => setRemKind(e.target.value as CalendarReminder["kind"])}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                >
                  <option value="personal">Personal</option>
                  <option value="birthday">Birthday</option>
                  <option value="school_event">School Event</option>
                  <option value="exam">Exam Date</option>
                  <option value="assignment">Assignment Deadline</option>
                  <option value="goal">Goal Deadline</option>
                </select>
                <input
                  type="time"
                  value={remTime}
                  onChange={(e) => setRemTime(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                />
              </div>
              <input
                type="text"
                value={remNote}
                onChange={(e) => setRemNote(e.target.value)}
                placeholder="Short note..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
              />
              <button
                type="submit"
                className="w-full min-h-[40px] rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
              >
                Save Reminder
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 3. SCHOOL & EXAMS */}
      {plannerSubTab === "school" && (
        <div className="space-y-5">
          {/* School Info Bar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 flex-1">
              <input
                type="text"
                value={settings.schoolName}
                onChange={(e) => updateSettings({ schoolName: e.target.value })}
                aria-label="School name"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm font-medium"
              />
              <input
                type="text"
                value={settings.schoolStart}
                onChange={(e) => updateSettings({ schoolStart: e.target.value })}
                aria-label="School start time"
                placeholder="Start (08:00)"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
              />
              <input
                type="text"
                value={settings.schoolEnd}
                onChange={(e) => updateSettings({ schoolEnd: e.target.value })}
                aria-label="School end time"
                placeholder="End (14:15)"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
              />
              <input
                type="text"
                value={settings.breakTime}
                onChange={(e) => updateSettings({ breakTime: e.target.value })}
                aria-label="Break time"
                placeholder="Break (11:10-11:35)"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
              />
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto shrink-0">
              {(
                [
                  { id: "timetable", label: "Timetable" },
                  { id: "study", label: "Subjects" },
                  { id: "exams", label: "Exams" },
                  { id: "scholarship", label: "Scholarships" },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSchoolSection(s.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                    schoolSection === s.id
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {schoolSection === "timetable" && (
            <div className="space-y-4">
              {/* 4 Separate Categorized Timetable Tabs */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                {TIMETABLE_CATEGORIES.map((cat) => {
                  const count = timetable.filter((s) => (s.category ?? "school") === cat.id).length;
                  const active = ttCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => {
                        setTtCategory(cat.id);
                        setEditingSlotId(null);
                        setTtFormDay(cat.id === "school" ? "Mon" : "Daily");
                      }}
                      className={`p-3.5 rounded-2xl border text-left transition-all ${
                        active
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                          : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700"
                      }`}
                    >
                      <p className={`text-xs font-semibold ${active ? "text-white" : "text-slate-900 dark:text-slate-100"}`}>
                        {cat.label}
                      </p>
                      <p className={`text-[11px] mt-0.5 tabular-nums ${active ? "text-indigo-100" : "text-slate-500 dark:text-slate-400"}`}>
                        {count} {count === 1 ? "entry" : "entries"}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-md text-xs font-medium ${activeCategoryMeta.badgeClass}`}>
                        {activeCategoryMeta.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 overflow-x-auto">
                      {(["All", ...DAYS] as const).map((d) => (
                        <button
                          key={d}
                          onClick={() => setSelectedDay(d)}
                          className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
                            selectedDay === d
                              ? "bg-slate-900 dark:bg-indigo-600 text-white"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {timetable
                      .filter(
                        (slot) =>
                          (slot.category ?? "school") === ttCategory &&
                          (selectedDay === "All" || slot.day === selectedDay)
                      )
                      .sort((a, b) => a.startTime.localeCompare(b.startTime) || a.periodNumber - b.periodNumber)
                      .map((slot) => (
                        <div key={slot.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300 shrink-0">
                                {slot.day}
                              </span>
                              <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                                {ttCategory === "school" ? `P${slot.periodNumber} · ` : ""}
                                {slot.subject}
                              </p>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                              {slot.teacher} · {slot.classroom} ·{" "}
                              <span className="font-mono tabular-nums">
                                {slot.startTime} – {slot.endTime}
                              </span>
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => startEditSlot(slot)}
                              aria-label={`Edit ${slot.subject}`}
                              className="p-2 text-slate-400 hover:text-indigo-600"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => saveTimetable(timetable.filter((x) => x.id !== slot.id))}
                              aria-label={`Delete ${slot.subject}`}
                              className="p-2 text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    {timetable.filter(
                      (slot) =>
                        (slot.category ?? "school") === ttCategory &&
                        (selectedDay === "All" || slot.day === selectedDay)
                    ).length === 0 && (
                      <p className="py-8 text-sm text-slate-500 dark:text-slate-400 text-center">
                        No {activeCategoryMeta.label.toLowerCase()} entries for {selectedDay}. Add one using the form.
                      </p>
                    )}
                  </div>
                </div>

                <form
                  onSubmit={handleSaveTimetableSlot}
                  className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 h-fit"
                >
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {editingSlotId ? `Edit ${activeCategoryMeta.label} Item` : `Add to ${activeCategoryMeta.label}`}
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] text-slate-500 block mb-1">Day</label>
                      <select
                        value={ttFormDay}
                        onChange={(e) => setTtFormDay(e.target.value as DayOfWeek)}
                        className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                      >
                        {DAYS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-500 block mb-1">
                        {ttCategory === "school" ? "Period #" : "Order #"}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={ttPeriod}
                        onChange={(e) => setTtPeriod(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm tabular-nums"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] text-slate-500 block mb-1">Start Time</label>
                      <input
                        type="time"
                        value={ttStart}
                        onChange={(e) => setTtStart(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-500 block mb-1">End Time</label>
                      <input
                        type="time"
                        value={ttEnd}
                        onChange={(e) => setTtEnd(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    value={ttSubject}
                    onChange={(e) => setTtSubject(e.target.value)}
                    placeholder={activeCategoryMeta.subjectLabel}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={ttTeacher}
                      onChange={(e) => setTtTeacher(e.target.value)}
                      placeholder={activeCategoryMeta.teacherLabel}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                    />
                    <input
                      type="text"
                      value={ttRoom}
                      onChange={(e) => setTtRoom(e.target.value)}
                      placeholder={activeCategoryMeta.roomLabel}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 min-h-[40px] rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
                    >
                      {editingSlotId ? "Update Item" : "Add Item"}
                    </button>
                    {editingSlotId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSlotId(null);
                          setTtSubject("");
                          setTtTeacher("");
                          setTtRoom("");
                        }}
                        className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>
          )}

          {schoolSection === "study" && (
            <div className="space-y-4">
              <form
                onSubmit={handleAddSubject}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  placeholder="Add custom subject (e.g. Computer Science, History, Economics)"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                />
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium whitespace-nowrap"
                >
                  Add Subject
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {subjects.map((sub) => {
                  const doneChapters = sub.chapters.filter((c) => c.completed).length;
                  const pct = sub.chapters.length ? Math.round((doneChapters / sub.chapters.length) * 100) : 0;
                  return (
                    <div
                      key={sub.id}
                      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                            {sub.name}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {(sub.loggedMinutes / 60).toFixed(1)}h studied · {doneChapters}/{sub.chapters.length} chapters ({pct}%)
                            {sub.weakSubject ? " · Focus Priority" : ""}
                          </p>
                        </div>
                        <button
                          onClick={() =>
                            saveSubjects(
                              subjects.map((s) =>
                                s.id === sub.id ? { ...s, weakSubject: !s.weakSubject } : s
                              )
                            )
                          }
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                            sub.weakSubject
                              ? "bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                          }`}
                        >
                          {sub.weakSubject ? "Weak Subject" : "Mark Weak"}
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        {sub.chapters.map((ch) => (
                          <button
                            key={ch.id}
                            onClick={() =>
                              saveSubjects(
                                subjects.map((s) =>
                                  s.id === sub.id
                                    ? {
                                        ...s,
                                        chapters: s.chapters.map((c) =>
                                          c.id === ch.id ? { ...c, completed: !c.completed } : c
                                        ),
                                      }
                                    : s
                                )
                              )
                            }
                            className="w-full text-left flex items-center gap-2 py-1 text-xs text-slate-700 dark:text-slate-300"
                          >
                            {ch.completed ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <span className={ch.completed ? "line-through text-slate-400" : ""}>
                              {ch.title}
                            </span>
                          </button>
                        ))}
                      </div>

                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={chapterInputs[sub.id] ?? ""}
                          onChange={(e) => setChapterInputs({ ...chapterInputs, [sub.id]: e.target.value })}
                          placeholder="Add chapter..."
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                        />
                        <button
                          onClick={() => {
                            const val = (chapterInputs[sub.id] ?? "").trim();
                            if (!val) return;
                            saveSubjects(
                              subjects.map((s) =>
                                s.id === sub.id
                                  ? {
                                      ...s,
                                      chapters: [...s.chapters, { id: `ch-${Date.now()}`, title: val, completed: false }],
                                    }
                                  : s
                              )
                            );
                            setChapterInputs({ ...chapterInputs, [sub.id]: "" });
                          }}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-xs font-medium"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {schoolSection === "exams" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
                    Subject-Wise Exam Performance (%)
                  </h3>
                  <SimpleBarChart
                    data={exams.map((ex) => ({
                      label: ex.subject.slice(0, 8),
                      value: ex.obtainedMarks !== undefined ? Math.round((ex.obtainedMarks / ex.totalMarks) * 100) : 0,
                      secondaryValue: Math.round((ex.targetMarks / ex.totalMarks) * 100),
                    }))}
                    primaryLabel="Obtained %"
                    secondaryLabel="Target %"
                    formatValue={(v) => `${v}%`}
                    height={150}
                  />
                </div>

                {exams.map((ex) => {
                  const daysLeft = Math.ceil(
                    (new Date(ex.date).getTime() - new Date(todayISO).getTime()) / (1000 * 60 * 60 * 24)
                  );
                  return (
                    <div
                      key={ex.id}
                      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                            {ex.title}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {ex.subject} · {formatDisplayDate(ex.date)} ·{" "}
                            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                              {daysLeft >= 0 ? `${daysLeft} days left` : "Completed"}
                            </span>
                          </p>
                        </div>
                        <button
                          onClick={() => saveExams(exams.filter((x) => x.id !== ex.id))}
                          className="p-1.5 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap gap-4 tabular-nums">
                        <span>Target: {ex.targetMarks}/{ex.totalMarks}</span>
                        <span>
                          Latest Score:{" "}
                          {ex.obtainedMarks !== undefined ? `${ex.obtainedMarks}/${ex.totalMarks}` : "Not recorded"}
                        </span>
                        <span>Revision: {ex.revisionSchedule}</span>
                      </div>

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          Important Questions ({ex.importantQuestions.length})
                        </p>
                        {ex.importantQuestions.map((iq) => (
                          <div key={iq.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs">
                            <p className="font-medium text-slate-900 dark:text-slate-100">Q: {iq.question}</p>
                            <p className="text-slate-600 dark:text-slate-300 mt-0.5">A: {iq.answer}</p>
                          </div>
                        ))}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            placeholder="Important question..."
                            value={iqInputs[ex.id]?.q ?? ""}
                            onChange={(e) =>
                              setIqInputs({
                                ...iqInputs,
                                [ex.id]: { q: e.target.value, a: iqInputs[ex.id]?.a ?? "" },
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                          />
                          <input
                            type="text"
                            placeholder="Key answer / formula..."
                            value={iqInputs[ex.id]?.a ?? ""}
                            onChange={(e) =>
                              setIqInputs({
                                ...iqInputs,
                                [ex.id]: { q: iqInputs[ex.id]?.q ?? "", a: e.target.value },
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                          />
                          <button
                            onClick={() => {
                              const q = (iqInputs[ex.id]?.q ?? "").trim();
                              const a = (iqInputs[ex.id]?.a ?? "").trim();
                              if (!q) return;
                              saveExams(
                                exams.map((x) =>
                                  x.id === ex.id
                                    ? {
                                        ...x,
                                        importantQuestions: [
                                          ...x.importantQuestions,
                                          { id: `iq-${Date.now()}`, question: q, answer: a || "Review textbook" },
                                        ],
                                      }
                                    : x
                                )
                              );
                              setIqInputs({ ...iqInputs, [ex.id]: { q: "", a: "" } });
                            }}
                            className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-xs font-medium"
                          >
                            Save Q&A
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleAddExam}
                className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 h-fit"
              >
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Add Exam Schedule & Marks
                </h3>
                <input
                  type="text"
                  value={exTitle}
                  onChange={(e) => setExTitle(e.target.value)}
                  placeholder="Exam title (e.g. Pre-Board Maths)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={exSubject}
                    onChange={(e) => setExSubject(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={exDate}
                    onChange={(e) => setExDate(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-500">Target</label>
                    <input
                      type="number"
                      value={exTarget}
                      onChange={(e) => setExTarget(Number(e.target.value))}
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500">Total</label>
                    <input
                      type="number"
                      value={exTotal}
                      onChange={(e) => setExTotal(Number(e.target.value))}
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500">Obtained</label>
                    <input
                      type="number"
                      value={exObtained}
                      onChange={(e) => setExObtained(e.target.value)}
                      placeholder="Optional"
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                    />
                  </div>
                </div>
                <input
                  type="text"
                  value={exRevision}
                  onChange={(e) => setExRevision(e.target.value)}
                  placeholder="Revision schedule..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                />
                <button
                  type="submit"
                  className="w-full min-h-[40px] rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
                >
                  Save Exam
                </button>
              </form>
            </div>
          )}

          {schoolSection === "scholarship" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {scholarships.map((sch) => {
                const done = sch.syllabus.filter((t) => t.done).length;
                return (
                  <div
                    key={sch.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                          {sch.category} · Target: {sch.targetScore}
                        </p>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                          {sch.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Exam Date: {formatDisplayDate(sch.examDate)} · {done}/{sch.syllabus.length} topics covered
                        </p>
                      </div>
                      <Award className="w-5 h-5 text-amber-500 shrink-0" />
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{sch.notes}</p>
                    <div className="space-y-1.5">
                      {sch.syllabus.map((topic) => (
                        <button
                          key={topic.id}
                          onClick={() =>
                            saveScholarships(
                              scholarships.map((s) =>
                                s.id === sch.id
                                  ? {
                                      ...s,
                                      syllabus: s.syllabus.map((tp) =>
                                        tp.id === topic.id ? { ...tp, done: !tp.done } : tp
                                      ),
                                    }
                                  : s
                              )
                            )
                          }
                          className="w-full text-left flex items-center gap-2 text-xs py-1"
                        >
                          {topic.done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className={topic.done ? "line-through text-slate-400" : "text-slate-700 dark:text-slate-200"}>
                            {topic.topic}
                          </span>
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Add syllabus topic..."
                        value={schTopicInputs[sch.id] ?? ""}
                        onChange={(e) => setSchTopicInputs({ ...schTopicInputs, [sch.id]: e.target.value })}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                      />
                      <button
                        onClick={() => {
                          const val = (schTopicInputs[sch.id] ?? "").trim();
                          if (!val) return;
                          saveScholarships(
                            scholarships.map((s) =>
                              s.id === sch.id
                                ? { ...s, syllabus: [...s.syllabus, { id: `st-${Date.now()}`, topic: val, done: false }] }
                                : s
                            )
                          );
                          setSchTopicInputs({ ...schTopicInputs, [sch.id]: "" });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-xs font-medium"
                      >
                        Add
                      </button>
                    </div>
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                      <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Mock Test Scores
                      </p>
                      <div className="space-y-1 text-xs tabular-nums mb-2">
                        {sch.mockScores.map((m) => (
                          <div key={m.id} className="flex justify-between text-slate-600 dark:text-slate-300">
                            <span>{formatDisplayDate(m.date)}</span>
                            <span className="font-semibold">
                              {m.score} / {m.outOf} ({Math.round((m.score / m.outOf) * 100)}%)
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="Score"
                          value={schMockInputs[sch.id]?.score ?? ""}
                          onChange={(e) =>
                            setSchMockInputs({
                              ...schMockInputs,
                              [sch.id]: { score: e.target.value, outOf: schMockInputs[sch.id]?.outOf ?? "100" },
                            })
                          }
                          className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                        />
                        <input
                          type="number"
                          placeholder="Out of"
                          value={schMockInputs[sch.id]?.outOf ?? "100"}
                          onChange={(e) =>
                            setSchMockInputs({
                              ...schMockInputs,
                              [sch.id]: { score: schMockInputs[sch.id]?.score ?? "", outOf: e.target.value },
                            })
                          }
                          className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                        />
                        <button
                          onClick={() => {
                            const score = Number(schMockInputs[sch.id]?.score);
                            const outOf = Number(schMockInputs[sch.id]?.outOf || 100);
                            if (!score && score !== 0) return;
                            saveScholarships(
                              scholarships.map((s) =>
                                s.id === sch.id
                                  ? {
                                      ...s,
                                      mockScores: [...s.mockScores, { id: `ms-${Date.now()}`, date: todayISO, score, outOf }],
                                    }
                                  : s
                              )
                            );
                            setSchMockInputs({ ...schMockInputs, [sch.id]: { score: "", outOf: String(outOf) } });
                          }}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium"
                        >
                          Log Mock
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 4. HABIT TRACKER */}
      {plannerSubTab === "habits" && (
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newHabitTitle.trim()) return;
              saveHabits([
                ...habits,
                {
                  id: `hab-${Date.now()}`,
                  title: newHabitTitle.trim(),
                  category: newHabitCat,
                  completedDates: [],
                  createdAt: todayISO,
                },
              ]);
              setNewHabitTitle("");
            }}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={newHabitTitle}
              onChange={(e) => setNewHabitTitle(e.target.value)}
              placeholder="New daily habit (e.g. Revise Science formulas for 20 mins)"
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
            />
            <select
              value={newHabitCat}
              onChange={(e) => setNewHabitCat(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
            >
              <option value="Discipline">Discipline</option>
              <option value="Study">Study</option>
              <option value="School">School</option>
              <option value="Skill">Skill</option>
              <option value="Health">Health</option>
            </select>
            <button
              type="submit"
              className="min-h-[40px] px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium whitespace-nowrap"
            >
              Add Habit
            </button>
          </form>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-medium">Habit</th>
                  {last7Days.map((d) => (
                    <th key={d} className="py-3 px-2 text-center font-medium tabular-nums">
                      {d.slice(5)}
                    </th>
                  ))}
                  <th className="py-3 px-3 text-right font-medium">Streak</th>
                  <th className="py-3 px-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {habits.map((h) => {
                  const streak = calcHabitStreak(h.completedDates);
                  const missedToday = !h.completedDates.includes(todayISO);
                  return (
                    <tr key={h.id}>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900 dark:text-slate-100">{h.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {h.category} · {missedToday ? "Pending today" : "Done today"}
                        </p>
                      </td>
                      {last7Days.map((d) => {
                        const checked = h.completedDates.includes(d);
                        return (
                          <td key={d} className="py-3 px-2 text-center">
                            <button
                              onClick={() => toggleHabitToday(h.id, d)}
                              className="w-8 h-8 rounded-lg inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              {checked ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Circle className="w-5 h-5 text-slate-300 dark:text-slate-700" />
                              )}
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        {streak}d
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => saveHabits(habits.filter((x) => x.id !== h.id))}
                          className="p-1.5 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. POMODORO FOCUS TIMER */}
      {plannerSubTab === "pomodoro" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col items-center text-center">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl mb-6">
              {(
                [
                  { id: "focus", label: `Focus (${settings.pomodoroFocusMin}m)` },
                  { id: "short_break", label: `Short Break (${settings.pomodoroShortBreakMin}m)` },
                  { id: "long_break", label: `Long Break (${settings.pomodoroLongBreakMin}m)` },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => switchPomodoroMode(m.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                    pomoMode === m.id
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="text-6xl sm:text-7xl font-mono font-bold tabular-nums tracking-tight text-slate-900 dark:text-slate-100 my-4">
              {pomoMM}:{pomoSS}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
              Completed cycles: {pomoCycleCount} · Long break every 4 focus sessions
            </p>

            <div className="w-full max-w-xs mb-6">
              <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">
                Studying Subject
              </label>
              <select
                value={pomoSubject}
                onChange={(e) => setPomoSubject(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
                <option value="Python & Coding">Python & Coding</option>
                <option value="Scholarship Mock Prep">Scholarship Mock Prep</option>
              </select>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={startPausePomodoro}
                className="min-h-[46px] px-7 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium flex items-center gap-2 transition-colors"
              >
                {pomoRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{pomoRunning ? "Pause" : "Start Focus"}</span>
              </button>
              <button
                onClick={() => resetPomodoro()}
                className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium flex items-center gap-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Custom Timer Settings (Minutes)
              </h3>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] text-slate-500">Focus</label>
                  <input
                    type="number"
                    min={5}
                    max={90}
                    value={settings.pomodoroFocusMin}
                    onChange={(e) => updateSettings({ pomodoroFocusMin: Math.max(1, Number(e.target.value)) })}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">Short Break</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={settings.pomodoroShortBreakMin}
                    onChange={(e) => updateSettings({ pomodoroShortBreakMin: Math.max(1, Number(e.target.value)) })}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">Long Break</label>
                  <input
                    type="number"
                    min={5}
                    max={45}
                    value={settings.pomodoroLongBreakMin}
                    onChange={(e) => updateSettings({ pomodoroLongBreakMin: Math.max(1, Number(e.target.value)) })}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm tabular-nums"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
                  className="accent-indigo-600"
                />
                Play completion chime sound
              </label>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Today's Focus Sessions
                </h3>
                <span className="text-xs font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                  {todayFocusMinutes} mins total
                </span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {todayFocusList.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                    Complete a focus session to log study time automatically.
                  </p>
                ) : (
                  todayFocusList.map((s) => (
                    <div key={s.id} className="py-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800 dark:text-slate-200">{s.subject}</span>
                      <span className="tabular-nums text-slate-500 dark:text-slate-400">
                        {s.durationMinutes} mins
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
