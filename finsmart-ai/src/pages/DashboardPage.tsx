import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  PiggyBank,
  Plus,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import { CATEGORY_COLORS, type NavSection } from '../types/finance';
import {
  computeCategoryBreakdown,
  computeInsightsSnapshot,
  computeMonthlySummaries,
  getAvailableMonths,
  getLatestActiveMonth,
  getRecentTransactions,
} from '../utils/analytics';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDateDisplay,
  formatMonthLabel,
} from '../utils/format';
import { getThemeClasses } from '../utils/themeClasses';

interface DashboardPageProps {
  onNavigate: (section: NavSection) => void;
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { expenses, incomes, budget, settings } = useFinance();
  const tc = getThemeClasses(settings.theme);
  const fmt = (v: number) => formatCurrency(v, settings.currency);

  const months = useMemo(() => getAvailableMonths(expenses, incomes), [expenses, incomes]);
  const defaultMonth = useMemo(() => getLatestActiveMonth(expenses, incomes), [expenses, incomes]);
  const [selectedMonth, setSelectedMonth] = useState<string>(defaultMonth);

  const activeMonth = months.includes(selectedMonth) ? selectedMonth : defaultMonth;

  const snap = useMemo(
    () => computeInsightsSnapshot(expenses, incomes, budget, activeMonth),
    [expenses, incomes, budget, activeMonth]
  );

