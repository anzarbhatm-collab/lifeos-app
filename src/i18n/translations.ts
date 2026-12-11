import { CurrencyCode, LanguageCode } from "../types/lifeos";

export interface TranslationStrings {
  appName: string;
  navHome: string;
  navPlanner: string;
  navFinance: string;
  navGrowth: string;
  navProfile: string;
  greetingMorning: string;
  greetingAfternoon: string;
  greetingEvening: string;
  greetingNight: string;
  searchPlaceholder: string;
  customizeDashboard: string;
  dailyProgress: string;
  todayTimetable: string;
  pendingTasks: string;
  upcomingReminders: string;
  todayExpenses: string;
  monthlySpending: string;
  studyHours: string;
  habitCompletion: string;
  goalProgress: string;
  quickNotes: string;
  dailyMotivation: string;
  addTask: string;
  addExpense: string;
  addIncome: string;
  save: string;
  cancel: string;
  edit: string;
  delete: string;
  completed: string;
  overdue: string;
  today: string;
  weekly: string;
  monthly: string;
  budgetRemaining: string;
  totalIncome: string;
  totalSavings: string;
  offlineReady: string;
  settings: string;
  languageLabel: string;
  themeLabel: string;
  lightMode: string;
  darkMode: string;
  backupRestore: string;
  exportCsv: string;
  aiAssistant: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationStrings> = {
  en: {
    appName: "LIFEOS",
    navHome: "Home",
    navPlanner: "Planner",
    navFinance: "Finance",
    navGrowth: "Growth",
    navProfile: "Profile",
    greetingMorning: "Good morning",
    greetingAfternoon: "Good afternoon",
    greetingEvening: "Good evening",
    greetingNight: "Good night",
    searchPlaceholder: "Search tasks, notes, exams, expenses, goals...",
    customizeDashboard: "Customize Dashboard",
    dailyProgress: "Daily Progress",
    todayTimetable: "Today's Timetable",
    pendingTasks: "Pending Tasks",
    upcomingReminders: "Upcoming Reminders",
    todayExpenses: "Today's Expenses",
    monthlySpending: "Monthly Spending",
    studyHours: "Study Hours",
    habitCompletion: "Habit Completion",
    goalProgress: "Goal Progress",
    quickNotes: "Quick Notes",
    dailyMotivation: "Daily Focus Note",
    addTask: "Add Task",
    addExpense: "Add Expense",
    addIncome: "Add Income",
    save: "Save",
    cancel: "Cancel",
    edit: "Edit",
    delete: "Delete",
    completed: "Completed",
    overdue: "Overdue",
    today: "Today",
    weekly: "Weekly",
    monthly: "Monthly",
    budgetRemaining: "Remaining Budget",
    totalIncome: "Total Income",
    totalSavings: "Net Savings",
    offlineReady: "Offline Local Database",
    settings: "Settings",
    languageLabel: "Language",
    themeLabel: "Appearance",
    lightMode: "Light",
    darkMode: "Dark",
    backupRestore: "Backup & Restore",
    exportCsv: "Export CSV",
    aiAssistant: "Study & Life Assistant",
  },
  hi: {
    appName: "LIFEOS",
    navHome: "होम",
    navPlanner: "प्लानर",
    navFinance: "वित्त",
    navGrowth: "विकास",
    navProfile: "प्रोफ़ाइल",
    greetingMorning: "सुप्रभात",
    greetingAfternoon: "नमस्ते",
    greetingEvening: "शुभ संध्या",
    greetingNight: "शुभ रात्रि",
    searchPlaceholder: "कार्य, नोट्स, परीक्षा, खर्च या लक्ष्य खोजें...",
    customizeDashboard: "डैशबोर्ड कस्टमाइज़ करें",
    dailyProgress: "दैनिक प्रगति",
    todayTimetable: "आज की समय-सारणी",
    pendingTasks: "बाकी कार्य",
    upcomingReminders: "आने वाले रिमाइंडर",
    todayExpenses: "आज का खर्च",
    monthlySpending: "मासिक खर्च",
    studyHours: "पढ़ाई के घंटे",
    habitCompletion: "आदत प्रगति",
    goalProgress: "लक्ष्य प्रगति",
    quickNotes: "त्वरित नोट्स",
    dailyMotivation: "आज का प्रेरणा संदेश",
    addTask: "कार्य जोड़ें",
    addExpense: "खर्च जोड़ें",
    addIncome: "आय जोड़ें",
    save: "सहेजें",
    cancel: "रद्द करें",
    edit: "संपादित करें",
    delete: "हटाएं",
    completed: "पूर्ण",
    overdue: "बकाया",
    today: "आज",
    weekly: "साप्ताहिक",
    monthly: "मासिक",
    budgetRemaining: "शेष बजट",
    totalIncome: "कुल आय",
    totalSavings: "कुल बचत",
    offlineReady: "ऑफ़लाइन स्थानीय डेटाबेस",
    settings: "सेटिंग्स",
    languageLabel: "भाषा",
    themeLabel: "थीम",
    lightMode: "लाइट",
    darkMode: "डार्क",
    backupRestore: "बैकअप और रीस्टोर",
    exportCsv: "CSV निर्यात",
    aiAssistant: "अध्ययन और जीवन सहायक",
  },
  ur: {
    appName: "LIFEOS",
    navHome: "ہوم",
    navPlanner: "پلانر",
    navFinance: "مالیات",
    navGrowth: "ترقی",
    navProfile: "پروفائل",
    greetingMorning: "صبح بخیر",
    greetingAfternoon: "سہ پہر بخیر",
    greetingEvening: "شام بخیر",
    greetingNight: "شب بخیر",
    searchPlaceholder: "کام، نوٹس، امتحانات، اخراجات یا اہداف تلاش کریں...",
    customizeDashboard: "ڈیش بورڈ ترتیب دیں",
    dailyProgress: "یومیہ پیش رفت",
    todayTimetable: "آج کا ٹائم ٹیبل",
    pendingTasks: "باقی کام",
    upcomingReminders: "آنے والی یاددہانیاں",
    todayExpenses: "آج کے اخراجات",
    monthlySpending: "ماہانہ اخراجات",
    studyHours: "مطالعہ کے گھنٹے",
    habitCompletion: "عادات کی تکمیل",
    goalProgress: "اہداف کی پیش رفت",
    quickNotes: "فوری نوٹس",
    dailyMotivation: "آج کا پیغام",
    addTask: "کام شامل کریں",
    addExpense: "خرچ شامل کریں",
    addIncome: "آمدنی شامل کریں",
    save: "محفوظ کریں",
    cancel: "منسوخ کریں",
    edit: "ترمیم",
    delete: "حذف کریں",
    completed: "مکمل",
    overdue: "تاخیر شدہ",
    today: "آج",
    weekly: "ہفتہ وار",
    monthly: "ماہانہ",
    budgetRemaining: "باقی بجٹ",
    totalIncome: "کل آمدنی",
    totalSavings: "کل بچت",
    offlineReady: "آف لائن مقامی ڈیٹا بیس",
    settings: "ترتیبات",
    languageLabel: "زبان",
    themeLabel: "ظاہری شکل",
    lightMode: "روشن",
    darkMode: "تاریک",
    backupRestore: "بیک اپ اور بحالی",
    exportCsv: "CSV برآمد کریں",
    aiAssistant: "تعلیمی اور زندگی کا معاون",
  },
};

export function formatCurrency(amount: number, currency: CurrencyCode = "INR"): string {
  const locale = currency === "INR" ? "en-IN" : "en-US";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    const symbol = currency === "INR" ? "₹" : currency === "EUR" ? "€" : "$";
    return `${symbol}${amount.toFixed(0)}`;
  }
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
