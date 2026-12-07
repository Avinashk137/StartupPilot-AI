import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  PiggyBank,
  Save,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  CATEGORY_COLORS,
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
} from '../types/finance';
import {
  computeCategoryBreakdown,
  computeInsightsSnapshot,
  getAvailableMonths,
  getLatestActiveMonth,
} from '../utils/analytics';
import { formatCurrency, formatMonthLabel } from '../utils/format';
import { getThemeClasses } from '../utils/themeClasses';

export function BudgetPage() {
  const { expenses, incomes, budget, settings, updateBudget } = useFinance();
  const tc = getThemeClasses(settings.theme);
  const fmt = (v: number) => formatCurrency(v, settings.currency);

  const months = useMemo(() => getAvailableMonths(expenses, incomes), [expenses, incomes]);
  const defaultMonth = useMemo(() => getLatestActiveMonth(expenses, incomes), [expenses, incomes]);
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
  const activeMonth = months.includes(selectedMonth) ? selectedMonth : defaultMonth;

  // Draft budget inputs
  const [monthlyInput, setMonthlyInput] = useState(String(budget.monthlyBudget));
  const [categoryInputs, setCategoryInputs] = useState<Record<ExpenseCategory, string>>(() => {
    const map = {} as Record<ExpenseCategory, string>;
    EXPENSE_CATEGORIES.forEach((c) => {
      map[c] = String(budget.categoryBudgets[c] ?? 0);
    });
    return map;
  });
  const [formError, setFormError] = useState<string | null>(null);

  const snap = useMemo(
    () => computeInsightsSnapshot(expenses, incomes, budget, activeMonth),
    [expenses, incomes, budget, activeMonth]
  );

  const breakdown = useMemo(
    () => computeCategoryBreakdown(expenses, budget, activeMonth),
    [expenses, budget, activeMonth]
  );

  const allocatedSum = EXPENSE_CATEGORIES.reduce(
    (s, c) => s + (Number(categoryInputs[c]) || 0),
    0
  );

  const handleSaveBudgets = (e: React.FormEvent) => {
    e.preventDefault();
    const monthlyVal = Number(monthlyInput);
    if (!monthlyInput.trim() || Number.isNaN(monthlyVal) || monthlyVal <= 0) {
      setFormError('Monthly overall budget must be greater than 0.');
      return;
    }

    const nextCategoryBudgets = {} as Record<ExpenseCategory, number>;
    for (const cat of EXPENSE_CATEGORIES) {
      const val = Number(categoryInputs[cat]);
      if (Number.isNaN(val) || val < 0) {
        setFormError(`Budget for ${cat} must be 0 or greater.`);
        return;
      }
      nextCategoryBudgets[cat] = val;
    }

    setFormError(null);
    updateBudget({
      monthlyBudget: monthlyVal,
      categoryBudgets: nextCategoryBudgets,
    });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold">Smart Budget Planner</h2>
          <p className={`text-sm ${tc.mutedText}`}>
            Configure monthly &amp; category limits with live overspending alerts
          </p>
        </div>

        <div className="relative">
          <Calendar className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${tc.mutedText}`} />
          <select
            aria-label="Inspect budget for month"
            value={activeMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className={`pl-9 pr-4 py-2 rounded-xl text-sm font-medium outline-none cursor-pointer ${tc.input}`}
          >
            {months.map((m) => (
              <option key={m} value={m}>
                {formatMonthLabel(m)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Alert Banners */}
      {snap.overallBudgetExceeded && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/15 p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
          <div className="text-sm">
            <strong className="text-rose-500">Monthly Budget Exceeded!</strong>{' '}
            You spent <strong>{fmt(snap.currentExpenses)}</strong> against a monthly limit of{' '}
            <strong>{fmt(budget.monthlyBudget)}</strong> (over by{' '}
            <strong>{fmt(Math.abs(snap.overallBudgetRemaining))}</strong>).
          </div>
        </div>
      )}

      {snap.overBudgetCategories.length > 0 && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="text-sm">
            <strong className="text-amber-500">Category Overspending Detected:</strong>{' '}
            {snap.overBudgetCategories
              .map((c) => `${c.category} (over by ${fmt(Math.abs(c.remaining))})`)
              .join(' · ')}
          </div>
        </div>
      )}

      {/* Overall Monthly Progress Card */}
      <div className="rounded-2xl bg-gradient-to-br from-[#0B1E3D] to-[#132C59] text-white p-6 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
              <PiggyBank className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-300 font-semibold">
                {snap.currentMonthLabel} Overall Budget
              </p>
              <p className="font-display text-2xl font-extrabold mt-0.5 tabular-nums">
                {fmt(snap.currentExpenses)}{' '}
                <span className="text-sm font-medium text-slate-300">
                  / {fmt(budget.monthlyBudget)}
                </span>
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs text-slate-300">Remaining Budget</p>
            <p
              className={`font-display text-2xl font-extrabold tabular-nums ${
                snap.overallBudgetRemaining >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {fmt(snap.overallBudgetRemaining)}
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-2">
          <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                snap.overallBudgetExceeded
                  ? 'bg-rose-500'
                  : snap.overallBudgetUtilization >= 80
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
              }`}
              style={{ width: `${Math.min(100, snap.overallBudgetUtilization)}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-slate-300">
            <span>{snap.overallBudgetUtilization.toFixed(1)}% utilized</span>
            <span>
              {snap.overallBudgetExceeded
                ? 'Status: Over Limit'
                : 'Status: Within Budget'}
            </span>
          </div>
        </div>
      </div>

      {/* Split Grid: Category Progress Bars + Edit Budget Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Category Progress Bars */}
        <div className={`lg:col-span-7 rounded-2xl p-5 sm:p-6 space-y-5 ${tc.card}`}>
          <div>
            <h3 className="font-display font-bold text-lg">
              Category-wise Spending vs Budget
            </h3>
            <p className={`text-xs ${tc.mutedText}`}>
              Real-time progress bars for {snap.currentMonthLabel}
            </p>
          </div>

          <div className="space-y-4">
            {breakdown.map((item) => {
              const barColor = item.isOverBudget
                ? 'bg-rose-500'
                : item.utilization >= 80
                  ? 'bg-amber-500'
                  : 'bg-emerald-500';

              return (
                <div key={item.category} className={`rounded-xl p-4 ${tc.subCard}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: CATEGORY_COLORS[item.category] }}
                      />
                      <span className="font-semibold text-sm">{item.category}</span>
                      {item.isOverBudget ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-500">
                          <AlertTriangle className="w-3 h-3" />
                          Over by {fmt(Math.abs(item.remaining))}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500">
                          <CheckCircle2 className="w-3 h-3" />
                          {fmt(item.remaining)} left
                        </span>
                      )}
                    </div>

                    <div className="text-xs font-semibold tabular-nums">
                      <span>{fmt(item.amount)}</span>
                      <span className={tc.mutedText}> / {fmt(item.budget)}</span>
                    </div>
                  </div>

                  <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                      style={{ width: `${Math.min(100, item.utilization)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Configure Budgets Form */}
        <form
          onSubmit={handleSaveBudgets}
          noValidate
          className={`lg:col-span-5 rounded-2xl p-5 sm:p-6 space-y-5 h-fit ${tc.card}`}
        >
          <div>
            <h3 className="font-display font-bold text-lg">Configure Budgets</h3>
            <p className={`text-xs ${tc.mutedText}`}>
              Update your monthly total and category limits
            </p>
          </div>

          {formError && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold p-3">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="overall-budget" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
              Overall Monthly Budget ({settings.currency})
            </label>
            <input
              id="overall-budget"
              type="number"
              min="1"
              value={monthlyInput}
              onChange={(e) => setMonthlyInput(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold outline-none ${tc.input}`}
            />
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs">
              <span className={`font-semibold ${tc.labelText}`}>Category Allocations</span>
              <span className={tc.mutedText}>Sum: {fmt(allocatedSum)}</span>
            </div>

            {EXPENSE_CATEGORIES.map((cat) => (
              <div key={cat} className="flex items-center justify-between gap-3">
                <label
                  htmlFor={`cat-budget-${cat}`}
                  className="text-sm font-medium flex items-center gap-2 min-w-[110px]"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                  />
                  {cat}
                </label>
                <input
                  id={`cat-budget-${cat}`}
                  type="number"
                  min="0"
                  value={categoryInputs[cat]}
                  onChange={(e) =>
                    setCategoryInputs((prev) => ({
                      ...prev,
                      [cat]: e.target.value,
                    }))
                  }
                  className={`w-36 px-3 py-2 rounded-xl text-sm text-right tabular-nums outline-none ${tc.input}`}
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-md transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save Budget Plan
          </button>
        </form>
      </div>
    </div>
  );
}
