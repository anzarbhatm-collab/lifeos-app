import React, { useMemo, useState } from "react";
import { Search, X, ArrowRight } from "lucide-react";
import { useLifeOS } from "../context/LifeOSContext";
import { formatCurrency } from "../i18n/translations";

interface SearchResult {
  id: string;
  title: string;
  subtitle: string;
  section: string;
  onSelect: () => void;
}

export const SearchModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const {
    t,
    settings,
    tasks,
    notes,
    exams,
    transactions,
    goals,
    subjects,
    reminders,
    familyItems,
    vaultDocs,
    setActiveTab,
    setPlannerSubTab,
    setFinanceSubTab,
    setGrowthSubTab,
    setProfileSubTab,
  } = useLifeOS();

  const [query, setQuery] = useState("");

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const out: SearchResult[] = [];

    for (const tk of tasks) {
      if (tk.title.toLowerCase().includes(q) || tk.category.toLowerCase().includes(q)) {
        out.push({
          id: `t-${tk.id}`,
          title: tk.title,
          subtitle: `${tk.category} · ${tk.date} · ${tk.priority}`,
          section: "Planner · Tasks",
          onSelect: () => {
            setActiveTab("planner");
            setPlannerSubTab("tasks");
            onClose();
          },
        });
      }
    }

    for (const ex of exams) {
      if (ex.title.toLowerCase().includes(q) || ex.subject.toLowerCase().includes(q)) {
        out.push({
          id: `ex-${ex.id}`,
          title: ex.title,
          subtitle: `${ex.subject} · ${ex.date}`,
          section: "Planner · School & Exams",
          onSelect: () => {
            setActiveTab("planner");
            setPlannerSubTab("school");
            onClose();
          },
        });
      }
    }

    for (const sub of subjects) {
      if (sub.name.toLowerCase().includes(q)) {
        out.push({
          id: `sub-${sub.id}`,
          title: sub.name,
          subtitle: `${sub.chapters.length} chapters · ${Math.round(sub.loggedMinutes / 60)}h logged`,
          section: "Planner · Study Manager",
          onSelect: () => {
            setActiveTab("planner");
            setPlannerSubTab("school");
            onClose();
          },
        });
      }
    }

    for (const tx of transactions) {
      if (tx.title.toLowerCase().includes(q) || tx.category.toLowerCase().includes(q)) {
        out.push({
          id: `tx-${tx.id}`,
          title: tx.title,
          subtitle: `${tx.type === "expense" ? "-" : "+"}${formatCurrency(tx.amount, settings.currency)} · ${tx.category}`,
          section: "Finance",
          onSelect: () => {
            setActiveTab("finance");
            setFinanceSubTab("overview");
            onClose();
          },
        });
      }
    }

    for (const fm of familyItems) {
      if (fm.title.toLowerCase().includes(q)) {
        out.push({
          id: `fm-${fm.id}`,
          title: fm.title,
          subtitle: `${fm.kind}${fm.phone ? ` · ${fm.phone}` : ""}`,
          section: "Finance · Family",
          onSelect: () => {
            setActiveTab("finance");
            setFinanceSubTab("family");
            onClose();
          },
        });
      }
    }

    for (const g of goals) {
      if (g.title.toLowerCase().includes(q) || g.category.toLowerCase().includes(q)) {
        out.push({
          id: `g-${g.id}`,
          title: g.title,
          subtitle: `${g.category} · Target ${g.targetDate}`,
          section: "Growth · Goals",
          onSelect: () => {
            setActiveTab("growth");
            setGrowthSubTab("goals");
            onClose();
          },
        });
      }
    }

    for (const n of notes) {
      if (n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)) {
        out.push({
          id: `n-${n.id}`,
          title: n.title,
          subtitle: `${n.category} · ${n.content.slice(0, 60)}`,
          section: "Profile · Notes",
          onSelect: () => {
            setActiveTab("profile");
            setProfileSubTab("notes");
            onClose();
          },
        });
      }
    }

    for (const r of reminders) {
      if (r.title.toLowerCase().includes(q)) {
        out.push({
          id: `r-${r.id}`,
          title: r.title,
          subtitle: `${r.kind.replace("_", " ")} · ${r.date}`,
          section: "Planner · Calendar",
          onSelect: () => {
            setActiveTab("planner");
            setPlannerSubTab("calendar");
            onClose();
          },
        });
      }
    }

    for (const v of vaultDocs) {
      if (v.title.toLowerCase().includes(q) || v.fileName.toLowerCase().includes(q)) {
        out.push({
          id: `v-${v.id}`,
          title: v.title,
          subtitle: `${v.category} · ${v.fileName}`,
          section: "Profile · Vault",
          onSelect: () => {
            setActiveTab("profile");
            setProfileSubTab("vault");
            onClose();
          },
        });
      }
    }

    return out.slice(0, 20);
  }, [
    query,
    tasks,
    exams,
    subjects,
    transactions,
    familyItems,
    goals,
    notes,
    reminders,
    vaultDocs,
    settings.currency,
    setActiveTab,
    setPlannerSubTab,
    setFinanceSubTab,
    setGrowthSubTab,
    setProfileSubTab,
    onClose,
  ]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-start justify-center p-4 pt-16 sm:pt-24">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full bg-transparent text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            onClick={onClose}
            aria-label="Close search"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {!query.trim() ? (
            <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Type any keyword to search across tasks, school exams, ₹ transactions, goals, notes, and documents.
            </div>
          ) : results.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No matching records found for "{query}".
            </div>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                onClick={item.onSelect}
                className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {item.section} · {item.subtitle}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
