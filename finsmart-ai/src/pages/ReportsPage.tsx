import { useMemo, useState } from 'react';
import {
  Calendar,
  Download,
  FileSpreadsheet,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import { CATEGORY_COLORS } from '../types/finance';
import {
  computeCategoryBreakdown,
  computeMonthlySummaries,
  getAvailableMonths,
} from '../utils/analytics';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDateDisplay,
  formatMonthLabel,
  getMonthKey,
} from '../utils/format';
import { getThemeClasses } from '../utils/themeClasses';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function ReportsPage() {
  const { expenses, incomes, budget, settings, notify } = useFinance();
  const tc = getThemeClasses(settings.theme);
  const fmt = (v: number) => formatCurrency(v, settings.currency);

  const months = useMemo(() => getAvailableMonths(expenses, incomes), [expenses, incomes]);
  const [monthFilter, setMonthFilter] = useState<string>('ALL');

  const filteredExpenses = useMemo(
    () =>
      monthFilter === 'ALL'
        ? expenses
        : expenses.filter((e) => getMonthKey(e.date) === monthFilter),
    [expenses, monthFilter]
  );

  const filteredIncomes = useMemo(
    () =>
      monthFilter === 'ALL'
        ? incomes
        : incomes.filter((i) => getMonthKey(i.date) === monthFilter),
    [incomes, monthFilter]
  );

  const totalIncome = useMemo(
    () => filteredIncomes.reduce((s, i) => s + i.amount, 0),
    [filteredIncomes]
  );

  const totalExpenses = useMemo(
    () => filteredExpenses.reduce((s, e) => s + e.amount, 0),
    [filteredExpenses]
  );

  const netProfit = totalIncome - totalExpenses;

  const categoryAnalysis = useMemo(
    () => computeCategoryBreakdown(expenses, budget, monthFilter),
    [expenses, budget, monthFilter]
  );

  const monthlyTable = useMemo(() => {
    const all = computeMonthlySummaries(expenses, incomes);
    if (monthFilter === 'ALL') return [...all].reverse();
    return all.filter((m) => m.monthKey === monthFilter);
  }, [expenses, incomes, monthFilter]);

  const handleDownloadCSV = () => {
    const periodLabel = monthFilter === 'ALL' ? 'All_Months' : monthFilter;
    const rows: Array<Array<string | number>> = [
      ['FinSmart AI Financial Report'],
      ['Business / User', `${settings.profile.businessName} (${settings.profile.name})`],
      ['Period', monthFilter === 'ALL' ? 'All Months' : formatMonthLabel(monthFilter)],
      ['Currency', settings.currency],
      [],
      ['SUMMARY'],
      ['Total Income', totalIncome],
      ['Total Expenses', totalExpenses],
      ['Net Profit', netProfit],
      [],
      ['EXPENSE CATEGORY ANALYSIS'],
      ['Category', 'Amount Spent', 'Share (%)', 'Allocated Budget'],
      ...categoryAnalysis.map((c) => [
        c.category,
        c.amount,
        `${c.percentage.toFixed(1)}%`,
        c.budget,
      ]),
      [],
      ['TRANSACTIONS'],
      ['Type', 'Date', 'Title / Source', 'Category', 'Description', 'Amount'],
      ...filteredIncomes.map((i) => [
        'Income',
        i.date,
        i.source,
        i.category,
        i.description,
        i.amount,
      ]),
      ...filteredExpenses.map((e) => [
        'Expense',
        e.date,
        e.description,
        e.category,
        e.description,
        -e.amount,
      ]),
    ];

    const csv = rows.map((r) => r.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `FinSmart_AI_Report_${periodLabel}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify(`Downloaded FinSmart_AI_Report_${periodLabel}.csv`);
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header + Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold">Financial Reports</h2>
          <p className={`text-sm ${tc.mutedText}`}>
            Monthly profit &amp; loss statements, category analysis, and CSV exports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Calendar className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${tc.mutedText}`} />
            <select
              aria-label="Filter report month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className={`pl-9 pr-4 py-2.5 rounded-xl text-sm font-medium outline-none cursor-pointer ${tc.input}`}
            >
              <option value="ALL">All Months</option>
              {months.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleDownloadCSV}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-sm transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download CSV Report
          </button>
        </div>
      </div>

      {/* Report Summary KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className={`rounded-2xl p-5 ${tc.card}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold uppercase tracking-wider ${tc.mutedText}`}>
              Total Income
            </span>
            <TrendingUp className="w-4.5 h-4.5 text-emerald-500" />
          </div>
          <p className="font-display text-2xl font-extrabold text-emerald-500 mt-2 tabular-nums">
            {fmt(totalIncome)}
          </p>
          <p className={`text-xs mt-1 ${tc.mutedText}`}>
            {filteredIncomes.length} income entries
          </p>
        </div>

        <div className={`rounded-2xl p-5 ${tc.card}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold uppercase tracking-wider ${tc.mutedText}`}>
              Total Expenses
            </span>
            <TrendingDown className="w-4.5 h-4.5 text-rose-500" />
          </div>
          <p className="font-display text-2xl font-extrabold text-rose-500 mt-2 tabular-nums">
            {fmt(totalExpenses)}
          </p>
          <p className={`text-xs mt-1 ${tc.mutedText}`}>
            {filteredExpenses.length} expense entries
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#0B1E3D] to-[#143366] text-white p-5 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Net Profit
            </span>
            <Wallet className="w-4.5 h-4.5 text-emerald-400" />
          </div>
          <p
            className={`font-display text-2xl font-extrabold mt-2 tabular-nums ${
              netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {fmt(netProfit)}
          </p>
          <p className="text-xs text-slate-300 mt-1">
            Margin:{' '}
            {totalIncome > 0 ? ((netProfit / totalIncome) * 100).toFixed(1) : '0.0'}%
          </p>
        </div>
      </div>

      {/* Category Analysis Chart + Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`lg:col-span-6 rounded-2xl p-5 sm:p-6 ${tc.card}`}>
          <div className="flex items-center gap-2 mb-4">
            <FileSpreadsheet className="w-5 h-5 text-emerald-500" />
            <h3 className="font-display font-bold text-lg">Expense Category Analysis</h3>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryAnalysis}>
                <CartesianGrid strokeDasharray="3 3" stroke={tc.chartGrid} vertical={false} />
                <XAxis
                  dataKey="category"
                  tick={{ fill: tc.chartAxis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v: number) => formatCompactCurrency(v, settings.currency)}
                  tick={{ fill: tc.chartAxis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={60}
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
                <Bar dataKey="amount" name="Spend" radius={[6, 6, 0, 0]}>
                  {categoryAnalysis.map((c) => (
                    <Cell key={c.category} fill={CATEGORY_COLORS[c.category]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`lg:col-span-6 rounded-2xl overflow-hidden ${tc.card}`}>
          <div className="p-5 border-b border-slate-200/70 dark:border-slate-800">
            <h3 className="font-display font-bold text-lg">Category Share Breakdown</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`text-xs uppercase tracking-wider ${tc.tableHeader}`}>
                  <th className="py-3 px-5 font-semibold">Category</th>
                  <th className="py-3 px-5 font-semibold text-right">Spent</th>
                  <th className="py-3 px-5 font-semibold text-right">Share</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {categoryAnalysis.map((cat) => (
                  <tr key={cat.category} className={tc.tableRow}>
                    <td className="py-3 px-5 font-medium flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: CATEGORY_COLORS[cat.category] }}
                      />
                      {cat.category}
                    </td>
                    <td className="py-3 px-5 text-right font-semibold tabular-nums">
                      {fmt(cat.amount)}
                    </td>
                    <td className={`py-3 px-5 text-right tabular-nums ${tc.mutedText}`}>
                      {cat.percentage.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Monthly Statement Table */}
      <div className={`rounded-2xl overflow-hidden ${tc.card}`}>
        <div className="p-5 border-b border-slate-200/70 dark:border-slate-800">
          <h3 className="font-display font-bold text-lg">Monthly Financial Statements</h3>
          <p className={`text-xs ${tc.mutedText}`}>
            Generated on {formatDateDisplay(new Date().toISOString().slice(0, 10))}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={`text-xs uppercase tracking-wider ${tc.tableHeader}`}>
                <th className="py-3.5 px-5 font-semibold">Month</th>
                <th className="py-3.5 px-5 font-semibold text-right">Total Income</th>
                <th className="py-3.5 px-5 font-semibold text-right">Total Expenses</th>
                <th className="py-3.5 px-5 font-semibold text-right">Net Profit</th>
                <th className="py-3.5 px-5 font-semibold text-right">Savings Rate</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {monthlyTable.map((m) => (
                <tr key={m.monthKey} className={tc.tableRow}>
                  <td className="py-3.5 px-5 font-semibold">{m.label}</td>
                  <td className="py-3.5 px-5 text-right text-emerald-500 font-semibold tabular-nums">
                    {fmt(m.income)}
                  </td>
                  <td className="py-3.5 px-5 text-right text-rose-500 font-semibold tabular-nums">
                    {fmt(m.expenses)}
                  </td>
                  <td
                    className={`py-3.5 px-5 text-right font-bold tabular-nums ${
                      m.netProfit >= 0 ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {fmt(m.netProfit)}
                  </td>
                  <td className="py-3.5 px-5 text-right tabular-nums">
                    {m.savingsRate.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
