import React, { useEffect, useState } from "react";
import {
  CalendarCheck2,
  Home,
  Moon,
  Plus,
  Rocket,
  Search,
  Sun,
  User,
  Wallet,
} from "lucide-react";
import { MotionConfig } from "motion/react";
import { FinanceView } from "./components/FinanceView";
import { GrowthView } from "./components/GrowthView";
import { HomeDashboard } from "./components/HomeDashboard";
import { PlannerView } from "./components/PlannerView";
import { ProfileView } from "./components/ProfileView";
import { OfflineIndicator, PWAInstallButton } from "./components/PWAInstallButton";
import { SearchModal } from "./components/SearchModal";
import { LifeOSProvider, useLifeOS } from "./context/LifeOSContext";
import { LanguageCode, MainTab } from "./types/lifeos";

const LifeOSShell: React.FC = () => {
  const {
    ready,
    activeTab,
    setActiveTab,
    setPlannerSubTab,
    t,
    settings,
    updateSettings,
    pomoRunning,
    pomoSecondsLeft,
  } = useLifeOS();

  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const navItems: { id: MainTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "home", label: t.navHome, icon: Home },
    { id: "planner", label: t.navPlanner, icon: CalendarCheck2 },
    { id: "finance", label: t.navFinance, icon: Wallet },
    { id: "growth", label: t.navGrowth, icon: Rocket },
    { id: "profile", label: t.navProfile, icon: User },
  ];

  const activeTitle = navItems.find((n) => n.id === activeTab)?.label ?? t.appName;
  const pomoMM = String(Math.floor(pomoSecondsLeft / 60)).padStart(2, "0");
  const pomoSS = String(pomoSecondsLeft % 60).padStart(2, "0");

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 text-sm">
        Loading your offline workspace...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 px-4 py-5 justify-between">
        <div className="space-y-6">
          <button
            onClick={() => setActiveTab("home")}
            className="px-2 text-left text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap"
          >
            LIFEOS
          </button>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? "bg-gradient-to-r from-indigo-600 to-teal-600 text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          {pomoRunning && (
            <button
              onClick={() => {
                setActiveTab("planner");
                setPlannerSubTab("pomodoro");
              }}
              className="w-full px-3 py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-medium flex items-center justify-between"
            >
              <span>Focus Timer</span>
              <span className="font-mono tabular-nums font-bold">
                {pomoMM}:{pomoSS}
              </span>
            </button>
          )}
          <div className="px-2 space-y-0.5">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
              {settings.userName || "Mohammad Anzar"}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {settings.studentClass} · {t.offlineReady}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Responsive Top Bar */}
        <header className="sticky top-0 z-30 h-13 lg:h-14 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              LIFEOS
            </span>
            <span className="hidden lg:inline text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              {activeTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />

            <button
              onClick={() => setSearchOpen(true)}
              aria-label="Search workspace"
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 whitespace-nowrap"
            >
              <Search className="w-4 h-4" />
              <span className="hidden sm:inline">Search</span>
            </button>

            <select
              aria-label={t.languageLabel}
              value={settings.language}
              onChange={(e) => updateSettings({ language: e.target.value as LanguageCode })}
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="en" className="dark:bg-slate-900">EN</option>
              <option value="hi" className="dark:bg-slate-900">हिन्दी</option>
              <option value="ur" className="dark:bg-slate-900">اردو</option>
            </select>

            <button
              onClick={() => updateSettings({ theme: settings.theme === "light" ? "dark" : "light" })}
              aria-label="Toggle dark mode"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {settings.theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={() => {
                setActiveTab("planner");
                setPlannerSubTab("tasks");
              }}
              className="hidden sm:flex min-h-[38px] px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{t.addTask}</span>
            </button>
          </div>
        </header>

        {/* Scrollable Content Viewport */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 pb-24 lg:pb-8">
          {activeTab === "home" && <HomeDashboard />}
          {activeTab === "planner" && <PlannerView />}
          {activeTab === "finance" && <FinanceView />}
          {activeTab === "growth" && <GrowthView />}
          {activeTab === "profile" && <ProfileView />}
        </main>
      </div>

      {/* Android-First Mobile Bottom Tab Bar */}
      <nav
        aria-label="Primary Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 h-16 pb-safe"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
                active
                  ? "text-indigo-600 dark:text-indigo-400"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium tracking-tight mt-0.5 truncate max-w-full px-1">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LifeOSProvider>
        <LifeOSShell />
      </LifeOSProvider>
    </MotionConfig>
  );
}
