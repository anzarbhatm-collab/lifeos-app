import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Bot,
  CheckCircle2,
  Circle,
  Code2,
  Compass,
  Flame,
  FolderGit2,
  Send,
  Trash2,
  WifiOff,
} from "lucide-react";
import { CODING_CURRICULUM } from "../data/seedData";
import { useLifeOS } from "../context/LifeOSContext";
import { formatCurrency, formatDisplayDate, getTodayISO } from "../i18n/translations";
import { CodingProject, GoalItem } from "../types/lifeos";

const GOAL_TEMPLATES = [
  "Become a software developer",
  "Learn app development",
  "Learn web development",
  "Master computer skills",
  "Improve English",
  "Prepare for school examinations",
  "Improve general knowledge",
  "Learn video editing",
  "Build a successful career",
];

const ASSISTANT_PROMPTS = [
  { id: "explain", label: "Explain Study Topic", text: "Explain Trigonometric Identities (sin²θ + cos²θ = 1) in simple steps with 2 solved examples." },
  { id: "organize", label: "Organize Tasks", text: "Help me organize my remaining tasks for today in priority order." },
  { id: "revision", label: "Revision Schedule", text: "Create a 7-day evening revision schedule for Mathematics, Science, and Coding." },
  { id: "summarize", label: "Summarize Daily Activity", text: "Summarize my study, tasks, and habits today and tell me what to improve tomorrow." },
  { id: "spending", label: "Analyze Spending", text: "Analyze my current ₹ spending pattern and suggest 3 practical student savings tips." },
  { id: "habits", label: "Suggest Habits", text: "Suggest 3 realistic daily discipline habits for an Indian school student learning coding." },
  { id: "milestones", label: "Learning Milestones", text: "Recommend next beginner-to-intermediate coding milestones after HTML & Python basics." },
  { id: "career", label: "Career Planning", text: "Create a realistic 1-year career roadmap toward becoming a junior software developer." },
  { id: "motivate", label: "Motivational Note", text: "Give me a grounded, practical motivational message for staying consistent with school and coding." },
];

