import { getTodayISO } from "../i18n/translations";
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
  NoteItem,
  ScholarshipTrack,
  SubjectStudy,
  TaskItem,
  TimetableSlot,
  Transaction,
  UserSettings,
} from "../types/lifeos";

function addDays(baseISO: string, delta: number): string {
  const [y, m, d] = baseISO.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export interface LessonItem {
  id: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  title: string;
  summary: string;
  practiceTask: string;
  estimatedMin: number;
}

export interface CodingSkillTrack {
  id: string;
  name: string;
  category: string;
  description: string;
  lessons: LessonItem[];
}

export const CODING_CURRICULUM: CodingSkillTrack[] = [
  {
    id: "computer-basics",
    name: "Computer Basics",
    category: "Foundations",
    description: "Hardware, operating systems, file organization, keyboard shortcuts, and safe computing.",
    lessons: [
      { id: "cb-1", level: "Beginner", title: "CPU, RAM, Storage & Input/Output", summary: "Understand how memory, processor speed, and SSD/HDD storage work together.", practiceTask: "Check your computer's RAM, CPU model, and free disk space.", estimatedMin: 20 },
      { id: "cb-2", level: "Intermediate", title: "Clean Folder Architecture & Backups", summary: "Organize school PDFs, code projects, and backups with clear naming rules.", practiceTask: "Create School, Projects, and Backup folders with consistent dates.", estimatedMin: 25 },
      { id: "cb-3", level: "Advanced", title: "Troubleshooting & System Maintenance", summary: "Use Task Manager, startup control, and disk cleanup to keep low-RAM PCs fast.", practiceTask: "Disable 3 unnecessary startup apps and measure boot speed.", estimatedMin: 30 },
    ],
  },
  {
    id: "windows-ops",
    name: "Windows & Computer Operations",
    category: "Foundations",
    description: "Keyboard shortcuts, File Explorer mastery, command prompt basics, and productivity setup.",
    lessons: [
      { id: "win-1", level: "Beginner", title: "Essential Shortcuts (Win+V, Alt+Tab, Ctrl+Shift+Esc)", summary: "Navigate faster without touching the mouse for every action.", practiceTask: "Complete 10 file copy/rename actions using only keyboard shortcuts.", estimatedMin: 15 },
      { id: "win-2", level: "Intermediate", title: "Command Prompt & PowerShell Basics", summary: "Use dir, cd, mkdir, ipconfig, and path navigation confidently.", practiceTask: "Create a nested study directory tree using terminal commands.", estimatedMin: 25 },
      { id: "win-3", level: "Advanced", title: "Environment Variables & Dev Tooling Setup", summary: "Configure PATH, install VS Code, Git, and Node.js cleanly.", practiceTask: "Verify node --version and git --version in terminal.", estimatedMin: 35 },
    ],
  },
  {
    id: "internet-tools",
    name: "Internet & Online Tools",
    category: "Productivity",
    description: "Smart search operators, email etiquette, cloud docs, and digital safety.",
    lessons: [
      { id: "net-1", level: "Beginner", title: "Effective Search & Fact Verification", summary: "Use quotes, site:, and filetype:pdf to find NCERT and study materials quickly.", practiceTask: "Find 2 official past-year papers using filetype:pdf search.", estimatedMin: 15 },
      { id: "net-2", level: "Intermediate", title: "Professional Email & Cloud Drive Sharing", summary: "Write crisp academic/scholarship emails and manage view vs edit permissions.", practiceTask: "Draft a scholarship inquiry email with clear subject and attachment.", estimatedMin: 20 },
      { id: "net-3", level: "Advanced", title: "Two-Factor Security & Phishing Defense", summary: "Spot fake scholarship links, inspect URLs, and protect personal documents.", practiceTask: "Audit your 3 main accounts and enable 2-step verification.", estimatedMin: 25 },
    ],
  },
  {
    id: "html",
    name: "HTML",
    category: "Web Core",
    description: "Semantic markup, forms, tables, accessibility, and clean document structure.",
    lessons: [
      { id: "html-1", level: "Beginner", title: "Document Structure, Headings & Links", summary: "Build valid HTML5 pages with header, main, section, and anchor links.", practiceTask: "Create an About Me student bio page with 3 sections.", estimatedMin: 25 },
      { id: "html-2", level: "Intermediate", title: "Forms, Inputs & Validation Attributes", summary: "Collect structured user input with labels, required fields, and accessible buttons.", practiceTask: "Build a student registration form with name, email, and class fields.", estimatedMin: 30 },
      { id: "html-3", level: "Advanced", title: "Semantic Accessibility & SEO Meta Tags", summary: "Use landmarks, alt text, ARIA labels, and OpenGraph metadata properly.", practiceTask: "Audit a sample HTML page and fix 5 accessibility issues.", estimatedMin: 30 },
    ],
  },
  {
    id: "css",
    name: "CSS",
    category: "Web Core",
    description: "Box model, Flexbox, CSS Grid, responsive breakpoints, and smooth UI polish.",
    lessons: [
      { id: "css-1", level: "Beginner", title: "Box Model, Spacing & Typography", summary: "Control margin, padding, border, and readable line-height.", practiceTask: "Style a clean study schedule card with consistent padding.", estimatedMin: 25 },
      { id: "css-2", level: "Intermediate", title: "Flexbox & CSS Grid Layouts", summary: "Build responsive multi-column dashboards and mobile-first cards.", practiceTask: "Create a 3-column feature grid that stacks cleanly on mobile.", estimatedMin: 35 },
      { id: "css-3", level: "Advanced", title: "CSS Variables, Dark Mode & Transitions", summary: "Build themeable interfaces with custom properties and smooth hover states.", practiceTask: "Implement a light/dark theme toggle using CSS variables.", estimatedMin: 40 },
    ],
  },
  {
    id: "javascript",
    name: "JavaScript",
    category: "Programming",
    description: "Variables, functions, arrays, DOM manipulation, fetch API, and async logic.",
    lessons: [
      { id: "js-1", level: "Beginner", title: "Variables, Loops & Array Methods", summary: "Master let/const, conditionals, map, filter, and reduce.", practiceTask: "Write a function that calculates total monthly ₹ expenses from an array.", estimatedMin: 30 },
      { id: "js-2", level: "Intermediate", title: "DOM Events & LocalStorage Persistence", summary: "Listen to form submissions, update the page dynamically, and save state.", practiceTask: "Build a working interactive to-do list in plain JS.", estimatedMin: 40 },
      { id: "js-3", level: "Advanced", title: "Async/Await, Fetch & Error Handling", summary: "Fetch JSON data safely with try/catch and loading states.", practiceTask: "Fetch a public dictionary API and display word meanings cleanly.", estimatedMin: 45 },
    ],
  },
  {
    id: "python",
    name: "Python",
    category: "Programming",
    description: "Clean syntax, data structures, file handling, problem-solving, and automation.",
    lessons: [
      { id: "py-1", level: "Beginner", title: "Strings, Lists, Dictionaries & Loops", summary: "Write readable Python scripts for math and daily calculations.", practiceTask: "Write a Python script that computes percentage and grade from 5 marks.", estimatedMin: 30 },
      { id: "py-2", level: "Intermediate", title: "Functions, Modules & CSV File Handling", summary: "Read and write CSV files using Python's built-in csv module.", practiceTask: "Build a CLI expense logger that appends rows to expenses.csv.", estimatedMin: 40 },
      { id: "py-3", level: "Advanced", title: "OOP & Automated Study Tools", summary: "Design reusable classes and build a flashcard quizzer in Python.", practiceTask: "Create a Quiz class that scores answers and saves weak topics.", estimatedMin: 50 },
    ],
  },
  {
    id: "app-dev",
    name: "App Development",
    category: "Engineering",
    description: "Android fundamentals, Kotlin/Compose architecture, local storage, and mobile UX.",
    lessons: [
      { id: "app-1", level: "Beginner", title: "Mobile Screen Anatomy & Touch Targets", summary: "Design thumb-friendly navigation bars, lists, and 48dp touch areas.", practiceTask: "Sketch a 3-screen student planner wireframe on paper or Figma.", estimatedMin: 30 },
      { id: "app-2", level: "Intermediate", title: "State Management & Local Database (Room/SQLite)", summary: "Store offline user tasks and expenses reliably across app restarts.", practiceTask: "Design a Task entity schema with id, title, date, and completed fields.", estimatedMin: 45 },
      { id: "app-3", level: "Advanced", title: "Notifications, Background Work & APK Builds", summary: "Schedule reliable local reminders and test release builds on a phone.", practiceTask: "Map out notification channels for exams and daily habits.", estimatedMin: 50 },
    ],
  },
  {
    id: "web-dev",
    name: "Web Development",
    category: "Engineering",
    description: "React components, TypeScript safety, routing, APIs, and production deployment.",
    lessons: [
      { id: "web-1", level: "Beginner", title: "Component Thinking & Props in React", summary: "Break complex UI into reusable, single-purpose TypeScript components.", practiceTask: "Build a reusable MetricCard component accepting title and value props.", estimatedMin: 30 },
      { id: "web-2", level: "Intermediate", title: "Hooks, Forms & Client-Side Filtering", summary: "Combine useState and useMemo for instant search and validation.", practiceTask: "Create a searchable student notes filter with zero page reload.", estimatedMin: 40 },
      { id: "web-3", level: "Advanced", title: "Full-Stack Express APIs & Offline Storage", summary: "Connect React frontends to Express endpoints and IndexedDB persistence.", practiceTask: "Build an API endpoint that validates input and returns JSON cleanly.", estimatedMin: 50 },
    ],
  },
  {
    id: "ui-ux",
    name: "UI/UX Design",
    category: "Design",
    description: "Visual hierarchy, typography, spacing grids, accessibility contrast, and prototyping.",
    lessons: [
      { id: "ux-1", level: "Beginner", title: "Contrast, Alignment & 8px Spacing Grid", summary: "Make interfaces calm and scannable with consistent rhythm.", practiceTask: "Redesign a cluttered form using an 8px spacing scale.", estimatedMin: 25 },
      { id: "ux-2", level: "Intermediate", title: "User Flows & Empty/Error States", summary: "Design helpful states when lists are empty or network fails.", practiceTask: "Write clear empty-state copy + action CTA for 3 app screens.", estimatedMin: 30 },
      { id: "ux-3", level: "Advanced", title: "Design Systems & Responsive Tokens", summary: "Build cohesive light and dark theme token palettes with AA contrast.", practiceTask: "Verify 4.5:1 text contrast on both light and dark surface cards.", estimatedMin: 35 },
    ],
  },
  {
    id: "video-editing",
    name: "Video Editing",
    category: "Media",
    description: "Cutting on beat, audio clarity, captions, pacing, and educational video storytelling.",
    lessons: [
      { id: "vid-1", level: "Beginner", title: "Timeline Cuts, J-Cuts & Clean Transitions", summary: "Remove dead pauses and keep viewer attention crisp.", practiceTask: "Edit a 60-second study tip clip with clean cuts and no flashy wipes.", estimatedMin: 30 },
      { id: "vid-2", level: "Intermediate", title: "Audio Leveling & Readable Subtitles", summary: "Balance voiceover (-12dB) with subtle background music (-28dB).", practiceTask: "Add crisp, high-contrast captions to a 45-second explainer.", estimatedMin: 35 },
      { id: "vid-3", level: "Advanced", title: "Color Grading & Export Presets", summary: "Export sharp 1080p MP4 files without bloated file sizes.", practiceTask: "Create a reusable YouTube/Reels export preset.", estimatedMin: 35 },
    ],
  },
  {
    id: "photo-editing",
    name: "Photo Editing",
    category: "Media",
    description: "Exposure correction, cropping composition, document scanning cleanup, and thumbnails.",
    lessons: [
      { id: "pho-1", level: "Beginner", title: "Crop, Straighten & Exposure Balance", summary: "Fix shadows, highlights, and white balance naturally.", practiceTask: "Clean up a photographed notebook page for crisp readability.", estimatedMin: 20 },
      { id: "pho-2", level: "Intermediate", title: "Layers, Masking & Text Hierarchy", summary: "Design clean educational thumbnails with 3-word readable headlines.", practiceTask: "Design a study playlist cover with clear contrast.", estimatedMin: 30 },
      { id: "pho-3", level: "Advanced", title: "Batch Compression & Web-Ready Assets", summary: "Optimize images to lightweight JPG/WebP for fast mobile loading.", practiceTask: "Compress 5 photos under 150KB each while keeping sharp text.", estimatedMin: 25 },
    ],
  },
  {
    id: "ai-fundamentals",
    name: "Artificial Intelligence",
    category: "Future Tech",
    description: "How LLMs work, structured prompting, study workflows, and responsible verification.",
    lessons: [
      { id: "ai-1", level: "Beginner", title: "How Language Models Predict & Reason", summary: "Understand tokens, context windows, and why verifying facts matters.", practiceTask: "Test a concept prompt and cross-check 3 facts against your textbook.", estimatedMin: 25 },
      { id: "ai-2", level: "Intermediate", title: "Structured Prompting for Study & Coding", summary: "Give role, level, constraints, and examples for clear explanations.", practiceTask: "Write a prompt that generates 5 practice MCQs with step-by-step solutions.", estimatedMin: 30 },
      { id: "ai-3", level: "Advanced", title: "Building AI-Powered Apps with APIs", summary: "Call Gemini server-side safely with JSON schemas and error handling.", practiceTask: "Trace how LIFEOS routes AI study queries through a backend endpoint.", estimatedMin: 45 },
    ],
  },
];

export const DAILY_MOTIVATIONS: string[] = [
  "Consistency beats intensity. One focused 25-minute session today builds tomorrow's confidence.",
  "Every chapter solved and every rupee tracked is a quiet investment in your independence.",
  "Start with the hardest 20 minutes of study before checking distractions.",
  "Small daily habits compound faster than once-a-month cramming marathons.",
  "Write code every day, even if it is just 15 lines and one bug fixed.",
  "Discipline is remembering what you want most over what feels easy right now.",
];

export function createInitialSeedData() {
  const today = getTodayISO();
  const currentMonthPrefix = today.slice(0, 7);

  const settings: UserSettings = {
    id: "user_settings",
    userName: "Mohammad Anzar",
    studentClass: "Class 11 · Science & CS",
    schoolName: "Kendriya Vidyalaya Central",
    schoolStart: "08:00",
    schoolEnd: "14:15",
    breakTime: "11:10 – 11:35",
    theme: "light",
    language: "en",
    currency: "INR",
    monthlyBudget: 4500,
    notificationsEnabled: false,
    soundEnabled: true,
    pomodoroFocusMin: 25,
    pomodoroShortBreakMin: 5,
    pomodoroLongBreakMin: 15,
    visibleDashboardCards: [
      "progress",
      "timetable",
      "tasks",
      "reminders",
      "finance",
      "study",
      "habits",
      "goals",
      "notes",
      "motivation",
    ],
  };

  const tasks: TaskItem[] = [
    {
      id: "task-1",
      title: "Solve 15 Trigonometry identities (NCERT Ex 3.3)",
      description: "Focus on double-angle proofs and mark tough questions for revision.",
      date: today,
      time: "16:30",
      priority: "high",
      category: "Study",
      repeat: "none",
      completed: false,
      notify: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: "task-2",
      title: "Practice Python loops & dictionary exercises",
      description: "Complete 3 mini problems in Computer Science lab notebook.",
      date: today,
      time: "18:00",
      priority: "medium",
      category: "Coding",
      repeat: "daily",
      completed: true,
      completedAt: new Date().toISOString(),
      notify: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: "task-3",
      title: "Write English essay draft on Digital Literacy in India",
      description: "300 words, clean introduction and 3 supporting points.",
      date: addDays(today, 1),
      time: "17:00",
      priority: "medium",
      category: "School",
      repeat: "none",
      completed: false,
      notify: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: "task-4",
      title: "Revise General Science: Laws of Motion notes",
      description: "Review Newton's 2nd and 3rd law numericals.",
      date: addDays(today, -1),
      time: "19:00",
      priority: "high",
      category: "Study",
      repeat: "none",
      completed: false,
      notify: false,
      createdAt: new Date().toISOString(),
    },
  ];

  const timetable: TimetableSlot[] = [
    { id: "tt-1", category: "school", day: "Mon", periodNumber: 1, subject: "Mathematics", teacher: "Mr. R. Sharma", classroom: "Room 204", startTime: "08:10", endTime: "08:55", notifyBefore: true },
    { id: "tt-2", category: "school", day: "Mon", periodNumber: 2, subject: "General Science", teacher: "Ms. N. Verma", classroom: "Lab 1", startTime: "09:00", endTime: "09:45", notifyBefore: true },
    { id: "tt-3", category: "school", day: "Mon", periodNumber: 3, subject: "English", teacher: "Mrs. S. Nair", classroom: "Room 204", startTime: "09:50", endTime: "10:35", notifyBefore: false },
    { id: "tt-4", category: "school", day: "Mon", periodNumber: 4, subject: "Urdu", teacher: "Mr. F. Siddiqui", classroom: "Room 108", startTime: "10:40", endTime: "11:10", notifyBefore: false },
    { id: "tt-5", category: "school", day: "Mon", periodNumber: 5, subject: "Computer Science", teacher: "Mr. A. Patel", classroom: "CS Lab", startTime: "11:35", endTime: "12:20", notifyBefore: true },
    { id: "tt-6", category: "school", day: "Tue", periodNumber: 1, subject: "Mathematics", teacher: "Mr. R. Sharma", classroom: "Room 204", startTime: "08:10", endTime: "08:55", notifyBefore: true },
    { id: "tt-7", category: "school", day: "Tue", periodNumber: 2, subject: "Reasoning & GK", teacher: "Mr. K. Mehta", classroom: "Room 202", startTime: "09:00", endTime: "09:45", notifyBefore: false },
    { id: "tt-8", category: "school", day: "Wed", periodNumber: 1, subject: "General Science", teacher: "Ms. N. Verma", classroom: "Lab 1", startTime: "08:10", endTime: "08:55", notifyBefore: true },
    { id: "tt-9", category: "school", day: "Thu", periodNumber: 1, subject: "Mathematics", teacher: "Mr. R. Sharma", classroom: "Room 204", startTime: "08:10", endTime: "08:55", notifyBefore: true },
    { id: "tt-10", category: "school", day: "Fri", periodNumber: 1, subject: "English", teacher: "Mrs. S. Nair", classroom: "Room 204", startTime: "08:10", endTime: "08:55", notifyBefore: false },
    { id: "tt-11", category: "school", day: "Sat", periodNumber: 1, subject: "Mock Test & Coding Lab", teacher: "Mr. A. Patel", classroom: "CS Lab", startTime: "08:30", endTime: "10:30", notifyBefore: true },

    { id: "tt-st-1", category: "study", day: "Daily", periodNumber: 1, subject: "Mathematics & Science Revision", teacher: "NCERT + Notes", classroom: "Study Desk", startTime: "16:00", endTime: "17:15", notifyBefore: true },
    { id: "tt-st-2", category: "study", day: "Daily", periodNumber: 2, subject: "Python & Web Coding Practice", teacher: "Self-Paced Lab", classroom: "Laptop / PC", startTime: "18:30", endTime: "19:30", notifyBefore: true },
    { id: "tt-st-3", category: "study", day: "Sat", periodNumber: 3, subject: "Scholarship MAT/SAT Mock", teacher: "Timed Paper", classroom: "Study Desk", startTime: "14:30", endTime: "16:00", notifyBefore: true },

    { id: "tt-sp-1", category: "sports", day: "Daily", periodNumber: 1, subject: "Morning Stretching & Jogging", teacher: "Solo Warmup", classroom: "Park / Terrace", startTime: "06:15", endTime: "06:45", notifyBefore: false },
    { id: "tt-sp-2", category: "sports", day: "Daily", periodNumber: 2, subject: "Cricket / Badminton Practice", teacher: "School / Friends", classroom: "Local Ground", startTime: "17:20", endTime: "18:15", notifyBefore: true },

    { id: "tt-rt-1", category: "routine", day: "Daily", periodNumber: 1, subject: "Wake Up, Fresh & Morning Prep", teacher: "Pack School Bag", classroom: "Home", startTime: "06:00", endTime: "07:30", notifyBefore: true },
    { id: "tt-rt-2", category: "routine", day: "Daily", periodNumber: 2, subject: "Lunch & Rest After School", teacher: "No Screens", classroom: "Home", startTime: "14:30", endTime: "15:45", notifyBefore: false },
    { id: "tt-rt-3", category: "routine", day: "Daily", periodNumber: 3, subject: "Family Dinner & Tomorrow Plan", teacher: "Review Tasks", classroom: "Home", startTime: "20:15", endTime: "21:15", notifyBefore: false },
    { id: "tt-rt-4", category: "routine", day: "Daily", periodNumber: 4, subject: "Sleep Wind-Down", teacher: "8h Rest Target", classroom: "Bedroom", startTime: "22:30", endTime: "23:00", notifyBefore: true },
  ];

  const subjects: SubjectStudy[] = [
    {
      id: "sub-math",
      name: "Mathematics",
      targetHoursPerWeek: 8,
      loggedMinutes: 270,
      weakSubject: true,
      notes: "Focus extra time on Trigonometric Functions & Quadratic Equations.",
      chapters: [
        { id: "m1", title: "Sets & Relations", completed: true },
        { id: "m2", title: "Trigonometric Functions", completed: false },
        { id: "m3", title: "Complex Numbers", completed: true },
        { id: "m4", title: "Linear Inequalities", completed: false },
      ],
    },
    {
      id: "sub-eng",
      name: "English",
      targetHoursPerWeek: 4,
      loggedMinutes: 145,
      weakSubject: false,
      notes: "Read 1 editorial article daily and note 5 new words.",
      chapters: [
        { id: "e1", title: "Reading Comprehension", completed: true },
        { id: "e2", title: "Formal Letter & Notice Writing", completed: true },
        { id: "e3", title: "Grammar & Tenses Drill", completed: false },
      ],
    },
    {
      id: "sub-sci",
      name: "General Science",
      targetHoursPerWeek: 7,
      loggedMinutes: 210,
      weakSubject: false,
      notes: "Revise formulas before solving numericals.",
      chapters: [
        { id: "s1", title: "Units & Measurements", completed: true },
        { id: "s2", title: "Laws of Motion", completed: false },
        { id: "s3", title: "Atomic Structure", completed: true },
      ],
    },
    {
      id: "sub-urdu",
      name: "Urdu",
      targetHoursPerWeek: 3,
      loggedMinutes: 90,
      weakSubject: false,
      notes: "Practice Nazm summary and clean handwriting.",
      chapters: [
        { id: "u1", title: "Ghazal & Nazm Comprehension", completed: true },
        { id: "u2", title: "Mazmoon Nigari (Essay)", completed: false },
      ],
    },
    {
      id: "sub-gk",
      name: "General Knowledge",
      targetHoursPerWeek: 3,
      loggedMinutes: 80,
      weakSubject: false,
      notes: "Indian Constitution, Science milestones, and Geography basics.",
      chapters: [
        { id: "g1", title: "Indian Polity & Constitution", completed: true },
        { id: "g2", title: "ISRO & Indian Science History", completed: false },
      ],
    },
    {
      id: "sub-reason",
      name: "Reasoning",
      targetHoursPerWeek: 4,
      loggedMinutes: 115,
      weakSubject: true,
      notes: "Practice series, coding-decoding, and syllogisms with a timer.",
      chapters: [
        { id: "r1", title: "Number & Letter Series", completed: true },
        { id: "r2", title: "Blood Relations & Direction Sense", completed: false },
      ],
    },
  ];

  const exams: ExamRecord[] = [
    {
      id: "ex-1",
      title: "Unit Test 2 — Mathematics",
      subject: "Mathematics",
      date: addDays(today, 14),
      targetMarks: 45,
      totalMarks: 50,
      obtainedMarks: 41,
      revisionSchedule: "Mon & Thu: 45 mins Trigonometry + 20 mins past papers",
      importantQuestions: [
        { id: "iq-1", question: "Prove cos(2x) = 1 - 2sin²(x)", answer: "Use cos(A+B) = cosA cosB - sinA sinB with A=B=x." },
        { id: "iq-2", question: "Find principal solutions of sin(x) = √3/2", answer: "x = π/3 and x = 2π/3 in [0, 2π)." },
      ],
    },
    {
      id: "ex-2",
      title: "Mid-Term Science Assessment",
      subject: "General Science",
      date: addDays(today, 22),
      targetMarks: 72,
      totalMarks: 80,
      obtainedMarks: 68,
      revisionSchedule: "Wed & Sat: Formula sheet + 10 numerical problems",
      importantQuestions: [
        { id: "iq-3", question: "State Newton's Second Law with SI unit derivation", answer: "F = dp/dt = ma, SI unit is Newton (kg·m/s²)." },
      ],
    },
    {
      id: "ex-3",
      title: "English Proficiency Test",
      subject: "English",
      date: addDays(today, 9),
      targetMarks: 46,
      totalMarks: 50,
      obtainedMarks: 44,
      revisionSchedule: "Daily 20 mins reading + 1 formal letter",
      importantQuestions: [],
    },
  ];

  const scholarships: ScholarshipTrack[] = [
    {
      id: "sch-1",
      name: "National Means-cum-Merit & Olympiad Prep",
      category: "Scholarship & MAT/SAT",
      examDate: addDays(today, 45),
      targetScore: "145 / 180",
      notes: "Focus on Mental Ability Test (MAT) speed under 45 seconds per question.",
      syllabus: [
        { id: "ss-1", topic: "MAT: Pattern & Series Completion", done: true },
        { id: "ss-2", topic: "MAT: Venn Diagrams & Puzzles", done: false },
        { id: "ss-3", topic: "SAT: Science Core Concepts", done: true },
        { id: "ss-4", topic: "SAT: Mathematics Speed Drills", done: false },
      ],
      mockScores: [
        { id: "ms-1", date: addDays(today, -10), score: 118, outOf: 180 },
        { id: "ms-2", date: addDays(today, -3), score: 132, outOf: 180 },
      ],
    },
    {
      id: "sch-2",
      name: "CUET / Polytechnic CS Entrance Foundation",
      category: "Entrance Exam",
      examDate: addDays(today, 90),
      targetScore: "85%+ Percentile",
      notes: "Build NCERT fundamentals alongside English and General Test reasoning.",
      syllabus: [
        { id: "ss-5", topic: "Quantitative Aptitude Basics", done: true },
        { id: "ss-6", topic: "English Vocabulary & Comprehension", done: false },
        { id: "ss-7", topic: "Computer Fundamentals & Logic", done: true },
      ],
      mockScores: [{ id: "ms-3", date: addDays(today, -5), score: 74, outOf: 100 }],
    },
  ];

  const transactions: Transaction[] = [
    {
      id: "tx-1",
      type: "income",
      amount: 3500,
      category: "Pocket Money",
      title: "Monthly Allowance",
      date: `${currentMonthPrefix}-01`,
      note: "Monthly student allowance from parents",
      createdAt: new Date().toISOString(),
    },
    {
      id: "tx-2",
      type: "income",
      amount: 1500,
      category: "Scholarship",
      title: "Merit Book Stipend",
      date: `${currentMonthPrefix}-03`,
      note: "Quarterly book grant",
      createdAt: new Date().toISOString(),
    },
    {
      id: "tx-3",
      type: "expense",
      amount: 320,
      category: "Stationery",
      title: "Registers, Geometry Box & Pens",
      date: `${currentMonthPrefix}-02`,
      note: "Bought 4 spiral notebooks",
      createdAt: new Date().toISOString(),
    },
    {
      id: "tx-4",
      type: "expense",
      amount: 239,
      category: "Mobile Recharge",
      title: "Monthly Mobile Data Pack",
      date: `${currentMonthPrefix}-04`,
      note: "28-day student plan",
      createdAt: new Date().toISOString(),
    },
    {
      id: "tx-5",
      type: "expense",
      amount: 45,
      category: "Travel",
      title: "Auto & Bus Fare to School",
      date: today,
      note: "Morning & afternoon commute",
      createdAt: new Date().toISOString(),
    },
    {
      id: "tx-6",
      type: "expense",
      amount: 80,
      category: "Food",
      title: "Canteen Poha & Chai",
      date: today,
      note: "Break time snack",
      createdAt: new Date().toISOString(),
    },
    {
      id: "tx-7",
      type: "expense",
      amount: 450,
      category: "Education",
      title: "Reference Question Bank Book",
      date: addDays(today, -2),
      note: "Maths & Reasoning guide",
      createdAt: new Date().toISOString(),
    },
  ];

  const familyItems: FamilyItem[] = [
    { id: "fam-1", kind: "grocery", title: "Atta (10 kg) & Basmati Rice (5 kg)", amount: 880, done: false, note: "Local kirana store" },
    { id: "fam-2", kind: "grocery", title: "Milk & Fresh Vegetables", amount: 220, done: true, note: "Morning market" },
    { id: "fam-3", kind: "shopping", title: "LED Study Desk Bulb (9W)", amount: 180, done: false, note: "Warm white for study table" },
    { id: "fam-4", kind: "expense", title: "Home Broadband Bill", amount: 599, date: `${currentMonthPrefix}-05`, note: "Shared Wi-Fi" },
    { id: "fam-5", kind: "contact", title: "Papa (Imran Khan)", phone: "+91 98765 43210", relation: "Father", note: "Emergency & primary" },
    { id: "fam-6", kind: "contact", title: "Dr. R. Kulkarni Clinic", phone: "+91 98112 22334", relation: "Family Doctor", note: "Open 9am – 8pm" },
    { id: "fam-7", kind: "task", title: "Pay electricity bill before 12th", done: false, date: addDays(today, 4), note: "Remind Ammi" },
  ];

  const goals: GoalItem[] = [
    {
      id: "goal-1",
      title: "Become a Software & App Developer",
      description: "Build strong logic in Python & JavaScript, then ship 3 real student utility apps.",
      category: "Career & Coding",
      startDate: addDays(today, -20),
      targetDate: addDays(today, 160),
      streak: 9,
      lastProgressDate: today,
      notes: "Practice at least 30 minutes of coding daily after school homework.",
      reminderTime: "18:30",
      milestones: [
        { id: "gm-1", title: "Master HTML & CSS responsive layouts", done: true },
        { id: "gm-2", title: "Build 5 JavaScript interactive tools", done: true },
        { id: "gm-3", title: "Complete Python basics & CSV projects", done: false },
        { id: "gm-4", title: "Publish personal student portfolio site", done: false },
      ],
    },
    {
      id: "goal-2",
      title: "Score 90%+ in School Board & Merit Exams",
      description: "Complete every NCERT chapter twice with solved mock tests.",
      category: "Education",
      startDate: addDays(today, -30),
      targetDate: addDays(today, 95),
      streak: 6,
      lastProgressDate: today,
      notes: "Weak subject focus: Trigonometry & Reasoning speed.",
      milestones: [
        { id: "gm-5", title: "Finish first pass of Maths & Science syllabus", done: true },
        { id: "gm-6", title: "Complete 10 timed full-length mock tests", done: false },
        { id: "gm-7", title: "Maintain formula notebook for last-week revision", done: false },
      ],
    },
    {
      id: "goal-3",
      title: "Improve Spoken & Written English",
      description: "Read daily, expand vocabulary, and practice clear formal writing.",
      category: "Communication",
      startDate: addDays(today, -14),
      targetDate: addDays(today, 75),
      streak: 4,
      lastProgressDate: addDays(today, -1),
      notes: "Speak aloud for 10 mins summarizing what I studied today.",
      milestones: [
        { id: "gm-8", title: "Read 15 articles & summarize each in 4 lines", done: true },
        { id: "gm-9", title: "Learn 100 practical academic words", done: false },
      ],
    },
  ];

  const codingProgress: CodingSkillProgress[] = [
    { skillId: "computer-basics", completedLessonIds: ["cb-1", "cb-2"], notes: "Organized D:\\Study and D:\\Code cleanly.", streak: 4, lastPracticedDate: today },
    { skillId: "html", completedLessonIds: ["html-1", "html-2"], notes: "Semantic tags make forms much cleaner.", streak: 5, lastPracticedDate: today },
    { skillId: "css", completedLessonIds: ["css-1"], notes: "Need to practice CSS Grid minmax().", streak: 2, lastPracticedDate: addDays(today, -1) },
    { skillId: "python", completedLessonIds: ["py-1"], notes: "Built a marks percentage calculator script.", streak: 3, lastPracticedDate: today },
  ];

  const codingProjects: CodingProject[] = [
    {
      id: "proj-1",
      title: "Student Marks & Attendance Calculator",
      description: "Web app to calculate board percentage, grade, and target attendance.",
      stack: "HTML, CSS, JavaScript",
      status: "building",
      updatedAt: today,
      tasks: [
        { id: "pt-1", title: "Build subject marks input form", done: true },
        { id: "pt-2", title: "Add percentage & CGPA formula logic", done: true },
        { id: "pt-3", title: "Save report locally in browser", done: false },
      ],
    },
    {
      id: "proj-2",
      title: "Hindi-English Vocabulary Flashcards",
      description: "Mobile-friendly flashcard quiz app for daily English improvement.",
      stack: "React, TypeScript, Tailwind",
      status: "idea",
      updatedAt: today,
      tasks: [
        { id: "pt-4", title: "Prepare 50 daily-use word pairs", done: false },
        { id: "pt-5", title: "Design flip-card UI", done: false },
      ],
    },
  ];

  const habits: HabitItem[] = [
    { id: "hab-1", title: "Wake up by 6:00 AM", category: "Discipline", completedDates: [addDays(today, -3), addDays(today, -2), addDays(today, -1), today], createdAt: addDays(today, -30) },
    { id: "hab-2", title: "Complete school homework", category: "School", completedDates: [addDays(today, -2), addDays(today, -1), today], createdAt: addDays(today, -30) },
    { id: "hab-3", title: "Study Mathematics (45 mins)", category: "Study", completedDates: [addDays(today, -3), addDays(today, -1)], createdAt: addDays(today, -30) },
    { id: "hab-4", title: "Read English (20 mins)", category: "Language", completedDates: [addDays(today, -2), today], createdAt: addDays(today, -30) },
    { id: "hab-5", title: "Practice coding", category: "Skill", completedDates: [addDays(today, -1), today], createdAt: addDays(today, -30) },
    { id: "hab-6", title: "20 mins physical exercise", category: "Health", completedDates: [addDays(today, -2), addDays(today, -1)], createdAt: addDays(today, -30) },
    { id: "hab-7", title: "Organize tomorrow's tasks", category: "Planning", completedDates: [addDays(today, -1)], createdAt: addDays(today, -30) },
  ];

  const focusSessions: FocusSession[] = [
    { id: "fs-1", subject: "Mathematics", durationMinutes: 25, mode: "focus", completedAt: `${today}T07:15:00.000Z` },
    { id: "fs-2", subject: "Python & Coding", durationMinutes: 25, mode: "focus", completedAt: `${today}T10:30:00.000Z` },
    { id: "fs-3", subject: "General Science", durationMinutes: 25, mode: "focus", completedAt: `${addDays(today, -1)}T17:00:00.000Z` },
    { id: "fs-4", subject: "Mathematics", durationMinutes: 25, mode: "focus", completedAt: `${addDays(today, -2)}T16:00:00.000Z` },
  ];

  const notes: NoteItem[] = [
    {
      id: "note-1",
      title: "Trigonometry Quick Identities",
      content: "sin²θ + cos²θ = 1\n1 + tan²θ = sec²θ\n1 + cot²θ = cosec²θ\nsin(2θ) = 2sinθcosθ",
      category: "Study",
      pinned: true,
      updatedAt: new Date().toISOString(),
    },
    {
      id: "note-2",
      title: "Coding Idea: Offline Quiz App",
      content: "Store NCERT science MCQs in JSON and let students practice without internet.",
      category: "Coding",
      pinned: false,
      updatedAt: new Date().toISOString(),
    },
  ];

  const diaryEntries: DiaryEntry[] = [
    {
      id: "diary-1",
      date: today,
      mood: "Focused",
      reflection: "Finished morning Maths Pomodoro early and kept canteen spending under ₹100.",
      achievements: "Solved 10 trigonometry proofs without looking at the solution.",
      futureIdeas: "Build a clean portfolio page for my school science fair project.",
      updatedAt: new Date().toISOString(),
    },
  ];

  const reminders: CalendarReminder[] = [
    { id: "rem-1", title: "Submit Science Practical File", date: addDays(today, 2), time: "09:00", kind: "assignment", note: "Get index page signed by Ms. Verma", notify: true },
    { id: "rem-2", title: "Unit Test 2 — Mathematics", date: addDays(today, 14), time: "08:30", kind: "exam", note: "Chapters 1 to 4", notify: true },
    { id: "rem-3", title: "Ammi's Birthday", date: addDays(today, 6), time: "08:00", kind: "birthday", note: "Buy flowers & write a card from savings", notify: true },
    { id: "rem-4", title: "School Coding Exhibition", date: addDays(today, 19), time: "10:00", kind: "school_event", note: "Demo Student Marks Calculator", notify: false },
  ];

  return {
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
    reminders,
  };
}
