import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Download,
  Edit3,
  Phone,
  Plus,
  Trash2,
} from "lucide-react";
import { useLifeOS } from "../context/LifeOSContext";
import { formatCurrency, formatDisplayDate, getTodayISO } from "../i18n/translations";
import { ExpenseCategory, FamilyItem, FamilyItemKind, Transaction, TransactionType } from "../types/lifeos";
import { downloadFile, escapeCsvCell } from "../utils/soundAndNotify";
import { SimpleBarChart } from "./Charts";

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "Food",
  "Travel",
  "Education",
  "Stationery",
  "Shopping",
  "Mobile Recharge",
  "Internet",
  "Family",
  "Other",
];

const INCOME_CATEGORIES = ["Pocket Money", "Scholarship", "Freelance", "Family Support", "Other Income"] as const;

export const FinanceView: React.FC = () => {
  const {
    t,
    financeSubTab,
    setFinanceSubTab,
    settings,
    updateSettings,
    transactions,
    saveTransactions,
    familyItems,
    saveFamilyItems,
  } = useLifeOS();

  const todayISO = getTodayISO();
  const currentMonth = todayISO.slice(0, 7);

  // Transaction form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [txType, setTxType] = useState<TransactionType>("expense");
  const [txAmount, setTxAmount] = useState("");
  const [txTitle, setTxTitle] = useState("");
  const [txCategory, setTxCategory] = useState<Transaction["category"]>("Food");
  const [txDate, setTxDate] = useState(todayISO);
  const [txNote, setTxNote] = useState("");
  const [txError, setTxError] = useState("");
  const [periodFilter, setPeriodFilter] = useState<"all" | "today" | "week" | "month">("month");

  // Savings Calculator state
  const [calcMonthlyIncome, setCalcMonthlyIncome] = useState("4500");
  const [calcMonthlySpend, setCalcMonthlySpend] = useState("3000");
  const [calcTargetGoal, setCalcTargetGoal] = useState("18000");

  // Family state
  const [famKind, setFamKind] = useState<FamilyItemKind>("grocery");
  const [famTitle, setFamTitle] = useState("");
  const [famAmount, setFamAmount] = useState("");
  const [famPhone, setFamPhone] = useState("");
  const [famRelation, setFamRelation] = useState("");
  const [famNote, setFamNote] = useState("");

  // Automatic calculations
  const todaySpend = transactions
    .filter((tx) => tx.type === "expense" && tx.date === todayISO)
    .reduce((s, tx) => s + tx.amount, 0);

  const weekSpend = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    const weekStart = d.toISOString().slice(0, 10);
    return transactions
      .filter((tx) => tx.type === "expense" && tx.date >= weekStart && tx.date <= todayISO)
      .reduce((s, tx) => s + tx.amount, 0);
  }, [transactions, todayISO]);

  const monthSpend = transactions
    .filter((tx) => tx.type === "expense" && tx.date.startsWith(currentMonth))
    .reduce((s, tx) => s + tx.amount, 0);

  const totalIncome = transactions
    .filter((tx) => tx.type === "income")
    .reduce((s, tx) => s + tx.amount, 0);

  const totalExpensesAll = transactions
    .filter((tx) => tx.type === "expense")
    .reduce((s, tx) => s + tx.amount, 0);

  const totalSavings = totalIncome - totalExpensesAll;
  const remainingBudget = settings.monthlyBudget - monthSpend;
  const isOverBudget = remainingBudget < 0;

  const filteredTransactions = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    const weekStart = d.toISOString().slice(0, 10);

    return transactions
      .filter((tx) => {
        if (periodFilter === "today") return tx.date === todayISO;
        if (periodFilter === "week") return tx.date >= weekStart && tx.date <= todayISO;
        if (periodFilter === "month") return tx.date.startsWith(currentMonth);
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, periodFilter, todayISO, currentMonth]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const cat of EXPENSE_CATEGORIES) map.set(cat, 0);
    for (const tx of transactions) {
      if (tx.type === "expense" && tx.date.startsWith(currentMonth)) {
        map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount);
      }
    }
    return Array.from(map.entries())
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total);
  }, [transactions, currentMonth]);

  const monthlyChartData = useMemo(() => {
    const months: string[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    }
    return months.map((m) => {
      const exp = transactions
        .filter((tx) => tx.type === "expense" && tx.date.startsWith(m))
        .reduce((s, tx) => s + tx.amount, 0);
      const inc = transactions
        .filter((tx) => tx.type === "income" && tx.date.startsWith(m))
        .reduce((s, tx) => s + tx.amount, 0);
      return { label: m.slice(5), value: exp, secondaryValue: inc };
    });
  }, [transactions]);

  const handleSaveTx = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(txAmount);
    if (!txTitle.trim()) {
      setTxError("Please enter a title or description.");
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setTxError("Please enter a valid positive amount.");
      return;
    }
    setTxError("");

    if (editingId) {
      saveTransactions(
        transactions.map((tx) =>
          tx.id === editingId
            ? {
                ...tx,
                type: txType,
                amount: amt,
                title: txTitle.trim(),
                category: txCategory,
                date: txDate,
                note: txNote.trim(),
              }
            : tx
        )
      );
      setEditingId(null);
    } else {
      const newTx: Transaction = {
        id: `tx-${Date.now()}`,
        type: txType,
        amount: amt,
        title: txTitle.trim(),
        category: txCategory,
        date: txDate,
        note: txNote.trim(),
        createdAt: new Date().toISOString(),
      };
      saveTransactions([newTx, ...transactions]);
    }
    setTxAmount("");
    setTxTitle("");
    setTxNote("");
  };

  const handleExportCsv = () => {
    const headers = ["Date", "Type", "Category", "Title", "Amount", "Note"];
    const rows = transactions.map((tx) => [
      escapeCsvCell(tx.date),
      escapeCsvCell(tx.type),
      escapeCsvCell(tx.category),
      escapeCsvCell(tx.title),
      escapeCsvCell(tx.amount),
      escapeCsvCell(tx.note),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    downloadFile(`lifeos-finance-${todayISO}.csv`, csv, "text/csv;charset=utf-8");
  };

  const monthlyNetSave = Math.max(0, Number(calcMonthlyIncome || 0) - Number(calcMonthlySpend || 0));
  const monthsToGoal =
    monthlyNetSave > 0 ? Math.ceil(Number(calcTargetGoal || 0) / monthlyNetSave) : null;

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl">
          {(
            [
              { id: "overview", label: "Ledger & Totals" },
              { id: "analytics", label: "Budget & Analytics" },
              { id: "family", label: "Family Manager" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFinanceSubTab(tab.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                financeSubTab === tab.id
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          onClick={handleExportCsv}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>{t.exportCsv}</span>
        </button>
      </div>

      {/* Overspending Alert */}
      {isOverBudget && financeSubTab !== "family" && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-rose-900 dark:text-rose-200">
            <p className="font-semibold">Monthly Budget Exceeded</p>
            <p className="mt-0.5">
              You have spent {formatCurrency(monthSpend, settings.currency)}, which is{" "}
              {formatCurrency(Math.abs(remainingBudget), settings.currency)} above your{" "}
              {formatCurrency(settings.monthlyBudget, settings.currency)} monthly limit.
            </p>
          </div>
        </div>
      )}

      {/* 5 Automatic Summary Cards */}
      {financeSubTab !== "family" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.todayExpenses}</p>
            <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {formatCurrency(todaySpend, settings.currency)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
              7d: {formatCurrency(weekSpend, settings.currency)}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.monthlySpending}</p>
            <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {formatCurrency(monthSpend, settings.currency)}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.totalIncome}</p>
            <p className="text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
              {formatCurrency(totalIncome, settings.currency)}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.totalSavings}</p>
            <p
              className={`text-xl font-bold tabular-nums mt-1 ${
                totalSavings >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {formatCurrency(totalSavings, settings.currency)}
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.budgetRemaining}</p>
            <p
              className={`text-xl font-bold tabular-nums mt-1 ${
                isOverBudget ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-slate-100"
              }`}
            >
              {formatCurrency(remainingBudget, settings.currency)}
            </p>
          </div>
        </div>
      )}

      {/* 1. OVERVIEW & LEDGER */}
      {financeSubTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleSaveTx}
            className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 h-fit"
          >
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setTxType("expense");
                  setTxCategory("Food");
                }}
                className={`flex-1 py-2 rounded-lg text-xs font-medium ${
                  txType === "expense"
                    ? "bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                {t.addExpense}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTxType("income");
                  setTxCategory("Pocket Money");
                }}
                className={`flex-1 py-2 rounded-lg text-xs font-medium ${
                  txType === "income"
                    ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                {t.addIncome}
              </button>
            </div>

            {txError && <p className="text-xs text-rose-600 dark:text-rose-400">{txError}</p>}

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-xs text-slate-500 block mb-1">Amount ({settings.currency})</label>
                <input
                  type="number"
                  step="0.01"
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  placeholder="150"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">Category</label>
                <select
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value as Transaction["category"])}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                >
                  {(txType === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <input
              type="text"
              value={txTitle}
              onChange={(e) => setTxTitle(e.target.value)}
              placeholder={txType === "expense" ? "What did you spend on?" : "Source of income"}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
              />
              <input
                type="text"
                value={txNote}
                onChange={(e) => setTxNote(e.target.value)}
                placeholder="Note (optional)"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 min-h-[42px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
              >
                {editingId ? "Update Transaction" : txType === "expense" ? t.addExpense : t.addIncome}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setTxAmount("");
                    setTxTitle("");
                    setTxNote("");
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Spending & Income History
              </h2>
              <div className="flex items-center gap-1">
                {(["today", "week", "month", "all"] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPeriodFilter(p)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize ${
                      periodFilter === p
                        ? "bg-slate-900 dark:bg-indigo-600 text-white"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-1">
              {filteredTransactions.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  No transactions recorded for this period.
                </p>
              ) : (
                filteredTransactions.map((tx) => (
                  <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {tx.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {tx.category} · {formatDisplayDate(tx.date)}
                        {tx.note ? ` · ${tx.note}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-sm font-bold font-mono tabular-nums ${
                          tx.type === "income"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-slate-900 dark:text-slate-100"
                        }`}
                      >
                        {tx.type === "income" ? "+" : "-"}
                        {formatCurrency(tx.amount, settings.currency)}
                      </span>
                      <button
                        onClick={() => {
                          setEditingId(tx.id);
                          setTxType(tx.type);
                          setTxAmount(String(tx.amount));
                          setTxTitle(tx.title);
                          setTxCategory(tx.category);
                          setTxDate(tx.date);
                          setTxNote(tx.note);
                        }}
                        className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => saveTransactions(transactions.filter((x) => x.id !== tx.id))}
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

      {/* 2. ANALYTICS, BUDGET & SAVINGS CALCULATOR */}
      {financeSubTab === "analytics" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
                Monthly Expenses vs Income (Last 6 Months)
              </h3>
              <SimpleBarChart
                data={monthlyChartData}
                primaryLabel="Expenses"
                secondaryLabel="Income"
                formatValue={(v) => formatCurrency(v, settings.currency)}
              />
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
                Category Breakdown (This Month)
              </h3>
              <div className="space-y-3">
                {categoryBreakdown.map((item) => {
                  const pct = monthSpend > 0 ? Math.round((item.total / monthSpend) * 100) : 0;
                  return (
                    <div key={item.category}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-slate-800 dark:text-slate-200">{item.category}</span>
                        <span className="tabular-nums text-slate-500 dark:text-slate-400">
                          {formatCurrency(item.total, settings.currency)} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 dark:bg-indigo-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Monthly Budget Limit
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Set your target monthly spending limit to receive overspending alerts.
              </p>
              <input
                type="number"
                value={settings.monthlyBudget}
                onChange={(e) => updateSettings({ monthlyBudget: Math.max(0, Number(e.target.value)) })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-base font-mono tabular-nums"
              />
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Student Savings Calculator
              </h3>
              <div>
                <label className="text-xs text-slate-500 block mb-1">Monthly Income / Allowance</label>
                <input
                  type="number"
                  value={calcMonthlyIncome}
                  onChange={(e) => setCalcMonthlyIncome(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">Planned Monthly Spending</label>
                <input
                  type="number"
                  value={calcMonthlySpend}
                  onChange={(e) => setCalcMonthlySpend(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">Target Savings Goal (e.g. Laptop / Course)</label>
                <input
                  type="number"
                  value={calcTargetGoal}
                  onChange={(e) => setCalcTargetGoal(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm tabular-nums"
                />
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1 text-sm">
                <p className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Monthly Savings:</span>
                  <span className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(monthlyNetSave, settings.currency)} / mo
                  </span>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Yearly Projection:</span>
                  <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatCurrency(monthlyNetSave * 12, settings.currency)}
                  </span>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Time to Reach Goal:</span>
                  <span className="font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                    {monthsToGoal !== null ? `${monthsToGoal} months` : "Increase savings above ₹0"}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. FAMILY & HOUSEHOLD MANAGEMENT */}
      {financeSubTab === "family" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!famTitle.trim()) return;
              const item: FamilyItem = {
                id: `fam-${Date.now()}`,
                kind: famKind,
                title: famTitle.trim(),
                amount: famAmount ? Number(famAmount) : undefined,
                phone: famPhone.trim() || undefined,
                relation: famRelation.trim() || undefined,
                done: false,
                date: todayISO,
                note: famNote.trim() || undefined,
              };
              saveFamilyItems([item, ...familyItems]);
              setFamTitle("");
              setFamAmount("");
              setFamPhone("");
              setFamRelation("");
              setFamNote("");
            }}
            className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 h-fit"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Add Family & Household Item
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Stored separately from your personal student ledger.
              </p>
            </div>
            <select
              value={famKind}
              onChange={(e) => setFamKind(e.target.value as FamilyItemKind)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
            >
              <option value="grocery">Grocery List Item</option>
              <option value="shopping">Shopping List Item</option>
              <option value="expense">Family Expense</option>
              <option value="task">Household Task / Reminder</option>
              <option value="contact">Important Phone Number</option>
            </select>
            <input
              type="text"
              value={famTitle}
              onChange={(e) => setFamTitle(e.target.value)}
              placeholder={famKind === "contact" ? "Person or Service Name" : "Item / Task / Expense title"}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
            />
            {famKind === "contact" ? (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="tel"
                  value={famPhone}
                  onChange={(e) => setFamPhone(e.target.value)}
                  placeholder="Phone number"
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                />
                <input
                  type="text"
                  value={famRelation}
                  onChange={(e) => setFamRelation(e.target.value)}
                  placeholder="Relation / Role"
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
                />
              </div>
            ) : (
              <input
                type="number"
                value={famAmount}
                onChange={(e) => setFamAmount(e.target.value)}
                placeholder="Estimated or actual ₹ amount (optional)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm tabular-nums"
              />
            )}
            <input
              type="text"
              value={famNote}
              onChange={(e) => setFamNote(e.target.value)}
              placeholder="Note (optional)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm"
            />
            <button
              type="submit"
              className="w-full min-h-[42px] rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add to Family Section
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {(
              [
                { kind: "grocery", title: "Grocery & Kirana List" },
                { kind: "shopping", title: "Shopping List" },
                { kind: "expense", title: "Family Expenses" },
                { kind: "task", title: "Household Tasks & Family Reminders" },
                { kind: "contact", title: "Important Phone Numbers" },
              ] as const
            ).map((sec) => {
              const items = familyItems.filter((i) => i.kind === sec.kind);
              return (
                <div
                  key={sec.kind}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4"
                >
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 pb-2 border-b border-slate-100 dark:border-slate-800">
                    {sec.title} ({items.length})
                  </h3>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-1">
                    {items.length === 0 ? (
                      <p className="py-3 text-xs text-slate-500">No items added yet.</p>
                    ) : (
                      items.map((item) => (
                        <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {(sec.kind === "grocery" || sec.kind === "shopping" || sec.kind === "task") && (
                              <button
                                onClick={() =>
                                  saveFamilyItems(
                                    familyItems.map((x) =>
                                      x.id === item.id ? { ...x, done: !x.done } : x
                                    )
                                  )
                                }
                                className="text-slate-400 hover:text-emerald-600"
                              >
                                {item.done ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                ) : (
                                  <Circle className="w-4 h-4" />
                                )}
                              </button>
                            )}
                            {sec.kind === "contact" && <Phone className="w-4 h-4 text-indigo-500 shrink-0" />}
                            <div className="min-w-0">
                              <p
                                className={`text-sm font-medium truncate ${
                                  item.done ? "line-through text-slate-400" : "text-slate-900 dark:text-slate-100"
                                }`}
                              >
                                {item.title}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                {item.phone ? `${item.phone} · ${item.relation ?? ""}` : ""}
                                {item.note ? `${item.phone ? " · " : ""}${item.note}` : ""}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {item.amount !== undefined && (
                              <span className="text-xs font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                                {formatCurrency(item.amount, settings.currency)}
                              </span>
                            )}
                            <button
                              onClick={() => saveFamilyItems(familyItems.filter((x) => x.id !== item.id))}
                              className="p-1 text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
