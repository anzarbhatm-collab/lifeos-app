import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BookMarked,
  Download,
  FileText,
  FolderLock,
  Mic,
  Pin,
  Smartphone,
  Square,
  Trash2,
  Upload,
} from "lucide-react";
import { AndroidInstallModal, usePWAInstall } from "./PWAInstallButton";
import { useLifeOS } from "../context/LifeOSContext";
import { getBlobRecord } from "../db/indexedDb";
import { formatCurrency, formatDisplayDate, getTodayISO } from "../i18n/translations";
import {
  CurrencyCode,
  DiaryEntry,
  LanguageCode,
  LifeOSBackupPayload,
  NoteItem,
  VaultDocument,
} from "../types/lifeos";
import { downloadFile, escapeCsvCell, triggerLocalNotification } from "../utils/soundAndNotify";
import { SimpleBarChart } from "./Charts";

export const ProfileView: React.FC = () => {
  const {
    t,
    profileSubTab,
    setProfileSubTab,
    settings,
    updateSettings,
    tasks,
    habits,
    focusSessions,
    transactions,
    goals,
    subjects,
    notes,
    saveNotes,
    diaryEntries,
    saveDiaryEntries,
    voiceMemos,
    addVoiceMemo,
    renameVoiceMemo,
    deleteVoiceMemo,
    vaultDocs,
    addVaultDoc,
    deleteVaultDoc,
    exportBackupPayload,
    importBackupPayload,
    resetAllToSampleData,
  } = useLifeOS();

  const todayISO = getTodayISO();

  // ---------------- NOTES, DIARY & VOICE STATE ----------------
  const [noteToolTab, setNoteToolTab] = useState<"notes" | "diary" | "voice">("notes");
  const [noteSearch, setNoteSearch] = useState("");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteCategory, setNoteCategory] = useState("Study");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  const [diaryDate, setDiaryDate] = useState(todayISO);
  const [diaryMood, setDiaryMood] = useState("Focused");
  const [diaryReflection, setDiaryReflection] = useState("");
  const [diaryAchievements, setDiaryAchievements] = useState("");
  const [diaryIdeas, setDiaryIdeas] = useState("");

  // Voice Memo Recording
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [voiceError, setVoiceError] = useState("");
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordSecondsRef = useRef(0);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      Object.values(audioUrls).forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // ---------------- DOCUMENT VAULT STATE ----------------
  const [vaultTitle, setVaultTitle] = useState("");
  const [vaultCat, setVaultCat] = useState<VaultDocument["category"]>("School Documents");
  const [vaultTags, setVaultTags] = useState("");
  const [vaultFile, setVaultFile] = useState<File | null>(null);
  const [vaultFilter, setVaultFilter] = useState("All");

  // ---------------- BACKUP & ANDROID APP STATE ----------------
  const [backupMsg, setBackupMsg] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [apkModalOpen, setApkModalOpen] = useState(false);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  // ---------------- DAILY REVIEW & REPORTS METRICS ----------------
  const reviewMetrics = useMemo(() => {
    const monthPrefix = todayISO.slice(0, 7);
    const completedToday = tasks.filter((tk) => tk.completed && tk.date === todayISO).length;
    const remainingTasks = tasks.filter((tk) => !tk.completed).length;
    const overdueTasks = tasks.filter((tk) => !tk.completed && tk.date < todayISO).length;
    const studyMinsToday = focusSessions
      .filter((f) => f.mode === "focus" && f.completedAt.startsWith(todayISO))
      .reduce((s, f) => s + f.durationMinutes, 0);
    const focusCountToday = focusSessions.filter(
      (f) => f.mode === "focus" && f.completedAt.startsWith(todayISO)
    ).length;
    const habitsDone = habits.filter((h) => h.completedDates.includes(todayISO)).length;
    const moneySpentToday = transactions
      .filter((tx) => tx.type === "expense" && tx.date === todayISO)
      .reduce((s, tx) => s + tx.amount, 0);
    const monthIncome = transactions
      .filter((tx) => tx.type === "income" && tx.date.startsWith(monthPrefix))
      .reduce((s, tx) => s + tx.amount, 0);
    const monthExpense = transactions
      .filter((tx) => tx.type === "expense" && tx.date.startsWith(monthPrefix))
      .reduce((s, tx) => s + tx.amount, 0);
    const goalAvg =
      goals.length > 0
        ? Math.round(
            goals.reduce((acc, g) => {
              const d = g.milestones.filter((m) => m.done).length;
              return acc + (g.milestones.length ? (d / g.milestones.length) * 100 : 0);
            }, 0) / goals.length
          )
        : 0;

    // Last 7 days trend
    const weeklyTrend: { label: string; value: number; secondaryValue: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date();
      dt.setDate(dt.getDate() - i);
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
      const mins = focusSessions
        .filter((f) => f.mode === "focus" && f.completedAt.startsWith(iso))
        .reduce((s, f) => s + f.durationMinutes, 0);
      const exp = transactions
        .filter((tx) => tx.type === "expense" && tx.date === iso)
        .reduce((s, tx) => s + tx.amount, 0);
      weeklyTrend.push({ label: iso.slice(5), value: mins, secondaryValue: Math.round(exp / 10) });
    }

    const suggestions: string[] = [];
    if (overdueTasks > 0) {
      suggestions.push(`You have ${overdueTasks} overdue task(s). Clear one first thing tomorrow morning.`);
    }
    if (studyMinsToday < 50) {
      suggestions.push("Schedule at least two 25-minute Pomodoro sessions tomorrow to stay above 50 mins/day.");
    }
    const weakSubs = subjects.filter((s) => s.weakSubject).map((s) => s.name);
    if (weakSubs.length > 0) {
      suggestions.push(`Prioritize 30 minutes for weak subject(s): ${weakSubs.join(", ")}.`);
    }
    if (monthExpense > settings.monthlyBudget) {
      suggestions.push("Monthly expenses are above budget. Track every snack and travel expense tomorrow.");
    } else {
      suggestions.push("Budget is on track. Keep logging expenses daily to protect your monthly savings.");
    }

    return {
      completedToday,
      remainingTasks,
      studyMinsToday,
      focusCountToday,
      habitsDone,
      moneySpentToday,
      moneySavedMonth: monthIncome - monthExpense,
      goalAvg,
      weeklyTrend,
      suggestions,
    };
  }, [tasks, focusSessions, habits, transactions, goals, subjects, settings.monthlyBudget, todayISO]);

  // Voice recording handlers (asks mic permission ONLY when user clicks Record)
  const startRecording = async () => {
    setVoiceError("");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      setVoiceError("Audio recording is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recordSecondsRef.current = 0;
      setRecordSeconds(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const id = `vm-${Date.now()}`;
        await addVoiceMemo(
          {
            id,
            title: `Voice Memo ${new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`,
            durationSec: Math.max(1, recordSecondsRef.current),
            mimeType: blob.type || "audio/webm",
            createdAt: new Date().toISOString(),
            blobId: `blob-${id}`,
          },
          blob
        );
        setRecording(false);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      recordTimerRef.current = window.setInterval(() => {
        recordSecondsRef.current += 1;
        setRecordSeconds(recordSecondsRef.current);
      }, 1000);
    } catch {
      setVoiceError("Microphone permission was denied or unavailable.");
      setRecording(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  };

  const loadAndPlayVoice = async (memoId: string, blobId: string) => {
    if (!audioUrls[memoId]) {
      const blob = await getBlobRecord(blobId);
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      setAudioUrls((prev) => ({ ...prev, [memoId]: url }));
    }
    setPlayingId(memoId);
  };

  const handleDownloadBackup = () => {
    const payload = exportBackupPayload();
    downloadFile(`lifeos-backup-${todayISO}.json`, JSON.stringify(payload, null, 2), "application/json");
    setBackupMsg("Backup JSON downloaded.");
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as LifeOSBackupPayload;
      if (!parsed.settings || !Array.isArray(parsed.tasks)) {
        setBackupMsg("Invalid backup file format.");
        return;
      }
      await importBackupPayload(parsed);
      setBackupMsg("Backup restored successfully.");
    } catch {
      setBackupMsg("Failed to parse backup JSON.");
    }
  };

  const handleExportTasksCsv = () => {
    const headers = ["Date", "Time", "Category", "Priority", "Title", "Completed"];
    const rows = tasks.map((tk) => [
      escapeCsvCell(tk.date),
      escapeCsvCell(tk.time),
      escapeCsvCell(tk.category),
      escapeCsvCell(tk.priority),
      escapeCsvCell(tk.title),
      escapeCsvCell(tk.completed),
    ]);
    downloadFile(
      `lifeos-tasks-${todayISO}.csv`,
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n"),
      "text/csv;charset=utf-8"
    );
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl w-fit overflow-x-auto">
        {(
          [
            { id: "review", label: "Daily Review & Reports" },
            { id: "notes", label: "Notes, Diary & Voice" },
            { id: "vault", label: "Document Vault" },
            { id: "settings", label: t.settings },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setProfileSubTab(tab.id)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
              profileSubTab === tab.id
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. DAILY REVIEW & REPORTS */}
      {profileSubTab === "review" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500">Tasks Done / Left</p>
              <p className="text-xl font-bold tabular-nums mt-1">
                {reviewMetrics.completedToday} / {reviewMetrics.remainingTasks}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500">Study & Focus</p>
              <p className="text-xl font-bold tabular-nums mt-1">
                {reviewMetrics.studyMinsToday}m ({reviewMetrics.focusCountToday}x)
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500">Habits Completed</p>
              <p className="text-xl font-bold tabular-nums mt-1">
                {reviewMetrics.habitsDone} / {habits.length}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500">Spent Today / Month Saved</p>
              <p className="text-base sm:text-lg font-bold tabular-nums mt-1">
                {formatCurrency(reviewMetrics.moneySpentToday, settings.currency)} ·{" "}
                <span className="text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(reviewMetrics.moneySavedMonth, settings.currency)}
                </span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
                7-Day Study Minutes & Spending Index
              </h3>
              <SimpleBarChart
                data={reviewMetrics.weeklyTrend}
                primaryLabel="Study Minutes"
                secondaryLabel="Spend (x10 ₹)"
                height={180}
              />
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Tomorrow's Improvement Plan
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Generated locally from your stored tasks, habits, and finances. Overall goal progress:{" "}
                <span className="font-semibold tabular-nums">{reviewMetrics.goalAvg}%</span>.
              </p>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                {reviewMetrics.suggestions.map((s, idx) => (
                  <li key={idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* 2. NOTES, DIARY & VOICE MEMOS */}
      {profileSubTab === "notes" && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit">
            {(
              [
                { id: "notes", label: "Quick Notes" },
                { id: "diary", label: "Digital Diary" },
                { id: "voice", label: "Voice Memos" },
              ] as const
            ).map((x) => (
              <button
                key={x.id}
                onClick={() => setNoteToolTab(x.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                  noteToolTab === x.id
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                {x.label}
              </button>
            ))}
          </div>

          {noteToolTab === "notes" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!noteTitle.trim() && !noteContent.trim()) return;
                  if (editingNoteId) {
                    saveNotes(
                      notes.map((n) =>
                        n.id === editingNoteId
                          ? {
                              ...n,
                              title: noteTitle.trim() || "Untitled",
                              content: noteContent,
                              category: noteCategory,
                              updatedAt: new Date().toISOString(),
                            }
                          : n
                      )
                    );
                    setEditingNoteId(null);
                  } else {
                    const n: NoteItem = {
                      id: `note-${Date.now()}`,
                      title: noteTitle.trim() || "Untitled Note",
                      content: noteContent,
                      category: noteCategory,
                      pinned: false,
                      updatedAt: new Date().toISOString(),
                    };
                    saveNotes([n, ...notes]);
                  }
                  setNoteTitle("");
                  setNoteContent("");
                }}
                className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 h-fit"
              >
                <h3 className="text-base font-semibold">
                  {editingNoteId ? "Edit Note" : "Create Quick Note"}
                </h3>
                <input
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Note title"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                />
                <select
                  value={noteCategory}
                  onChange={(e) => setNoteCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                >
                  <option value="Study">Study</option>
                  <option value="Coding">Coding</option>
                  <option value="Personal">Personal</option>
                  <option value="Quick">Quick</option>
                </select>
                <textarea
                  rows={4}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Write formulas, study points, or ideas..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                />
                <button
                  type="submit"
                  className="w-full min-h-[40px] rounded-xl bg-indigo-600 text-white text-sm font-medium"
                >
                  {editingNoteId ? "Update Note" : "Save Note"}
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                <input
                  type="text"
                  value={noteSearch}
                  onChange={(e) => setNoteSearch(e.target.value)}
                  placeholder="Search notes..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {notes
                    .filter(
                      (n) =>
                        n.title.toLowerCase().includes(noteSearch.toLowerCase()) ||
                        n.content.toLowerCase().includes(noteSearch.toLowerCase())
                    )
                    .sort((a, b) => Number(b.pinned) - Number(a.pinned))
                    .map((n) => (
                      <div
                        key={n.id}
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[11px] text-slate-500">
                              {n.category} {n.pinned ? "· Pinned" : ""}
                            </p>
                            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {n.title}
                            </h4>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() =>
                                saveNotes(notes.map((x) => (x.id === n.id ? { ...x, pinned: !x.pinned } : x)))
                              }
                              className={`p-1 ${n.pinned ? "text-amber-500" : "text-slate-400"}`}
                            >
                              <Pin className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setEditingNoteId(n.id);
                                setNoteTitle(n.title);
                                setNoteContent(n.content);
                                setNoteCategory(n.category);
                              }}
                              className="text-xs text-indigo-600 px-1.5"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => saveNotes(notes.filter((x) => x.id !== n.id))}
                              className="p-1 text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap">
                          {n.content}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {noteToolTab === "diary" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!diaryReflection.trim()) return;
                  const entry: DiaryEntry = {
                    id: `diary-${Date.now()}`,
                    date: diaryDate,
                    mood: diaryMood,
                    reflection: diaryReflection.trim(),
                    achievements: diaryAchievements.trim(),
                    futureIdeas: diaryIdeas.trim(),
                    updatedAt: new Date().toISOString(),
                  };
                  saveDiaryEntries([entry, ...diaryEntries]);
                  setDiaryReflection("");
                  setDiaryAchievements("");
                  setDiaryIdeas("");
                }}
                className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 h-fit"
              >
                <div className="flex items-center gap-2">
                  <BookMarked className="w-4 h-4 text-indigo-600" />
                  <h3 className="text-base font-semibold">Digital Diary Entry</h3>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={diaryDate}
                    onChange={(e) => setDiaryDate(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                  />
                  <select
                    value={diaryMood}
                    onChange={(e) => setDiaryMood(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                  >
                    <option value="Focused">Focused</option>
                    <option value="Motivated">Motivated</option>
                    <option value="Calm">Calm</option>
                    <option value="Tired">Tired</option>
                    <option value="Grateful">Grateful</option>
                  </select>
                </div>
                <textarea
                  rows={3}
                  value={diaryReflection}
                  onChange={(e) => setDiaryReflection(e.target.value)}
                  placeholder="Personal reflections for today..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                />
                <input
                  type="text"
                  value={diaryAchievements}
                  onChange={(e) => setDiaryAchievements(e.target.value)}
                  placeholder="Today's achievement (even small)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                />
                <input
                  type="text"
                  value={diaryIdeas}
                  onChange={(e) => setDiaryIdeas(e.target.value)}
                  placeholder="Future idea..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                />
                <button
                  type="submit"
                  className="w-full min-h-[40px] rounded-xl bg-indigo-600 text-white text-sm font-medium"
                >
                  Save Journal Entry
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                {diaryEntries.map((d) => (
                  <div
                    key={d.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                        {formatDisplayDate(d.date)} · Mood: {d.mood}
                      </p>
                      <button
                        onClick={() => saveDiaryEntries(diaryEntries.filter((x) => x.id !== d.id))}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-sm text-slate-800 dark:text-slate-200">{d.reflection}</p>
                    {d.achievements && (
                      <p className="text-xs text-emerald-700 dark:text-emerald-400">
                        Achievement: {d.achievements}
                      </p>
                    )}
                    {d.futureIdeas && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Future Idea: {d.futureIdeas}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {noteToolTab === "voice" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-base font-semibold">Voice Memos (Stored Locally)</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Microphone permission is requested only when you tap Record.
                  </p>
                </div>
                {!recording ? (
                  <button
                    onClick={() => void startRecording()}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium flex items-center gap-2 w-fit"
                  >
                    <Mic className="w-4 h-4" />
                    <span>Record Voice Memo</span>
                  </button>
                ) : (
                  <button
                    onClick={stopRecording}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white text-sm font-medium flex items-center gap-2 w-fit"
                  >
                    <Square className="w-4 h-4" />
                    <span className="tabular-nums">Stop ({recordSeconds}s)</span>
                  </button>
                )}
              </div>

              {voiceError && <p className="text-xs text-rose-600 dark:text-rose-400">{voiceError}</p>}

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {voiceMemos.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    No voice memos recorded yet. Tap Record Voice Memo to save spoken notes offline.
                  </p>
                ) : (
                  voiceMemos.map((vm) => (
                    <div key={vm.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <input
                          type="text"
                          value={vm.title}
                          onChange={(e) => renameVoiceMemo(vm.id, e.target.value)}
                          className="text-sm font-medium bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none focus:underline w-full"
                        />
                        <p className="text-xs text-slate-500 tabular-nums">
                          {vm.durationSec}s · {new Date(vm.createdAt).toLocaleString("en-IN")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {audioUrls[vm.id] && playingId === vm.id ? (
                          <audio controls autoPlay src={audioUrls[vm.id]} className="h-9 max-w-[220px]" />
                        ) : (
                          <button
                            onClick={() => void loadAndPlayVoice(vm.id, vm.blobId)}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
                          >
                            Play
                          </button>
                        )}
                        <button
                          onClick={() => void deleteVoiceMemo(vm.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. PERSONAL DOCUMENT VAULT */}
      {profileSubTab === "vault" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!vaultTitle.trim() && !vaultFile) return;
              const id = `doc-${Date.now()}`;
              const blobId = vaultFile ? `blob-${id}` : undefined;
              await addVaultDoc(
                {
                  id,
                  title: vaultTitle.trim() || vaultFile?.name || "Document",
                  category: vaultCat,
                  fileName: vaultFile?.name || "Metadata entry",
                  mimeType: vaultFile?.type || "text/plain",
                  sizeBytes: vaultFile?.size || 0,
                  tags: vaultTags.trim(),
                  createdAt: new Date().toISOString(),
                  blobId,
                },
                vaultFile ?? undefined
              );
              setVaultTitle("");
              setVaultTags("");
              setVaultFile(null);
            }}
            className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 h-fit"
          >
            <div className="flex items-center gap-2">
              <FolderLock className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base font-semibold">Add to Personal Vault</h2>
            </div>
            <input
              type="text"
              value={vaultTitle}
              onChange={(e) => setVaultTitle(e.target.value)}
              placeholder="Document title (e.g. 10th Marksheet, Scholarship Form)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
            />
            <select
              value={vaultCat}
              onChange={(e) => setVaultCat(e.target.value as VaultDocument["category"])}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
            >
              <option value="School Documents">School Documents</option>
              <option value="Certificates">Certificates</option>
              <option value="Notes">Notes</option>
              <option value="Important PDFs">Important PDFs</option>
              <option value="Personal Files">Personal Files</option>
              <option value="Study Materials">Study Materials</option>
            </select>
            <input
              type="text"
              value={vaultTags}
              onChange={(e) => setVaultTags(e.target.value)}
              placeholder="Tags (e.g. NCERT, ID, 2026)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
            />
            <input
              type="file"
              onChange={(e) => setVaultFile(e.target.files?.[0] ?? null)}
              className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 dark:file:bg-slate-800 file:text-slate-700 dark:file:text-slate-200"
            />
            <button
              type="submit"
              className="w-full min-h-[42px] rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
            >
              Store Locally in Vault
            </button>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-semibold">Saved Documents ({vaultDocs.length})</h3>
              <select
                value={vaultFilter}
                onChange={(e) => setVaultFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                <option value="All">All Categories</option>
                <option value="School Documents">School Documents</option>
                <option value="Certificates">Certificates</option>
                <option value="Notes">Notes</option>
                <option value="Important PDFs">Important PDFs</option>
                <option value="Personal Files">Personal Files</option>
                <option value="Study Materials">Study Materials</option>
              </select>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-1">
              {vaultDocs.filter((d) => vaultFilter === "All" || d.category === vaultFilter).length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  No documents stored yet. Attach PDFs, images, or study notes to keep them offline.
                </p>
              ) : (
                vaultDocs
                  .filter((d) => vaultFilter === "All" || d.category === vaultFilter)
                  .map((doc) => (
                    <div key={doc.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="w-5 h-5 text-indigo-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{doc.title}</p>
                          <p className="text-xs text-slate-500 truncate">
                            {doc.category} · {doc.fileName} · {(doc.sizeBytes / 1024).toFixed(1)} KB
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {doc.blobId && (
                          <button
                            onClick={async () => {
                              const blob = await getBlobRecord(doc.blobId!);
                              if (!blob) return;
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement("a");
                              a.href = url;
                              a.download = doc.fileName;
                              a.click();
                              URL.revokeObjectURL(url);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
                          >
                            Download
                          </button>
                        )}
                        <button
                          onClick={() => void deleteVaultDoc(doc.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. SETTINGS, PERSONALIZATION & BACKUP */}
      {profileSubTab === "settings" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h2 className="text-base font-semibold">Profile & Personalization</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-500 block mb-1">Student Name</label>
                <input
                  type="text"
                  value={settings.userName}
                  onChange={(e) => updateSettings({ userName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">Class / Stream</label>
                <input
                  type="text"
                  value={settings.studentClass}
                  onChange={(e) => updateSettings({ studentClass: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs text-slate-500 block mb-1">School Name</label>
                <input
                  type="text"
                  value={settings.schoolName}
                  onChange={(e) => updateSettings({ schoolName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">{t.languageLabel}</label>
                <select
                  value={settings.language}
                  onChange={(e) => updateSettings({ language: e.target.value as LanguageCode })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                >
                  <option value="en">English</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                  <option value="ur">اردو (Urdu)</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">Currency</label>
                <select
                  value={settings.currency}
                  onChange={(e) => updateSettings({ currency: e.target.value as CurrencyCode })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                >
                  <option value="INR">Indian Rupee (₹ INR)</option>
                  <option value="USD">US Dollar ($ USD)</option>
                  <option value="EUR">Euro (€ EUR)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                onClick={() => updateSettings({ theme: settings.theme === "light" ? "dark" : "light" })}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
              >
                {t.themeLabel}: {settings.theme === "dark" ? t.darkMode : t.lightMode}
              </button>
              <button
                onClick={async () => {
                  const granted = await triggerLocalNotification(
                    "LIFEOS Notifications Enabled",
                    "Local reminders and Pomodoro alerts are active."
                  );
                  updateSettings({ notificationsEnabled: granted });
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
              >
                Notifications: {settings.notificationsEnabled ? "Enabled" : "Request Permission"}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h2 className="text-base font-semibold">{t.backupRestore}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All records are stored locally in IndexedDB on this device. No account is required.
            </p>
            {backupMsg && (
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{backupMsg}</p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                onClick={handleDownloadBackup}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-medium flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4" /> Export JSON Backup
              </button>
              <label className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                <Upload className="w-4 h-4" /> Restore JSON
                <input type="file" accept="application/json" onChange={handleImportBackup} className="hidden" />
              </label>
              <button
                onClick={handleExportTasksCsv}
                className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
              >
                Export Tasks CSV
              </button>
              {!confirmReset ? (
                <button
                  onClick={() => setConfirmReset(true)}
                  className="min-h-[40px] px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-medium"
                >
                  Reset Sample Data
                </button>
              ) : (
                <button
                  onClick={async () => {
                    await resetAllToSampleData();
                    setConfirmReset(false);
                    setBackupMsg("Local database reset to initial sample data.");
                  }}
                  className="min-h-[40px] px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-medium"
                >
                  Confirm Reset
                </button>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  Android App & APK Export
                </p>
                {isInstalled && (
                  <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    Installed
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Install LIFEOS directly as an offline Android app, or export the GitHub Cloud APK workflow / Capacitor project.
              </p>
              <div className="flex flex-wrap gap-2">
                {isInstallable && !isInstalled && (
                  <button
                    onClick={() => void install()}
                    className="min-h-[38px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Install Android App
                  </button>
                )}
                <button
                  onClick={() => setApkModalOpen(true)}
                  className="min-h-[38px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-teal-600 hover:opacity-95 text-white text-xs font-medium flex items-center gap-1.5"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Android App / Build APK Options
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1">
              <p className="font-semibold text-slate-700 dark:text-slate-300">
                LIFEOS Offline-First Architecture
              </p>
              <p>
                Local Storage: IndexedDB multi-store database + Service Worker offline cache. All existing features (Planner, School, ₹ Finance, Coding Lab, AI Assistant, Notes, Vault) work inside both browser and wrapped APK.
              </p>
            </div>
          </div>
        </div>
      )}

      <AndroidInstallModal open={apkModalOpen} onClose={() => setApkModalOpen(false)} />
    </div>
  );
};