export const GrowthView: React.FC = () => {
  const {
    growthSubTab,
    setGrowthSubTab,
    isOnline,
    settings,
    goals,
    saveGoals,
    codingProgress,
    saveCodingProgress,
    codingProjects,
    saveCodingProjects,
    tasks,
    habits,
    transactions,
    focusSessions,
    subjects,
  } = useLifeOS();

  const todayISO = getTodayISO();

  // ---------------- GOALS STATE ----------------
  const [gTitle, setGTitle] = useState("");
  const [gDesc, setGDesc] = useState("");
  const [gCat, setGCat] = useState("Career & Coding");
  const [gTarget, setGTarget] = useState("2027-03-31");
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>({});

  // ---------------- CODING CENTER STATE ----------------
  const [selectedSkillId, setSelectedSkillId] = useState(CODING_CURRICULUM[0].id);
  const [projTitle, setProjTitle] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projStack, setProjStack] = useState("HTML, CSS, JavaScript");

  // ---------------- AI ASSISTANT STATE ----------------
  const [useOfflineHelper, setUseOfflineHelper] = useState(false);
  const [aiMode, setAiMode] = useState("general");
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiMessages, setAiMessages] = useState<
    { id: string; role: "user" | "assistant"; text: string; source: "gemini" | "offline_guide" }[]
  >([]);

  const selectedTrack = CODING_CURRICULUM.find((s) => s.id === selectedSkillId) ?? CODING_CURRICULUM[0];
  const trackProgress = codingProgress.find((p) => p.skillId === selectedTrack.id) ?? {
    skillId: selectedTrack.id,
    completedLessonIds: [],
    notes: "",
    streak: 0,
  };

  const toggleLessonDone = (skillId: string, lessonId: string) => {
    const existing = codingProgress.find((p) => p.skillId === skillId);
    if (!existing) {
      saveCodingProgress([
        ...codingProgress,
        {
          skillId,
          completedLessonIds: [lessonId],
          notes: "",
          streak: 1,
          lastPracticedDate: todayISO,
        },
      ]);
      return;
    }
    const done = existing.completedLessonIds.includes(lessonId);
    const nextIds = done
      ? existing.completedLessonIds.filter((id) => id !== lessonId)
      : [...existing.completedLessonIds, lessonId];
    const nextStreak =
      !done && existing.lastPracticedDate !== todayISO ? existing.streak + 1 : existing.streak || 1;
    saveCodingProgress(
      codingProgress.map((p) =>
        p.skillId === skillId
          ? { ...p, completedLessonIds: nextIds, streak: nextStreak, lastPracticedDate: todayISO }
          : p
      )
    );
  };

  const updateSkillNotes = (skillId: string, notes: string) => {
    const existing = codingProgress.find((p) => p.skillId === skillId);
    if (!existing) {
      saveCodingProgress([
        ...codingProgress,
        { skillId, completedLessonIds: [], notes, streak: 0 },
      ]);
      return;
    }
    saveCodingProgress(codingProgress.map((p) => (p.skillId === skillId ? { ...p, notes } : p)));
  };

  const totalLessonsCount = useMemo(
    () => CODING_CURRICULUM.reduce((sum, tr) => sum + tr.lessons.length, 0),
    []
  );
  const completedLessonsCount = useMemo(
    () => codingProgress.reduce((sum, p) => sum + p.completedLessonIds.length, 0),
    [codingProgress]
  );

  // Career Roadmap progression levels computed from actual lessons + projects
  const roadmapStages = useMemo(() => {
    const basicsIds = ["computer-basics", "windows-ops", "internet-tools", "html", "css"];
    const interIds = ["javascript", "python", "ui-ux", "web-dev"];
    const advIds = ["app-dev", "ai-fundamentals", "video-editing", "photo-editing"];

    const calcPct = (ids: string[]) => {
      const tracks = CODING_CURRICULUM.filter((c) => ids.includes(c.id));
      const total = tracks.reduce((s, tr) => s + tr.lessons.length, 0);
      const done = tracks.reduce((s, tr) => {
        const p = codingProgress.find((x) => x.skillId === tr.id);
        return s + (p?.completedLessonIds.length ?? 0);
      }, 0);
      return total ? Math.round((done / total) * 100) : 0;
    };

    return [
      { level: "Beginner Foundation", desc: "Computer basics, Windows, Internet, HTML & CSS", pct: calcPct(basicsIds) },
      { level: "Intermediate Builder", desc: "JavaScript, Python, UI/UX & Web Apps", pct: calcPct(interIds) },
      { level: "Advanced Creator", desc: "App Development, AI Engineering & Media", pct: calcPct(advIds) },
    ];
  }, [codingProgress]);

  const buildLocalContextSummary = () => {
    const pending = tasks.filter((t) => !t.completed).length;
    const overdue = tasks.filter((t) => !t.completed && t.date < todayISO).length;
    const todayMins = focusSessions
      .filter((f) => f.mode === "focus" && f.completedAt.startsWith(todayISO))
      .reduce((s, f) => s + f.durationMinutes, 0);
    const monthPrefix = todayISO.slice(0, 7);
    const monthExp = transactions
      .filter((tx) => tx.type === "expense" && tx.date.startsWith(monthPrefix))
      .reduce((s, tx) => s + tx.amount, 0);
    const habitsDone = habits.filter((h) => h.completedDates.includes(todayISO)).length;
    const weakSubs = subjects.filter((s) => s.weakSubject).map((s) => s.name).join(", ") || "None tagged";
    return [
      `Student: ${settings.userName} (${settings.studentClass})`,
      `Tasks: ${pending} pending (${overdue} overdue)`,
      `Habits today: ${habitsDone}/${habits.length}`,
      `Focus study today: ${todayMins} mins`,
      `Weak subjects: ${weakSubs}`,
      `This month spending: ${formatCurrency(monthExp, settings.currency)} / budget ${formatCurrency(settings.monthlyBudget, settings.currency)}`,
      `Coding lessons completed: ${completedLessonsCount}/${totalLessonsCount}`,
    ].join("\n");
  };

  const generateOfflineGuideResponse = (modeId: string, promptText: string): string => {
    const monthPrefix = todayISO.slice(0, 7);
    const pendingTasks = tasks.filter((t) => !t.completed);
    const overdue = pendingTasks.filter((t) => t.date < todayISO);
    const todayMins = focusSessions
      .filter((f) => f.mode === "focus" && f.completedAt.startsWith(todayISO))
      .reduce((s, f) => s + f.durationMinutes, 0);
    const monthExp = transactions
      .filter((tx) => tx.type === "expense" && tx.date.startsWith(monthPrefix))
      .reduce((s, tx) => s + tx.amount, 0);
    const habitsDone = habits.filter((h) => h.completedDates.includes(todayISO)).length;
    const weakSubs = subjects.filter((s) => s.weakSubject).map((s) => s.name);

    const header = "[Offline Local Guide — Predefined template + local data summary, NOT generated by an AI model]\n\n";

    if (modeId === "spending" || promptText.toLowerCase().includes("spend") || promptText.toLowerCase().includes("budget")) {
      const rem = settings.monthlyBudget - monthExp;
      return (
        header +
        `Monthly Spend So Far: ${formatCurrency(monthExp, settings.currency)}\n` +
        `Monthly Budget: ${formatCurrency(settings.monthlyBudget, settings.currency)} (${rem >= 0 ? `${formatCurrency(rem, settings.currency)} remaining` : `exceeded by ${formatCurrency(Math.abs(rem), settings.currency)}`})\n\n` +
        "Offline Student Savings Checklist:\n" +
        "1. Keep daily food & travel snacks under a fixed pocket allowance.\n" +
        "2. Batch stationery purchases monthly instead of impulse buying.\n" +
        "3. Move 15% of pocket money or scholarship stipends into savings on day 1."
      );
    }

    if (modeId === "organize" || modeId === "summarize") {
      return (
        header +
        `Local Summary for ${todayISO}:\n` +
        `• Pending Tasks: ${pendingTasks.length} (${overdue.length} overdue)\n` +
        `• Habits Completed Today: ${habitsDone} / ${habits.length}\n` +
        `• Focus Study Logged Today: ${todayMins} minutes\n\n` +
        "Recommended Order:\n" +
        (overdue[0] ? `1. Clear overdue task first: "${overdue[0].title}"\n` : "1. Zero overdue tasks — stay ahead!\n") +
        (pendingTasks[0] ? `2. Next high-focus task: "${pendingTasks[0].title}"\n` : "2. Review tomorrow's school timetable.\n") +
        "3. Finish with one 25-minute Pomodoro session."
      );
    }

    if (modeId === "revision" || weakSubs.length > 0 && promptText.toLowerCase().includes("revision")) {
      return (
        header +
        `Tagged Focus Subjects: ${weakSubs.length ? weakSubs.join(", ") : "Mathematics & General Science"}\n\n` +
        "7-Day Offline Revision Template:\n" +
        "• Mon / Thu (45m): Weakest subject formulas + 10 solved examples\n" +
        "• Tue / Fri (45m): Science concepts + diagrams + Reasoning drills\n" +
        "• Wed (40m): English comprehension & formal writing\n" +
        "• Sat (60m): Timed mock test + mistake review\n" +
        "• Sun (30m): Organize next week's planner & light coding practice"
      );
    }

    if (modeId === "career" || modeId === "milestones") {
      return (
        header +
        `Current Coding Progress: ${completedLessonsCount} / ${totalLessonsCount} lessons completed across ${codingProjects.length} projects.\n\n` +
        "Offline Career Roadmap (Beginner -> Job-Ready):\n" +
        "1. Foundations: Computer Basics, Typing, Windows Shortcuts, Git.\n" +
        "2. Web Core: Build 3 static pages in HTML & CSS.\n" +
        "3. Logic: Solve 30 basic problems in Python & JavaScript.\n" +
        "4. Portfolio: Ship 2 student utility apps in the Project Tracker."
      );
    }

    return (
      header +
      "Offline Study Guide:\n" +
      "• Break difficult topics into 3 parts: Definition, Core Formula/Rule, and 2 Solved Examples.\n" +
      "• Use the Pomodoro Timer (25m focus / 5m break) for uninterrupted study.\n" +
      "• Switch to Online Gemini AI mode when internet & API key are available for custom explanations."
    );
  };

  const handleSendAssistant = async (customPrompt?: string, modeOverride?: string) => {
    const promptText = (customPrompt ?? aiInput).trim();
    if (!promptText) return;
    const modeUsed = modeOverride ?? aiMode;

    setAiError("");
    setAiMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: promptText, source: "gemini" },
    ]);
    if (!customPrompt) setAiInput("");

    if (useOfflineHelper || !isOnline) {
      const reply = generateOfflineGuideResponse(modeUsed, promptText);
      setAiMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", text: reply, source: "offline_guide" },
      ]);
      return;
    }

    setAiLoading(true);
    try {
      const res = await fetch("/api/ai/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: promptText,
          mode: modeUsed,
          language: settings.language,
          contextSummary: buildLocalContextSummary(),
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !data.text) {
        setAiError(data.error || "Unable to reach Gemini AI service.");
        return;
      }
      setAiMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", text: data.text!, source: "gemini" },
      ]);
    } catch {
      setAiError("Network request failed. You can switch to Offline Local Guide above for local templates.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl w-fit overflow-x-auto">
        {(
          [
            { id: "goals", label: "Goals & Career" },
            { id: "coding", label: "Computer & Coding Lab" },
            { id: "assistant", label: "AI Study Assistant" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setGrowthSubTab(tab.id)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
              growthSubTab === tab.id
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. GOALS & VISUAL ROADMAP */}
      {growthSubTab === "goals" && (
        <div className="space-y-5">
          {/* Visual Beginner -> Advanced Career Roadmap */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Career & Skill Roadmap (Beginner to Advanced)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Automatically updates as you complete lessons in the Computer & Coding Lab.
                </p>
              </div>
              <Compass className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {roadmapStages.map((stage, idx) => (
                <div
                  key={stage.level}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40"
                >
                  <p className="text-xs font-medium text-teal-600 dark:text-teal-400">
                    Stage 0{idx + 1}
                  </p>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {stage.level}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{stage.desc}</p>
                  <div className="mt-3">
                    <div className="flex justify-between text-xs mb-1 tabular-nums">
                      <span className="text-slate-500">Completion</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{stage.pct}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div className="h-full bg-teal-600 dark:bg-teal-400" style={{ width: `${stage.pct}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!gTitle.trim()) return;
                const newGoal: GoalItem = {
                  id: `goal-${Date.now()}`,
                  title: gTitle.trim(),
                  description: gDesc.trim() || "Consistent daily progress toward this goal.",
                  category: gCat,
                  startDate: todayISO,
                  targetDate: gTarget,
                  milestones: [
                    { id: `gm-${Date.now()}-1`, title: "Complete beginner fundamentals", done: false },
                    { id: `gm-${Date.now()}-2`, title: "Build practice exercises or mock tests", done: false },
                  ],
                  streak: 0,
                  notes: "",
                };
                saveGoals([newGoal, ...goals]);
                setGTitle("");
                setGDesc("");
              }}
              className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 h-fit"
            >
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Create Future Goal</h3>
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) setGTitle(e.target.value);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
              >
                <option value="">Choose a student goal template...</option>
                {GOAL_TEMPLATES.map((tpl) => (
                  <option key={tpl} value={tpl}>
                    {tpl}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={gTitle}
                onChange={(e) => setGTitle(e.target.value)}
                placeholder="Goal title"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
              />
              <textarea
                rows={2}
                value={gDesc}
                onChange={(e) => setGDesc(e.target.value)}
                placeholder="Why this goal matters..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={gCat}
                  onChange={(e) => setGCat(e.target.value)}
                  placeholder="Category"
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                />
                <input
                  type="date"
                  value={gTarget}
                  onChange={(e) => setGTarget(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[42px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium"
              >
                Add Goal
              </button>
            </form>

            <div className="lg:col-span-8 space-y-4">
              {goals.map((g) => {
                const done = g.milestones.filter((m) => m.done).length;
                const pct = g.milestones.length ? Math.round((done / g.milestones.length) * 100) : 0;
                const loggedToday = g.lastProgressDate === todayISO;
                return (
                  <div
                    key={g.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {g.category} · {formatDisplayDate(g.startDate)} → {formatDisplayDate(g.targetDate)}
                        </p>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                          {g.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{g.description}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => {
                            if (loggedToday) return;
                            saveGoals(
                              goals.map((x) =>
                                x.id === g.id
                                  ? { ...x, streak: x.streak + 1, lastProgressDate: todayISO }
                                  : x
                              )
                            );
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 ${
                            loggedToday
                              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
                              : "bg-slate-900 dark:bg-indigo-600 text-white"
                          }`}
                        >
                          <Flame className="w-3.5 h-3.5" />
                          <span className="tabular-nums">{g.streak}d {loggedToday ? "Logged" : "Log Today"}</span>
                        </button>
                        <button
                          onClick={() => saveGoals(goals.filter((x) => x.id !== g.id))}
                          className="p-1.5 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1 tabular-nums">
                        <span className="text-slate-500">
                          {done}/{g.milestones.length} milestones
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">{pct}%</span>
                      </div>
                      <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-teal-600 dark:bg-teal-400" style={{ width: `${pct}%` }} />
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-1">
                      {g.milestones.map((m) => (
                        <button
                          key={m.id}
                          onClick={() =>
                            saveGoals(
                              goals.map((x) =>
                                x.id === g.id
                                  ? {
                                      ...x,
                                      milestones: x.milestones.map((ms) =>
                                        ms.id === m.id ? { ...ms, done: !ms.done } : ms
                                      ),
                                    }
                                  : x
                              )
                            )
                          }
                          className="w-full text-left flex items-center gap-2 text-xs py-1"
                        >
                          {m.done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className={m.done ? "line-through text-slate-400" : "text-slate-700 dark:text-slate-200"}>
                            {m.title}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Add milestone..."
                        value={milestoneInputs[g.id] ?? ""}
                        onChange={(e) => setMilestoneInputs({ ...milestoneInputs, [g.id]: e.target.value })}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                      />
                      <button
                        onClick={() => {
                          const val = (milestoneInputs[g.id] ?? "").trim();
                          if (!val) return;
                          saveGoals(
                            goals.map((x) =>
                              x.id === g.id
                                ? {
                                    ...x,
                                    milestones: [
                                      ...x.milestones,
                                      { id: `gm-${Date.now()}`, title: val, done: false },
                                    ],
                                  }
                                : x
                            )
                          );
                          setMilestoneInputs({ ...milestoneInputs, [g.id]: "" });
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
        </div>
      )}

      {/* 2. COMPUTER & CODING LEARNING CENTER */}
      {growthSubTab === "coding" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Skill Catalog */}
            <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2 h-fit">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  13 Skill Tracks
                </h2>
                <span className="text-xs font-mono tabular-nums text-teal-600 dark:text-teal-400">
                  {completedLessonsCount}/{totalLessonsCount} done
                </span>
              </div>
              <div className="space-y-1 max-h-[460px] overflow-y-auto pr-1">
                {CODING_CURRICULUM.map((tr) => {
                  const prog = codingProgress.find((p) => p.skillId === tr.id);
                  const doneCount = prog?.completedLessonIds.length ?? 0;
                  const active = tr.id === selectedTrack.id;
                  return (
                    <button
                      key={tr.id}
                      onClick={() => setSelectedSkillId(tr.id)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? "bg-indigo-600 text-white"
                          : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{tr.name}</p>
                        <p className={`text-[11px] truncate ${active ? "text-indigo-100" : "text-slate-500"}`}>
                          {tr.category}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-mono tabular-nums shrink-0 ${
                          active ? "text-white" : "text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {doneCount}/{tr.lessons.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Skill Lessons & Notes */}
            <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-xs text-teal-600 dark:text-teal-400 font-medium">
                    {selectedTrack.category} · Streak {trackProgress.streak} days
                  </p>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                    {selectedTrack.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {selectedTrack.description}
                  </p>
                </div>
                <Code2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              </div>

              <div className="space-y-3">
                {selectedTrack.lessons.map((lesson) => {
                  const done = trackProgress.completedLessonIds.includes(lesson.id);
                  return (
                    <div
                      key={lesson.id}
                      className={`p-4 rounded-xl border transition-colors ${
                        done
                          ? "border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20"
                          : "border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                            {lesson.level} · {lesson.estimatedMin} mins
                          </p>
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                            {lesson.title}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{lesson.summary}</p>
                          <p className="text-xs text-slate-700 dark:text-slate-200 mt-2 font-medium">
                            Practice Task: <span className="font-normal">{lesson.practiceTask}</span>
                          </p>
                        </div>
                        <button
                          onClick={() => toggleLessonDone(selectedTrack.id, lesson.id)}
                          className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 ${
                            done
                              ? "bg-emerald-600 text-white"
                              : "border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                          }`}
                        >
                          {done ? "Completed" : "Mark Done"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300 block mb-1.5">
                  Personal Notes for {selectedTrack.name} (Auto-saved locally)
                </label>
                <textarea
                  rows={2}
                  value={trackProgress.notes}
                  onChange={(e) => updateSkillNotes(selectedTrack.id, e.target.value)}
                  placeholder="Write code snippets, shortcuts, or doubts to revisit..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Personal Coding Project Tracker */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Personal App & Website Project Tracker
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Track projects you are building to turn lessons into real software.
                </p>
              </div>
              <FolderGit2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!projTitle.trim()) return;
                const p: CodingProject = {
                  id: `proj-${Date.now()}`,
                  title: projTitle.trim(),
                  description: projDesc.trim() || "Personal student project",
                  stack: projStack.trim() || "HTML, CSS, JS",
                  status: "idea",
                  updatedAt: todayISO,
                  tasks: [{ id: `pt-${Date.now()}`, title: "Create initial layout & plan", done: false }],
                };
                saveCodingProjects([p, ...codingProjects]);
                setProjTitle("");
                setProjDesc("");
              }}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2"
            >
              <input
                type="text"
                value={projTitle}
                onChange={(e) => setProjTitle(e.target.value)}
                placeholder="Project name (e.g. Quiz App)"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
              />
              <input
                type="text"
                value={projStack}
                onChange={(e) => setProjStack(e.target.value)}
                placeholder="Tech stack"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
              />
              <input
                type="text"
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
                placeholder="Short description"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
              />
              <button
                type="submit"
                className="min-h-[40px] rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
              >
                Add Project
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {codingProjects.map((proj) => {
                const doneTasks = proj.tasks.filter((t) => t.done).length;
                return (
                  <div
                    key={proj.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {proj.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {proj.stack} · {doneTasks}/{proj.tasks.length} steps
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <select
                          value={proj.status}
                          onChange={(e) =>
                            saveCodingProjects(
                              codingProjects.map((p) =>
                                p.id === proj.id
                                  ? { ...p, status: e.target.value as CodingProject["status"] }
                                  : p
                              )
                            )
                          }
                          className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                        >
                          <option value="idea">Idea</option>
                          <option value="building">Building</option>
                          <option value="completed">Completed</option>
                        </select>
                        <button
                          onClick={() => saveCodingProjects(codingProjects.filter((p) => p.id !== proj.id))}
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{proj.description}</p>
                    <div className="space-y-1">
                      {proj.tasks.map((pt) => (
                        <button
                          key={pt.id}
                          onClick={() =>
                            saveCodingProjects(
                              codingProjects.map((p) =>
                                p.id === proj.id
                                  ? {
                                      ...p,
                                      tasks: p.tasks.map((t) =>
                                        t.id === pt.id ? { ...t, done: !t.done } : t
                                      ),
                                    }
                                  : p
                              )
                            )
                          }
                          className="w-full text-left flex items-center gap-2 text-xs py-0.5"
                        >
                          {pt.done ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                          <span className={pt.done ? "line-through text-slate-400" : ""}>{pt.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* 3. AI PERSONAL ASSISTANT (ONLINE GEMINI + HONEST OFFLINE MODE) */}
      {growthSubTab === "assistant" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <Bot className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Study, Coding & Life Assistant
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {useOfflineHelper || !isOnline
                    ? "Offline Local Guide active — uses predefined study templates and your stored data (no AI model)."
                    : "Online Gemini AI mode — sends your query securely via the LIFEOS server."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl shrink-0">
              <button
                onClick={() => setUseOfflineHelper(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                  !useOfflineHelper && isOnline
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm"
                    : "text-slate-500"
                }`}
              >
                Online Gemini AI
              </button>
              <button
                onClick={() => setUseOfflineHelper(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 ${
                  useOfflineHelper || !isOnline
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm"
                    : "text-slate-500"
                }`}
              >
                <WifiOff className="w-3.5 h-3.5" />
                <span>Offline Local Guide</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ASSISTANT_PROMPTS.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setAiMode(p.id);
                  void handleSendAssistant(p.text, p.id);
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>

          {aiError && (
            <div className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2 text-xs text-rose-800 dark:text-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{aiError}</span>
              </div>
              <button
                onClick={() => {
                  setUseOfflineHelper(true);
                  setAiError("");
                }}
                className="text-xs font-semibold text-rose-700 dark:text-rose-300 underline shrink-0"
              >
                Use Offline Guide
              </button>
            </div>
          )}

          <div className="min-h-[240px] max-h-[420px] overflow-y-auto space-y-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800">
            {aiMessages.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-500 dark:text-slate-400 space-y-2">
                <BookOpen className="w-6 h-6 mx-auto text-slate-400" />
                <p>
                  Choose a quick prompt above or type any study question, coding doubt, or planning request below.
                </p>
              </div>
            ) : (
              aiMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`p-3.5 rounded-xl text-xs sm:text-sm whitespace-pre-wrap leading-relaxed ${
                    msg.role === "user"
                      ? "bg-indigo-600 text-white ml-8 sm:ml-16"
                      : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 mr-4 sm:mr-12"
                  }`}
                >
                  {msg.role === "assistant" && (
                    <p className="text-[11px] font-medium text-slate-400 mb-1">
                      {msg.source === "gemini" ? "Gemini AI Response" : "Offline Local Guide"}
                    </p>
                  )}
                  {msg.text}
                </div>
              ))
            )}
            {aiLoading && (
              <p className="text-xs text-indigo-600 dark:text-indigo-400">Generating response...</p>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSendAssistant();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              placeholder="Ask about Maths, Science, English, Python, revision plans, or ₹ budgeting..."
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
            />
            <button
              type="submit"
              disabled={aiLoading}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" />
              <span>Send</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
