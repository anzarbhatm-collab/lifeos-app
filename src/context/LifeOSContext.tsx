import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createInitialSeedData } from "../data/seedData";
import {
  clearAllStores,
  deleteBlobRecord,
  getAllFromStore,
  replaceStoreItems,
  restoreFromBackup,
  saveBlobRecord,
} from "../db/indexedDb";
import { getTodayISO, TRANSLATIONS, TranslationStrings } from "../i18n/translations";
import {
  CalendarReminder,
  CodingProject,
  CodingSkillProgress,
  DiaryEntry,
  ExamRecord,
  FamilyItem,
  FocusSession,
  GoalItem,
  HabitItem,
  LifeOSBackupPayload,
  MainTab,
  NoteItem,
  ScholarshipTrack,
  SubjectStudy,
  TaskItem,
  TimetableSlot,
  Transaction,
  UserSettings,
  VaultDocument,
  VoiceMemoRecord,
} from "../types/lifeos";
import { playChimeSound, triggerLocalNotification } from "../utils/soundAndNotify";

export type PomodoroMode = "focus" | "short_break" | "long_break";

interface LifeOSContextValue {
  ready: boolean;
  isOnline: boolean;
  activeTab: MainTab;
  setActiveTab: (tab: MainTab) => void;
  plannerSubTab: "tasks" | "calendar" | "school" | "habits" | "pomodoro";
  setPlannerSubTab: (t: "tasks" | "calendar" | "school" | "habits" | "pomodoro") => void;
  financeSubTab: "overview" | "analytics" | "family";
  setFinanceSubTab: (t: "overview" | "analytics" | "family") => void;
  growthSubTab: "goals" | "coding" | "assistant";
  setGrowthSubTab: (t: "goals" | "coding" | "assistant") => void;
  profileSubTab: "review" | "notes" | "vault" | "settings";
  setProfileSubTab: (t: "review" | "notes" | "vault" | "settings") => void;

  t: TranslationStrings;
  settings: UserSettings;
  updateSettings: (patch: Partial<UserSettings>) => void;

  tasks: TaskItem[];
  saveTasks: (next: TaskItem[]) => void;
  toggleTaskComplete: (id: string) => void;

  timetable: TimetableSlot[];
  saveTimetable: (next: TimetableSlot[]) => void;

  subjects: SubjectStudy[];
  saveSubjects: (next: SubjectStudy[]) => void;

  exams: ExamRecord[];
  saveExams: (next: ExamRecord[]) => void;

  scholarships: ScholarshipTrack[];
  saveScholarships: (next: ScholarshipTrack[]) => void;

  transactions: Transaction[];
  saveTransactions: (next: Transaction[]) => void;

  familyItems: FamilyItem[];
  saveFamilyItems: (next: FamilyItem[]) => void;

  goals: GoalItem[];
  saveGoals: (next: GoalItem[]) => void;

  codingProgress: CodingSkillProgress[];
  saveCodingProgress: (next: CodingSkillProgress[]) => void;

  codingProjects: CodingProject[];
  saveCodingProjects: (next: CodingProject[]) => void;

  habits: HabitItem[];
  saveHabits: (next: HabitItem[]) => void;
  toggleHabitToday: (id: string, dateISO?: string) => void;

  focusSessions: FocusSession[];
  addFocusSession: (session: FocusSession) => void;

  notes: NoteItem[];
  saveNotes: (next: NoteItem[]) => void;

  diaryEntries: DiaryEntry[];
  saveDiaryEntries: (next: DiaryEntry[]) => void;

  voiceMemos: VoiceMemoRecord[];
  addVoiceMemo: (memo: VoiceMemoRecord, blob: Blob) => Promise<void>;
  renameVoiceMemo: (id: string, title: string) => void;
  deleteVoiceMemo: (id: string) => Promise<void>;

  vaultDocs: VaultDocument[];
  addVaultDoc: (doc: VaultDocument, fileBlob?: Blob) => Promise<void>;
  deleteVaultDoc: (id: string) => Promise<void>;

  reminders: CalendarReminder[];
  saveReminders: (next: CalendarReminder[]) => void;