  const monthlySummaries = useMemo(
    () => computeMonthlySummaries(expenses, incomes),
    [expenses, incomes]
  );

  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(expenses, budget, activeMonth).filter((c) => c.amount > 0),
    [expenses, budget, activeMonth]
  );

  const recentTx = useMemo(
    () => getRecentTransactions(expenses, incomes, 7),
    [expenses, incomes]
  );

  const savingsRate =
    snap.currentIncome > 0 ? (snap.currentNetProfit / snap.currentIncome) * 100 : 0;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className={`text-sm ${tc.mutedText}`}>
            Welcome back, <strong className={tc.isDark ? 'text-white' : 'text-slate-900'}>{settings.profile.name}</strong> ·{' '}
            {settings.profile.businessName}
          </p>
          <h2 className="font-display text-2xl font-extrabold tracking-tight mt-0.5">
            Financial Command Center
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Calendar className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${tc.mutedText}`} />
            <select
              aria-label="Filter dashboard month"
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

          <button
            type="button"
            onClick={() => onNavigate('expenses')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Expense
          </button>

          <button
            type="button"
            onClick={() => onNavigate('income')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Income
          </button>
        </div>
      </div>

      {/* Budget Alert Banner if Over Budget */}
      {(snap.overallBudgetExceeded || snap.overBudgetCategories.length > 0) && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5 sm:mt-0" />
            <div className="text-sm">
              <span className="font-bold text-rose-500">Budget Alert ({snap.currentMonthLabel}): </span>
              <span className={tc.isDark ? 'text-rose-200' : 'text-rose-800'}>
                {snap.overallBudgetExceeded
                  ? `Overall spending exceeded monthly budget by ${fmt(Math.abs(snap.overallBudgetRemaining))}. `
                  : ''}
                {snap.overBudgetCategories.length > 0
                  ? `${snap.overBudgetCategories.map((c) => c.category).join(', ')} exceeded category limits.`
                  : ''}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('budget')}
            className="text-xs font-bold px-3 py-1.5 rounded-lg bg-rose-500 text-white hover:bg-rose-600 shrink-0 cursor-pointer"
          >
            Inspect Budgets
          </button>
        </div>
      )}

      {/* 4 Gradient / KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Total Income */}
        <div className="rounded-2xl bg-gradient-to-br from-[#0B1E3D] to-[#123266] text-white p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Total Income
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
              <TrendingUp className="w-4.5 h-4.5 text-emerald-400" />
            </div>
          </div>
          <p className="font-display text-2xl sm:text-3xl font-extrabold text-emerald-400 mt-3 tabular-nums">
            {fmt(snap.currentIncome)}
          </p>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-300">
            {snap.incomeGrowthPct !== null ? (
              <>
                <span
                  className={`inline-flex items-center font-semibold ${
                    snap.incomeGrowthPct >= 0 ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {snap.incomeGrowthPct >= 0 ? (
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  )}
                  {Math.abs(snap.incomeGrowthPct).toFixed(1)}%
                </span>
                <span>vs previous month</span>
              </>
            ) : (
              <span>Active month: {snap.currentMonthLabel}</span>
            )}
          </div>
        </div>

        {/* Total Expenses */}
        <div className={`rounded-2xl p-5 ${tc.card}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold uppercase tracking-wider ${tc.mutedText}`}>
              Total Expenses
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/25 flex items-center justify-center">
              <TrendingDown className="w-4.5 h-4.5 text-rose-500" />
            </div>
          </div>
          <p className="font-display text-2xl sm:text-3xl font-extrabold text-rose-500 mt-3 tabular-nums">
            {fmt(snap.currentExpenses)}
          </p>
          <div className={`mt-2.5 flex items-center gap-1.5 text-xs ${tc.mutedText}`}>
            {snap.expenseTrendPct !== null ? (
              <>
                <span
                  className={`inline-flex items-center font-semibold ${
                    snap.expenseTrendPct <= 0 ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                >
                  {snap.expenseTrendPct >= 0 ? (
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  )}
                  {Math.abs(snap.expenseTrendPct).toFixed(1)}%
                </span>
                <span>vs previous month</span>
              </>
            ) : (
              <span>Across {categoryBreakdown.length} categories</span>
            )}
          </div>
        </div>

        {/* Net Profit */}
        <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-100">
              Net Profit
            </span>
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <Wallet className="w-4.5 h-4.5 text-white" />
            </div>
          </div>
          <p className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-3 tabular-nums">
            {fmt(snap.currentNetProfit)}
          </p>
          <div className="mt-2.5 flex items-center justify-between text-xs text-emerald-100">
            <span>Profit / Savings Margin</span>
            <span className="font-bold px-2 py-0.5 rounded-full bg-white/15">
              {savingsRate.toFixed(1)}%
            </span>
          </div>
        </div>

        {/* Remaining Budget */}
        <div className={`rounded-2xl p-5 ${tc.card}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold uppercase tracking-wider ${tc.mutedText}`}>
              Remaining Budget
            </span>
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
                snap.overallBudgetRemaining >= 0
                  ? 'bg-emerald-500/15 border-emerald-500/25 text-emerald-500'
                  : 'bg-rose-500/15 border-rose-500/25 text-rose-500'
              }`}
            >
              <PiggyBank className="w-4.5 h-4.5" />
            </div>
          </div>
          <p
            className={`font-display text-2xl sm:text-3xl font-extrabold mt-3 tabular-nums ${
              snap.overallBudgetRemaining >= 0 ? 'text-emerald-500' : 'text-rose-500'
            }`}
          >
            {fmt(snap.overallBudgetRemaining)}
          </p>
          <div className="mt-3 space-y-1">
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700/60 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  snap.overallBudgetExceeded
                    ? 'bg-rose-500'
                    : snap.overallBudgetUtilization > 80
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, snap.overallBudgetUtilization)}%` }}
              />
            </div>
            <div className={`flex justify-between text-[11px] ${tc.mutedText}`}>
              <span>{snap.overallBudgetUtilization.toFixed(0)}% used</span>
              <span>Limit: {fmt(budget.monthlyBudget)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Income vs Expense Bar Chart */}
        <div className={`lg:col-span-7 rounded-2xl p-5 sm:p-6 ${tc.card}`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-bold text-base sm:text-lg">
                Monthly Income vs Expenses
              </h3>
              <p className={`text-xs ${tc.mutedText}`}>
                Track cash inflow vs outflow trends across months
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-emerald-500 hover:text-emerald-400 cursor-pointer"
            >
              View Reports →
            </button>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySummaries} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke={tc.chartGrid} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: tc.chartAxis, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(val: number) => formatCompactCurrency(val, settings.currency)}
                  tick={{ fill: tc.chartAxis, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={65}
                />
                <Tooltip
                  formatter={(value: number) => fmt(value)}
                  contentStyle={{
                    backgroundColor: tc.tooltipBg,
                    borderColor: tc.tooltipBorder,
                    borderRadius: '12px',
                    color: tc.tooltipText,
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="income" name="Income" fill="#10B981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#EF4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Category Pie Chart */}
        <div className={`lg:col-span-5 rounded-2xl p-5 sm:p-6 ${tc.card}`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-bold text-base sm:text-lg">
                Expense Category Breakdown
              </h3>
              <p className={`text-xs ${tc.mutedText}`}>{snap.currentMonthLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="text-xs font-semibold text-emerald-500 hover:text-emerald-400 cursor-pointer"
            >
              Manage →
            </button>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="h-72 flex flex-col items-center justify-center text-center">
              <p className={`text-sm ${tc.mutedText}`}>No expenses recorded for {snap.currentMonthLabel}.</p>
              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                className="mt-3 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-semibold cursor-pointer"
              >
                Add First Expense
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={84}
                      paddingAngle={3}
                    >
                      {categoryBreakdown.map((entry) => (
                        <Cell
                          key={entry.category}
                          fill={CATEGORY_COLORS[entry.category]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => fmt(value)}
                      contentStyle={{
                        backgroundColor: tc.tooltipBg,
                        borderColor: tc.tooltipBorder,
                        borderRadius: '12px',
                        color: tc.tooltipText,
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                {categoryBreakdown.map((item) => (
                  <div key={item.category} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: CATEGORY_COLORS[item.category] }}
                      />
                      <span className="font-medium">{item.category}</span>
                    </div>
                    <div className="text-right shrink-0 ml-2 tabular-nums">
                      <span className="font-semibold">{fmt(item.amount)}</span>
                      <span className={`ml-1.5 ${tc.mutedText}`}>
                        ({item.percentage.toFixed(0)}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Recent Transactions + Monthly Financial Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Transactions */}
        <div className={`lg:col-span-7 rounded-2xl p-5 sm:p-6 ${tc.card}`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-bold text-base sm:text-lg">
                Recent Transactions
              </h3>
              <p className={`text-xs ${tc.mutedText}`}>
                Latest recorded income and expense entries
              </p>
            </div>
            <div className="flex gap-3 text-xs font-semibold">
              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                className="text-rose-500 hover:underline cursor-pointer"
              >
                All Expenses
              </button>
              <button
                type="button"
                onClick={() => onNavigate('income')}
                className="text-emerald-500 hover:underline cursor-pointer"
              >
                All Income
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-200/60 dark:divide-slate-800/70">
            {recentTx.map((tx) => (
              <div
                key={tx.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      tx.type === 'income'
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-rose-500/15 text-rose-500'
                    }`}
                  >
                    {tx.type === 'income' ? (
                      <ArrowUpRight className="w-4 h-4" />
                    ) : (
                      <ArrowDownRight className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{tx.title}</p>
                    <p className={`text-xs truncate ${tc.mutedText}`}>
                      {tx.category} · {formatDateDisplay(tx.date)}
                    </p>
                  </div>
                </div>

                <span
                  className={`text-sm font-bold tabular-nums shrink-0 ${
                    tx.type === 'income' ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                >
                  {tx.type === 'income' ? '+' : '-'}
                  {fmt(tx.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Monthly Financial Overview */}
        <div className={`lg:col-span-5 rounded-2xl p-5 sm:p-6 flex flex-col justify-between ${tc.card}`}>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-base sm:text-lg">
                  Monthly Financial Overview
                </h3>
                <p className={`text-xs ${tc.mutedText}`}>{snap.currentMonthLabel} Health Check</p>
              </div>
              <Sparkles className="w-5 h-5 text-emerald-500" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className={`rounded-xl p-3.5 ${tc.subCard}`}>
                <p className={`text-xs ${tc.mutedText}`}>Savings Rate</p>
                <p
                  className={`font-display text-xl font-bold mt-1 tabular-nums ${
                    savingsRate >= 20 ? 'text-emerald-500' : 'text-amber-500'
                  }`}
                >
                  {savingsRate.toFixed(1)}%
                </p>
              </div>

              <div className={`rounded-xl p-3.5 ${tc.subCard}`}>
                <p className={`text-xs ${tc.mutedText}`}>Top Expense</p>
                <p className="font-display text-base font-bold mt-1 truncate">
                  {snap.highestCategory ? snap.highestCategory.category : '—'}
                </p>
                <p className="text-xs text-rose-500 font-semibold tabular-nums">
                  {snap.highestCategory ? fmt(snap.highestCategory.amount) : fmt(0)}
                </p>
              </div>

              <div className={`rounded-xl p-3.5 ${tc.subCard}`}>
                <p className={`text-xs ${tc.mutedText}`}>Active Alerts</p>
                <p
                  className={`font-display text-xl font-bold mt-1 ${
                    snap.overBudgetCategories.length > 0 ? 'text-rose-500' : 'text-emerald-500'
                  }`}
                >
                  {snap.overBudgetCategories.length}
                </p>
                <p className={`text-[11px] ${tc.mutedText}`}>Over-budget categories</p>
              </div>

              <div className={`rounded-xl p-3.5 ${tc.subCard}`}>
                <p className={`text-xs ${tc.mutedText}`}>AI Est. Savings</p>
                <p className="font-display text-xl font-bold text-emerald-500 mt-1 tabular-nums">
                  {fmt(snap.potentialMonthlySavings)}
                </p>
                <p className={`text-[11px] ${tc.mutedText}`}>15% discretionary trim</p>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-200/60 dark:border-slate-800/70 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('insights')}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#0B1730] hover:bg-[#13264D] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Explore AI Insights
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
            >
              Ask FinSmart AI
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
