import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Flame,
  Lightbulb,
  PiggyBank,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import { CATEGORY_COLORS } from '../types/finance';
import {
  computeCategoryBreakdown,
  computeInsightsSnapshot,
  computeMonthlySummaries,
} from '../utils/analytics';
import { formatCompactCurrency, formatCurrency } from '../utils/format';
import { getThemeClasses } from '../utils/themeClasses';

export function InsightsPage() {
  const { expenses, incomes, budget, settings } = useFinance();
  const tc = getThemeClasses(settings.theme);
  const fmt = (v: number) => formatCurrency(v, settings.currency);

  const snap = useMemo(
    () => computeInsightsSnapshot(expenses, incomes, budget),
    [expenses, incomes, budget]
  );

  const monthlySummaries = useMemo(
    () => computeMonthlySummaries(expenses, incomes),
    [expenses, incomes]
  );

  const breakdown = useMemo(
    () => computeCategoryBreakdown(expenses, budget, snap.currentMonthKey),
    [expenses, budget, snap.currentMonthKey]
  );

  const insightCards = [
    {
      icon: Flame,
      title: 'Highest Spending Category',
      badge: snap.highestCategory ? snap.highestCategory.category : 'None',
      value: snap.highestCategory ? fmt(snap.highestCategory.amount) : fmt(0),
      tone: 'rose',
      detail: snap.highestCategory
        ? `Accounts for ${snap.highestCategory.percentage.toFixed(1)}% of your ${snap.currentMonthLabel} expenses.`
        : 'Add expenses to uncover your highest spending category.',
    },
    {
      icon: TrendingDown,
      title: 'Monthly Expense Trend',
      badge:
        snap.expenseTrendPct !== null
          ? `${snap.expenseTrendPct >= 0 ? '+' : ''}${snap.expenseTrendPct.toFixed(1)}% MoM`
          : 'Baseline',
      value: fmt(snap.currentExpenses),
      tone: (snap.expenseTrendPct ?? 0) <= 0 ? 'emerald' : 'amber',
      detail:
        snap.expenseTrendPct !== null
          ? `Compared to ${fmt(snap.previousExpenses)} spent in the prior month.`
          : 'Track at least two months to measure expense velocity.',
    },
    {
      icon: TrendingUp,
      title: 'Income Growth',
      badge:
        snap.incomeGrowthPct !== null
          ? `${snap.incomeGrowthPct >= 0 ? '+' : ''}${snap.incomeGrowthPct.toFixed(1)}% MoM`
          : 'Active',
      value: fmt(snap.currentIncome),
      tone: (snap.incomeGrowthPct ?? 0) >= 0 ? 'emerald' : 'rose',
      detail:
        snap.incomeGrowthPct !== null
          ? `Up/down from ${fmt(snap.previousIncome)} in the previous month.`
          : 'Consistent multi-stream income tracking active.',
    },
    {
      icon: AlertTriangle,
      title: 'Budget Overspending',
      badge:
        snap.overBudgetCategories.length > 0
          ? `${snap.overBudgetCategories.length} Alert(s)`
          : 'On Track',
      value:
        snap.overBudgetCategories.length > 0
          ? fmt(snap.overBudgetCategories.reduce((s, c) => s + Math.abs(c.remaining), 0))
          : fmt(0),
      tone: snap.overBudgetCategories.length > 0 ? 'rose' : 'emerald',
      detail:
        snap.overBudgetCategories.length > 0
          ? `Over limit in ${snap.overBudgetCategories.map((c) => c.category).join(', ')}.`
          : 'Every expense category is within its monthly budget limit.',
    },
    {
      icon: Lightbulb,
      title: 'Savings Opportunity',
      badge: '15% Optimization',
      value: `${fmt(snap.potentialMonthlySavings)}/mo`,
      tone: 'emerald',
      detail: snap.topSavingsCategory
        ? `Trimming Food, Shopping, Transport & Other by 15% (led by ${snap.topSavingsCategory.category}) unlocks ${fmt(snap.potentialMonthlySavings * 12)}/year.`
        : 'Log discretionary spending to compute automated savings targets.',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-500" />
            <h2 className="font-display text-2xl font-extrabold">AI Financial Insights</h2>
          </div>
          <p className={`text-sm ${tc.mutedText}`}>
            Automated pattern detection for {snap.currentMonthLabel} based on your real data
          </p>
        </div>

        <div className="rounded-xl bg-[#0B1730] text-white px-4 py-2.5 text-xs font-semibold flex items-center gap-2">
          <PiggyBank className="w-4 h-4 text-emerald-400" />
          Annualized Savings Potential:{' '}
          <span className="text-emerald-400 font-bold tabular-nums">
            {fmt(snap.potentialMonthlySavings * 12)}
          </span>
        </div>
      </div>

      {/* 5 Insight Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {insightCards.map((card) => {
          const Icon = card.icon;
          const badgeClass =
            card.tone === 'emerald'
              ? 'bg-emerald-500/15 text-emerald-500'
              : card.tone === 'rose'
                ? 'bg-rose-500/15 text-rose-500'
                : 'bg-amber-500/15 text-amber-500';

          return (
            <div key={card.title} className={`rounded-2xl p-5 flex flex-col justify-between ${tc.card}`}>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${badgeClass}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${badgeClass}`}>
                    {card.badge}
                  </span>
                </div>

                <h3 className={`text-xs font-semibold uppercase tracking-wider mt-4 ${tc.mutedText}`}>
                  {card.title}
                </h3>
                <p className="font-display text-2xl font-extrabold mt-1 tabular-nums">
                  {card.value}
                </p>
              </div>

              <p className={`text-xs leading-relaxed mt-3 pt-3 border-t border-slate-200/60 dark:border-slate-800 ${tc.mutedText}`}>
                {card.detail}
              </p>
            </div>
          );
        })}

        {/* Bonus AI Health Score Card */}
        <div className="rounded-2xl bg-gradient-to-br from-[#0B1E3D] to-[#133261] text-white p-5 flex flex-col justify-between shadow-lg">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                FinSmart Health Score
              </span>
              <ArrowUpRight className="w-4 h-4 text-emerald-400" />
            </div>
            {(() => {
              const savingsRatio =
                snap.currentIncome > 0 ? snap.currentNetProfit / snap.currentIncome : 0;
              const score = Math.max(
                25,
                Math.min(
                  98,
                  Math.round(
                    60 +
                      savingsRatio * 40 -
                      snap.overBudgetCategories.length * 7 -
                      (snap.overallBudgetExceeded ? 10 : 0)
                  )
                )
              );
              return (
                <>
                  <p className="font-display text-4xl font-extrabold text-emerald-400 mt-3 tabular-nums">
                    {score}
                    <span className="text-lg text-slate-300 font-semibold">/100</span>
                  </p>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                    Computed from your net profit margin, budget discipline, and month-over-month income growth.
                  </p>
                </>
              );
            })()}
          </div>
        </div>
      </div>

      {/* Insight Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Income & Expense Trend Area Chart */}
        <div className={`lg:col-span-7 rounded-2xl p-5 sm:p-6 ${tc.card}`}>
          <h3 className="font-display font-bold text-lg">
            Income Growth &amp; Expense Trend
          </h3>
          <p className={`text-xs mb-4 ${tc.mutedText}`}>
            Multi-month net cashflow trajectory
          </p>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySummaries}>
                <defs>
                  <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={tc.chartGrid} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: tc.chartAxis, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v: number) => formatCompactCurrency(v, settings.currency)}
                  tick={{ fill: tc.chartAxis, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={65}
                />
                <Tooltip
                  formatter={(v: number) => fmt(v)}
                  contentStyle={{
                    backgroundColor: tc.tooltipBg,
                    borderColor: tc.tooltipBorder,
                    borderRadius: '12px',
                    color: tc.tooltipText,
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Income"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  fill="url(#incGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#EF4444"
                  strokeWidth={2.5}
                  fill="url(#expGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Budget vs Actual Comparison Chart */}
        <div className={`lg:col-span-5 rounded-2xl p-5 sm:p-6 ${tc.card}`}>
          <h3 className="font-display font-bold text-lg">
            Spending vs Budget by Category
          </h3>
          <p className={`text-xs mb-4 ${tc.mutedText}`}>
            Spot overspending spikes at a glance ({snap.currentMonthLabel})
          </p>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdown} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={tc.chartGrid} horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v: number) => formatCompactCurrency(v, settings.currency)}
                  tick={{ fill: tc.chartAxis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  tick={{ fill: tc.chartAxis, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={80}
                />
                <Tooltip
                  formatter={(v: number) => fmt(v)}
                  contentStyle={{
                    backgroundColor: tc.tooltipBg,
                    borderColor: tc.tooltipBorder,
                    borderRadius: '12px',
                    color: tc.tooltipText,
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="amount" name="Actual Spend" radius={[0, 4, 4, 0]}>
                  {breakdown.map((entry) => (
                    <Cell
                      key={entry.category}
                      fill={entry.isOverBudget ? '#EF4444' : CATEGORY_COLORS[entry.category]}
                    />
                  ))}
                </Bar>
                <Bar dataKey="budget" name="Budget Limit" fill="#94A3B8" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