  // Global running Pomodoro state
  pomoMode: PomodoroMode;
  pomoSecondsLeft: number;
  pomoRunning: boolean;
  pomoSubject: string;
  pomoCycleCount: number;
  setPomoSubject: (s: string) => void;
  startPausePomodoro: () => void;
  resetPomodoro: (mode?: PomodoroMode) => void;
  switchPomodoroMode: (mode: PomodoroMode) => void;

  // Backup & Restore
  exportBackupPayload: () => LifeOSBackupPayload;
  importBackupPayload: (payload: LifeOSBackupPayload) => Promise<void>;
  resetAllToSampleData: () => Promise<void>;
}

const LifeOSContext = createContext<LifeOSContextValue | null>(null);

function nextRepeatDate(dateISO: string, repeat: TaskItem["repeat"]): string {
  const [y, m, d] = dateISO.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  if (repeat === "daily") dt.setDate(dt.getDate() + 1);
  else if (repeat === "weekly") dt.setDate(dt.getDate() + 7);
  else if (repeat === "monthly") dt.setMonth(dt.getMonth() + 1);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export const LifeOSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const seed = useMemo(() => createInitialSeedData(), []);
  const [ready, setReady] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);

  const [activeTab, setActiveTab] = useState<MainTab>("home");
  const [plannerSubTab, setPlannerSubTab] = useState<"tasks" | "calendar" | "school" | "habits" | "pomodoro">("tasks");
  const [financeSubTab, setFinanceSubTab] = useState<"overview" | "analytics" | "family">("overview");
  const [growthSubTab, setGrowthSubTab] = useState<"goals" | "coding" | "assistant">("goals");
  const [profileSubTab, setProfileSubTab] = useState<"review" | "notes" | "vault" | "settings">("review");

  const [settings, setSettings] = useState<UserSettings>(seed.settings);
  const [tasks, setTasks] = useState<TaskItem[]>(seed.tasks);
  const [timetable, setTimetable] = useState<TimetableSlot[]>(seed.timetable);
  const [subjects, setSubjects] = useState<SubjectStudy[]>(seed.subjects);
  const [exams, setExams] = useState<ExamRecord[]>(seed.exams);
  const [scholarships, setScholarships] = useState<ScholarshipTrack[]>(seed.scholarships);
  const [transactions, setTransactions] = useState<Transaction[]>(seed.transactions);
  const [familyItems, setFamilyItems] = useState<FamilyItem[]>(seed.familyItems);
  const [goals, setGoals] = useState<GoalItem[]>(seed.goals);
  const [codingProgress, setCodingProgress] = useState<CodingSkillProgress[]>(seed.codingProgress);
  const [codingProjects, setCodingProjects] = useState<CodingProject[]>(seed.codingProjects);
  const [habits, setHabits] = useState<HabitItem[]>(seed.habits);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>(seed.focusSessions);
  const [notes, setNotes] = useState<NoteItem[]>(seed.notes);
  const [diaryEntries, setDiaryEntries] = useState<DiaryEntry[]>(seed.diaryEntries);
  const [voiceMemos, setVoiceMemos] = useState<VoiceMemoRecord[]>([]);
  const [vaultDocs, setVaultDocs] = useState<VaultDocument[]>([]);
  const [reminders, setReminders] = useState<CalendarReminder[]>(seed.reminders);

  // Pomodoro timer state
  const [pomoMode, setPomoMode] = useState<PomodoroMode>("focus");
  const [pomoSecondsLeft, setPomoSecondsLeft] = useState(seed.settings.pomodoroFocusMin * 60);
  const [pomoRunning, setPomoRunning] = useState(false);
  const [pomoSubject, setPomoSubject] = useState("Mathematics");
  const [pomoCycleCount, setPomoCycleCount] = useState(0);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const pomoSubjectRef = useRef(pomoSubject);
  pomoSubjectRef.current = pomoSubject;
  const pomoModeRef = useRef(pomoMode);
  pomoModeRef.current = pomoMode;
  const pomoCycleRef = useRef(pomoCycleCount);
  pomoCycleRef.current = pomoCycleCount;

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  // Load initial state from IndexedDB
  useEffect(() => {
    let mounted = true;
    async function loadDB() {
      const existingSettings = await getAllFromStore<UserSettings>("settings");
      if (!mounted) return;

      if (existingSettings.length === 0) {
        // First time setup: persist initial seed data locally
        const s = createInitialSeedData();
        await replaceStoreItems("settings", [s.settings as unknown as Record<string, unknown>]);
        await replaceStoreItems("tasks", s.tasks as unknown as Record<string, unknown>[]);
        await replaceStoreItems("timetable", s.timetable as unknown as Record<string, unknown>[]);
        await replaceStoreItems("subjects", s.subjects as unknown as Record<string, unknown>[]);
        await replaceStoreItems("exams", s.exams as unknown as Record<string, unknown>[]);
        await replaceStoreItems("scholarships", s.scholarships as unknown as Record<string, unknown>[]);
        await replaceStoreItems("transactions", s.transactions as unknown as Record<string, unknown>[]);
        await replaceStoreItems("familyItems", s.familyItems as unknown as Record<string, unknown>[]);
        await replaceStoreItems("goals", s.goals as unknown as Record<string, unknown>[]);
        await replaceStoreItems("codingProgress", s.codingProgress as unknown as Record<string, unknown>[]);
        await replaceStoreItems("codingProjects", s.codingProjects as unknown as Record<string, unknown>[]);
        await replaceStoreItems("habits", s.habits as unknown as Record<string, unknown>[]);
        await replaceStoreItems("focusSessions", s.focusSessions as unknown as Record<string, unknown>[]);
        await replaceStoreItems("notes", s.notes as unknown as Record<string, unknown>[]);
        await replaceStoreItems("diaryEntries", s.diaryEntries as unknown as Record<string, unknown>[]);
        await replaceStoreItems("reminders", s.reminders as unknown as Record<string, unknown>[]);
        if (mounted) {
          setReady(true);
        }
        return;
      }

      const [
        dbTasks,
        dbTimetable,
        dbSubjects,
        dbExams,
        dbScholarships,
        dbTransactions,
        dbFamily,
        dbGoals,
        dbCodingProgress,
        dbCodingProjects,
        dbHabits,
        dbFocus,
        dbNotes,
        dbDiary,
        dbVoices,
        dbVault,
        dbReminders,
      ] = await Promise.all([
        getAllFromStore<TaskItem>("tasks"),
        getAllFromStore<TimetableSlot>("timetable"),
        getAllFromStore<SubjectStudy>("subjects"),
        getAllFromStore<ExamRecord>("exams"),
        getAllFromStore<ScholarshipTrack>("scholarships"),
        getAllFromStore<Transaction>("transactions"),
        getAllFromStore<FamilyItem>("familyItems"),
        getAllFromStore<GoalItem>("goals"),
        getAllFromStore<CodingSkillProgress>("codingProgress"),
        getAllFromStore<CodingProject>("codingProjects"),
        getAllFromStore<HabitItem>("habits"),
        getAllFromStore<FocusSession>("focusSessions"),
        getAllFromStore<NoteItem>("notes"),
        getAllFromStore<DiaryEntry>("diaryEntries"),
        getAllFromStore<VoiceMemoRecord>("voiceMemos"),
        getAllFromStore<VaultDocument>("vaultDocs"),
        getAllFromStore<CalendarReminder>("reminders"),
      ]);

      if (!mounted) return;
      const rawSettings = existingSettings[0];
      const loadedSettings =
        rawSettings.userName === "Ayaan Khan"
          ? { ...rawSettings, userName: "Mohammad Anzar" }
          : rawSettings;
      if (loadedSettings !== rawSettings) {
        void replaceStoreItems("settings", [loadedSettings as unknown as Record<string, unknown>]);
      }
      setSettings(loadedSettings);
      setPomoSecondsLeft(loadedSettings.pomodoroFocusMin * 60);
      setTasks(dbTasks);

      const hasLegacyTimetable = dbTimetable.length > 0 && dbTimetable.every((s) => !s.category);
      let normalizedTimetable = dbTimetable.map((s) => ({
        ...s,
        category: s.category ?? ("school" as const),
      }));
      if (hasLegacyTimetable) {
        const extraCategories = createInitialSeedData().timetable.filter((s) => s.category !== "school");
        normalizedTimetable = [...normalizedTimetable, ...extraCategories];
        void replaceStoreItems("timetable", normalizedTimetable as unknown as Record<string, unknown>[]);
      }
      setTimetable(normalizedTimetable);
      setSubjects(dbSubjects);
      setExams(dbExams);
      setScholarships(dbScholarships);
      setTransactions(dbTransactions);
      setFamilyItems(dbFamily);
      setGoals(dbGoals);
      setCodingProgress(dbCodingProgress);
      setCodingProjects(dbCodingProjects);
      setHabits(dbHabits);
      setFocusSessions(dbFocus);
      setNotes(dbNotes);
      setDiaryEntries(dbDiary);
      setVoiceMemos(dbVoices);
      setVaultDocs(dbVault);
      setReminders(dbReminders);
      setReady(true);
    }

    loadDB();
    return () => {
      mounted = false;
    };
  }, []);

  // Apply dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    root.lang = settings.language;
    root.dir = settings.language === "ur" ? "rtl" : "ltr";
  }, [settings.theme, settings.language]);

  // Pomodoro tick effect
  useEffect(() => {
    if (!pomoRunning) return;
    const interval = window.setInterval(() => {
      setPomoSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;

        // Timer finished!
        setPomoRunning(false);
        const curSettings = settingsRef.current;
        const mode = pomoModeRef.current;

        if (curSettings.soundEnabled) {
          playChimeSound();
        }

        if (mode === "focus") {
          const duration = curSettings.pomodoroFocusMin;
          const session: FocusSession = {
            id: `fs-${Date.now()}`,
            subject: pomoSubjectRef.current,
            durationMinutes: duration,
            mode: "focus",
            completedAt: new Date().toISOString(),
          };
          setFocusSessions((prevSess) => {
            const next = [session, ...prevSess];
            void replaceStoreItems("focusSessions", next as unknown as Record<string, unknown>[]);
            return next;
          });
          setSubjects((prevSubs) => {
            const next = prevSubs.map((s) =>
              s.name.toLowerCase() === pomoSubjectRef.current.toLowerCase()
                ? { ...s, loggedMinutes: s.loggedMinutes + duration }
                : s
            );
            void replaceStoreItems("subjects", next as unknown as Record<string, unknown>[]);
            return next;
          });

          const nextCycle = pomoCycleRef.current + 1;
          setPomoCycleCount(nextCycle);
          const nextMode: PomodoroMode = nextCycle % 4 === 0 ? "long_break" : "short_break";
          setPomoMode(nextMode);
          if (curSettings.notificationsEnabled) {
            void triggerLocalNotification(
              "LIFEOS Focus Complete",
              `${duration}m session for ${pomoSubjectRef.current} logged. Time for a break.`
            );
          }
          return (nextMode === "long_break" ? curSettings.pomodoroLongBreakMin : curSettings.pomodoroShortBreakMin) * 60;
        } else {
          setPomoMode("focus");
          if (curSettings.notificationsEnabled) {
            void triggerLocalNotification("LIFEOS Break Over", "Ready for your next focus session.");
          }
          return curSettings.pomodoroFocusMin * 60;
        }
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [pomoRunning]);

  const updateSettings = (patch: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void replaceStoreItems("settings", [next as unknown as Record<string, unknown>]);
      if (!pomoRunning && patch.pomodoroFocusMin && pomoMode === "focus") {
        setPomoSecondsLeft(patch.pomodoroFocusMin * 60);
      }
      return next;
    });
  };

  const saveTasks = (next: TaskItem[]) => {
    setTasks(next);
    void replaceStoreItems("tasks", next as unknown as Record<string, unknown>[]);
  };

  const toggleTaskComplete = (id: string) => {
    const target = tasks.find((tk) => tk.id === id);
    if (!target) return;
    const becomingCompleted = !target.completed;
    let next = tasks.map((tk) =>
      tk.id === id
        ? {
            ...tk,
            completed: becomingCompleted,
            completedAt: becomingCompleted ? new Date().toISOString() : undefined,
          }
        : tk
    );

    if (becomingCompleted && target.repeat !== "none") {
      const nextDate = nextRepeatDate(target.date, target.repeat);
      const alreadyExists = next.some(
        (tk) => tk.title === target.title && tk.date === nextDate && !tk.completed
      );
      if (!alreadyExists) {
        next = [
          {
            ...target,
            id: `task-${Date.now()}`,
            date: nextDate,
            completed: false,
            completedAt: undefined,
            createdAt: new Date().toISOString(),
          },
          ...next,
        ];
      }
    }
    saveTasks(next);
  };

  const saveTimetable = (next: TimetableSlot[]) => {
    setTimetable(next);
    void replaceStoreItems("timetable", next as unknown as Record<string, unknown>[]);
  };

  const saveSubjects = (next: SubjectStudy[]) => {
    setSubjects(next);
    void replaceStoreItems("subjects", next as unknown as Record<string, unknown>[]);
  };

  const saveExams = (next: ExamRecord[]) => {
    setExams(next);
    void replaceStoreItems("exams", next as unknown as Record<string, unknown>[]);
  };

  const saveScholarships = (next: ScholarshipTrack[]) => {
    setScholarships(next);
    void replaceStoreItems("scholarships", next as unknown as Record<string, unknown>[]);
  };

  const saveTransactions = (next: Transaction[]) => {
    setTransactions(next);
    void replaceStoreItems("transactions", next as unknown as Record<string, unknown>[]);
  };

  const saveFamilyItems = (next: FamilyItem[]) => {
    setFamilyItems(next);
    void replaceStoreItems("familyItems", next as unknown as Record<string, unknown>[]);
  };

  const saveGoals = (next: GoalItem[]) => {
    setGoals(next);
    void replaceStoreItems("goals", next as unknown as Record<string, unknown>[]);
  };

  const saveCodingProgress = (next: CodingSkillProgress[]) => {
    setCodingProgress(next);
    void replaceStoreItems("codingProgress", next as unknown as Record<string, unknown>[]);
  };

  const saveCodingProjects = (next: CodingProject[]) => {
    setCodingProjects(next);
    void replaceStoreItems("codingProjects", next as unknown as Record<string, unknown>[]);
  };

  const saveHabits = (next: HabitItem[]) => {
    setHabits(next);
    void replaceStoreItems("habits", next as unknown as Record<string, unknown>[]);
  };

  const toggleHabitToday = (id: string, dateISO: string = getTodayISO()) => {
    const next = habits.map((h) => {
      if (h.id !== id) return h;
      const exists = h.completedDates.includes(dateISO);
      return {
        ...h,
        completedDates: exists
          ? h.completedDates.filter((d) => d !== dateISO)
          : [...h.completedDates, dateISO],
      };
    });
    saveHabits(next);
  };

  const addFocusSession = (session: FocusSession) => {
    const next = [session, ...focusSessions];
    setFocusSessions(next);
    void replaceStoreItems("focusSessions", next as unknown as Record<string, unknown>[]);
  };

  const saveNotes = (next: NoteItem[]) => {
    setNotes(next);
    void replaceStoreItems("notes", next as unknown as Record<string, unknown>[]);
  };

  const saveDiaryEntries = (next: DiaryEntry[]) => {
    setDiaryEntries(next);
    void replaceStoreItems("diaryEntries", next as unknown as Record<string, unknown>[]);
  };

  const addVoiceMemo = async (memo: VoiceMemoRecord, blob: Blob) => {
    await saveBlobRecord(memo.blobId, blob);
    const next = [memo, ...voiceMemos];
    setVoiceMemos(next);
    await replaceStoreItems("voiceMemos", next as unknown as Record<string, unknown>[]);
  };

  const renameVoiceMemo = (id: string, title: string) => {
    const next = voiceMemos.map((v) => (v.id === id ? { ...v, title } : v));
    setVoiceMemos(next);
    void replaceStoreItems("voiceMemos", next as unknown as Record<string, unknown>[]);
  };

  const deleteVoiceMemo = async (id: string) => {
    const target = voiceMemos.find((v) => v.id === id);
    if (target) {
      await deleteBlobRecord(target.blobId);
    }
    const next = voiceMemos.filter((v) => v.id !== id);
    setVoiceMemos(next);
    await replaceStoreItems("voiceMemos", next as unknown as Record<string, unknown>[]);
  };

  const addVaultDoc = async (doc: VaultDocument, fileBlob?: Blob) => {
    if (fileBlob && doc.blobId) {
      await saveBlobRecord(doc.blobId, fileBlob);
    }
    const next = [doc, ...vaultDocs];
    setVaultDocs(next);
    await replaceStoreItems("vaultDocs", next as unknown as Record<string, unknown>[]);
  };

  const deleteVaultDoc = async (id: string) => {
    const target = vaultDocs.find((d) => d.id === id);
    if (target?.blobId) {
      await deleteBlobRecord(target.blobId);
    }
    const next = vaultDocs.filter((d) => d.id !== id);
    setVaultDocs(next);
    await replaceStoreItems("vaultDocs", next as unknown as Record<string, unknown>[]);
  };

  const saveReminders = (next: CalendarReminder[]) => {
    setReminders(next);
    void replaceStoreItems("reminders", next as unknown as Record<string, unknown>[]);
  };

  const startPausePomodoro = () => setPomoRunning((r) => !r);

  const resetPomodoro = (mode?: PomodoroMode) => {
    const targetMode = mode ?? pomoMode;
    setPomoRunning(false);
    setPomoMode(targetMode);
    if (targetMode === "focus") setPomoSecondsLeft(settings.pomodoroFocusMin * 60);
    else if (targetMode === "short_break") setPomoSecondsLeft(settings.pomodoroShortBreakMin * 60);
    else setPomoSecondsLeft(settings.pomodoroLongBreakMin * 60);
  };

  const switchPomodoroMode = (mode: PomodoroMode) => {
    resetPomodoro(mode);
  };

  const exportBackupPayload = (): LifeOSBackupPayload => ({
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    tasks,
    timetable,
    subjects,
    exams,
    scholarships,
    transactions,
    familyItems,
    goals,
    codingProgress,
    codingProjects,
    habits,
    focusSessions,
    notes,
    diaryEntries,
    voiceMemos,
    vaultDocs,
    reminders,
  });

  const importBackupPayload = async (payload: LifeOSBackupPayload) => {
    await restoreFromBackup(payload);
    setSettings(payload.settings);
    setTasks(payload.tasks ?? []);
    setTimetable(payload.timetable ?? []);
    setSubjects(payload.subjects ?? []);
    setExams(payload.exams ?? []);
    setScholarships(payload.scholarships ?? []);
    setTransactions(payload.transactions ?? []);
    setFamilyItems(payload.familyItems ?? []);
    setGoals(payload.goals ?? []);
    setCodingProgress(payload.codingProgress ?? []);
    setCodingProjects(payload.codingProjects ?? []);
    setHabits(payload.habits ?? []);
    setFocusSessions(payload.focusSessions ?? []);
    setNotes(payload.notes ?? []);
    setDiaryEntries(payload.diaryEntries ?? []);
    setVoiceMemos(payload.voiceMemos ?? []);
    setVaultDocs(payload.vaultDocs ?? []);
    setReminders(payload.reminders ?? []);
  };

  const resetAllToSampleData = async () => {
    await clearAllStores();
    const s = createInitialSeedData();
    const payload: LifeOSBackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      ...s,
      voiceMemos: [],
      vaultDocs: [],
    };
    await importBackupPayload(payload);
  };

  const t = TRANSLATIONS[settings.language] ?? TRANSLATIONS.en;

  return (
    <LifeOSContext.Provider
      value={{
        ready,
        isOnline,
        activeTab,
        setActiveTab,
        plannerSubTab,
        setPlannerSubTab,
        financeSubTab,
        setFinanceSubTab,
        growthSubTab,
        setGrowthSubTab,
        profileSubTab,
        setProfileSubTab,
        t,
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
        transactions,
        saveTransactions,
        familyItems,
        saveFamilyItems,
        goals,
        saveGoals,
        codingProgress,
        saveCodingProgress,
        codingProjects,
        saveCodingProjects,
        habits,
        saveHabits,
        toggleHabitToday,
        focusSessions,
        addFocusSession,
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
        reminders,
        saveReminders,
        pomoMode,
        pomoSecondsLeft,
        pomoRunning,
        pomoSubject,
        pomoCycleCount,
        setPomoSubject,
        startPausePomodoro,
        resetPomodoro,
        switchPomodoroMode,
        exportBackupPayload,
        importBackupPayload,
        resetAllToSampleData,
      }}
    >
      {children}
    </LifeOSContext.Provider>
  );
};

export function useLifeOS(): LifeOSContextValue {
  const ctx = useContext(LifeOSContext);
  if (!ctx) {
    throw new Error("useLifeOS must be used within LifeOSProvider");
  }
  return ctx;
}
