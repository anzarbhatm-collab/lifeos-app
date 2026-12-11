export type LanguageCode = "en" | "hi" | "ur";
export type ThemeMode = "light" | "dark";
export type CurrencyCode = "INR" | "USD" | "EUR";
export type MainTab = "home" | "planner" | "finance" | "growth" | "profile";

export type DashboardCardId =
  | "progress"
  | "timetable"
  | "tasks"
  | "reminders"
  | "finance"
  | "study"
  | "habits"
  | "goals"
  | "notes"
  | "motivation";

export interface UserSettings {
  id: "user_settings";
  userName: string;
  studentClass: string;
  schoolName: string;
  schoolStart: string;
  schoolEnd: string;
  breakTime: string;
  theme: ThemeMode;
  language: LanguageCode;
  currency: CurrencyCode;
  monthlyBudget: number;
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  pomodoroFocusMin: number;
  pomodoroShortBreakMin: number;
  pomodoroLongBreakMin: number;
  visibleDashboardCards: DashboardCardId[];
}

export type TaskPriority = "low" | "medium" | "high";
export type TaskRepeat = "none" | "daily" | "weekly" | "monthly";
export type TaskCategory = "Study" | "School" | "Coding" | "Personal" | "Family" | "Health";

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  priority: TaskPriority;
  category: TaskCategory;
  repeat: TaskRepeat;
  completed: boolean;
  completedAt?: string;
  notify: boolean;
  createdAt: string;
}

export type DayOfWeek = "Daily" | "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat";

export type TimetableCategory = "school" | "study" | "sports" | "routine";

export interface TimetableSlot {
  id: string;
  category: TimetableCategory;
  day: DayOfWeek;
  periodNumber: number;
  subject: string;
  teacher: string;
  classroom: string;
  startTime: string;
  endTime: string;
  notifyBefore: boolean;
  notes?: string;
}

export interface ChapterItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface SubjectStudy {
  id: string;
  name: string;
  targetHoursPerWeek: number;
  loggedMinutes: number;
  weakSubject: boolean;
  chapters: ChapterItem[];
  notes: string;
}

export interface ImportantQuestion {
  id: string;
  question: string;
  answer: string;
}

export interface ExamRecord {
  id: string;
  title: string;
  subject: string;
  date: string;
  targetMarks: number;
  totalMarks: number;
  obtainedMarks?: number;
  revisionSchedule: string;
  importantQuestions: ImportantQuestion[];
}

export interface ScholarshipTrack {
  id: string;
  name: string;
  category: string;
  examDate: string;
  targetScore: string;
  notes: string;
  syllabus: { id: string; topic: string; done: boolean }[];
  mockScores: { id: string; date: string; score: number; outOf: number }[];
}

export type ExpenseCategory =
  | "Food"
  | "Travel"
  | "Education"
  | "Stationery"
  | "Shopping"
  | "Mobile Recharge"
  | "Internet"
  | "Family"
  | "Other";

export type TransactionType = "expense" | "income";

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: ExpenseCategory | "Pocket Money" | "Scholarship" | "Freelance" | "Family Support" | "Other Income";
  title: string;
  date: string; // YYYY-MM-DD
  note: string;
  createdAt: string;
}

export type FamilyItemKind = "expense" | "shopping" | "grocery" | "contact" | "task";

export interface FamilyItem {
  id: string;
  kind: FamilyItemKind;
  title: string;
  amount?: number;
  done?: boolean;
  phone?: string;
  relation?: string;
  date?: string;
  note?: string;
}

export interface GoalMilestone {
  id: string;
  title: string;
  done: boolean;
}

export interface GoalItem {
  id: string;
  title: string;
  description: string;
  category: string;
  startDate: string;
  targetDate: string;
  milestones: GoalMilestone[];
  streak: number;
  lastProgressDate?: string;
  notes: string;
  reminderTime?: string;
}

export interface CodingSkillProgress {
  skillId: string;
  completedLessonIds: string[];
  notes: string;
  streak: number;
  lastPracticedDate?: string;
}

export interface CodingProject {
  id: string;
  title: string;
  description: string;
  stack: string;
  status: "idea" | "building" | "completed";
  tasks: { id: string; title: string; done: boolean }[];
  updatedAt: string;
}

export interface HabitItem {
  id: string;
  title: string;
  category: string;
  completedDates: string[]; // YYYY-MM-DD
  createdAt: string;
}

export interface FocusSession {
  id: string;
  subject: string;
  durationMinutes: number;
  mode: "focus" | "short_break" | "long_break";
  completedAt: string; // ISO
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  category: string;
  pinned: boolean;
  updatedAt: string;
}

export interface DiaryEntry {
  id: string;
  date: string; // YYYY-MM-DD
  mood: string;
  reflection: string;
  achievements: string;
  futureIdeas: string;
  updatedAt: string;
}

export interface VoiceMemoRecord {
  id: string;
  title: string;
  durationSec: number;
  mimeType: string;
  createdAt: string;
  blobId: string;
}

export interface VaultDocument {
  id: string;
  title: string;
  category: "School Documents" | "Certificates" | "Notes" | "Important PDFs" | "Personal Files" | "Study Materials";
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  tags: string;
  createdAt: string;
  blobId?: string;
}

export interface CalendarReminder {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string;
  kind: "birthday" | "school_event" | "exam" | "assignment" | "goal" | "personal";
  note: string;
  notify: boolean;
}

export interface LifeOSBackupPayload {
  version: number;
  exportedAt: string;
  settings: UserSettings;
  tasks: TaskItem[];
  timetable: TimetableSlot[];
  subjects: SubjectStudy[];
  exams: ExamRecord[];
  scholarships: ScholarshipTrack[];
  transactions: Transaction[];
  familyItems: FamilyItem[];
  goals: GoalItem[];
  codingProgress: CodingSkillProgress[];
  codingProjects: CodingProject[];
  habits: HabitItem[];
  focusSessions: FocusSession[];
  notes: NoteItem[];
  diaryEntries: DiaryEntry[];
  voiceMemos: VoiceMemoRecord[];
  vaultDocs: VaultDocument[];
  reminders: CalendarReminder[];
}
