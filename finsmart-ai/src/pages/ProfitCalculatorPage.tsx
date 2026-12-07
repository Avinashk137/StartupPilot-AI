import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Calculator,
  Sparkles,
  Trash2,
  TrendingUp,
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
import { computeInsightsSnapshot } from '../utils/analytics';
import { formatCompactCurrency, formatCurrency, formatDateDisplay } from '../utils/format';
import { getThemeClasses } from '../utils/themeClasses';

export function ProfitCalculatorPage() {
  const { expenses, incomes, budget, scenarios, settings, addScenario, deleteScenario } =
    useFinance();
  const tc = getThemeClasses(settings.theme);
  const fmt = (v: number) => formatCurrency(v, settings.currency);

  const [scenarioName, setScenarioName] = useState('Monthly Business Projection');
  const [revenue, setRevenue] = useState('150000');
  const [cogs, setCogs] = useState('35000');
  const [operatingExpenses, setOperatingExpenses] = useState('42000');
  const [otherExpenses, setOtherExpenses] = useState('8000');
  const [error, setError] = useState<string | null>(null);

  const parsed = useMemo(() => {
    const rev = Math.max(0, Number(revenue) || 0);
    const c = Math.max(0, Number(cogs) || 0);
    const op = Math.max(0, Number(operatingExpenses) || 0);
    const oth = Math.max(0, Number(otherExpenses) || 0);

    // Exact required formulas
    const grossProfit = rev - c;
    const netProfit = rev - c - op - oth;
    const profitMargin = rev > 0 ? (netProfit / rev) * 100 : 0;

    return { rev, c, op, oth, grossProfit, netProfit, profitMargin };
  }, [revenue, cogs, operatingExpenses, otherExpenses]);

  const chartData = [
    { name: 'Revenue', value: parsed.rev, color: '#10B981' },
    { name: 'COGS', value: parsed.c, color: '#F59E0B' },
    { name: 'Operating Exp.', value: parsed.op, color: '#EF4444' },
    { name: 'Other Exp.', value: parsed.oth, color: '#8B5CF6' },
    {
      name: 'Gross Profit',
      value: parsed.grossProfit,
      color: parsed.grossProfit >= 0 ? '#0EA5E9' : '#EF4444',
    },
    {
      name: 'Net Profit',
      value: parsed.netProfit,
      color: parsed.netProfit >= 0 ? '#10B981' : '#EF4444',
    },
  ];

  const handleLoadFromLiveData = () => {
    const snap = computeInsightsSnapshot(expenses, incomes, budget);
    const businessSpend = expenses
      .filter((e) => e.date.startsWith(snap.currentMonthKey) && e.category === 'Business')
      .reduce((s, e) => s + e.amount, 0);
    const otherSpend = Math.max(0, snap.currentExpenses - businessSpend);

    setScenarioName(`${snap.currentMonthLabel} Actuals`);
    setRevenue(String(snap.currentIncome));
    setCogs(String(Math.round(businessSpend * 0.45)));
    setOperatingExpenses(String(Math.round(businessSpend * 0.55 + otherSpend * 0.6)));
    setOtherExpenses(String(Math.round(otherSpend * 0.4)));
    setError(null);
  };

  const handleSaveScenario = (e: React.FormEvent) => {
    e.preventDefault();
    const rev = Number(revenue);
    const c = Number(cogs);
    const op = Number(operatingExpenses);
    const oth = Number(otherExpenses);

    if (scenarioName.trim().length < 2) {
      setError('Enter a scenario name (at least 2 characters).');
      return;
    }
    if (Number.isNaN(rev) || rev <= 0) {
      setError('Total Revenue must be greater than 0.');
      return;
    }
    if ([c, op, oth].some((n) => Number.isNaN(n) || n < 0)) {
      setError('Cost and expense values cannot be negative.');
      return;
    }

    setError(null);
    addScenario({
      name: scenarioName.trim(),
      revenue: rev,
      cogs: c,
      operatingExpenses: op,
      otherExpenses: oth,
      grossProfit: parsed.grossProfit,
      netProfit: parsed.netProfit,
      profitMargin: Number(parsed.profitMargin.toFixed(2)),
    });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold">Business Profit Calculator</h2>
          <p className={`text-sm ${tc.mutedText}`}>
            Calculate Gross Profit, Net Profit, and Profit Margin % in real time
          </p>
        </div>

        <button
          type="button"
          onClick={handleLoadFromLiveData}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1730] hover:bg-[#13264D] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-emerald-400" />
          Auto-Fill From My Monthly Data
        </button>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Inputs Form */}
        <form
          onSubmit={handleSaveScenario}
          noValidate
          className={`lg:col-span-5 rounded-2xl p-5 sm:p-6 space-y-4 ${tc.card}`}
        >
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200/70 dark:border-slate-800">
            <Calculator className="w-5 h-5 text-emerald-500" />
            <h3 className="font-display font-bold text-lg">Revenue &amp; Cost Inputs</h3>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold p-3">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="prof-name" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
              Scenario Name
            </label>
            <input
              id="prof-name"
              type="text"
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm outline-none ${tc.input}`}
            />
          </div>

          <div>
            <label htmlFor="prof-rev" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
              Total Revenue ({settings.currency}) *
            </label>
            <input
              id="prof-rev"
              type="number"
              min="0"
              value={revenue}
              onChange={(e) => setRevenue(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold tabular-nums outline-none ${tc.input}`}
            />
          </div>

          <div>
            <label htmlFor="prof-cogs" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
              Cost of Goods Sold (COGS) ({settings.currency})
            </label>
            <input
              id="prof-cogs"
              type="number"
              min="0"
              value={cogs}
              onChange={(e) => setCogs(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm tabular-nums outline-none ${tc.input}`}
            />
          </div>

          <div>
            <label htmlFor="prof-op" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
              Operating Expenses ({settings.currency})
            </label>
            <input
              id="prof-op"
              type="number"
              min="0"
              value={operatingExpenses}
              onChange={(e) => setOperatingExpenses(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm tabular-nums outline-none ${tc.input}`}
            />
          </div>

          <div>
            <label htmlFor="prof-other" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
              Other Expenses ({settings.currency})
            </label>
            <input
              id="prof-other"
              type="number"
              min="0"
              value={otherExpenses}
              onChange={(e) => setOtherExpenses(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm tabular-nums outline-none ${tc.input}`}
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-md transition-colors cursor-pointer"
          >
            <BookmarkPlus className="w-4 h-4" />
            Save Profit Scenario
          </button>
        </form>

        {/* Results + Chart */}
        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-gradient-to-br from-[#0B1E3D] to-[#143366] text-white p-5 shadow-md">
              <p className="text-xs uppercase tracking-wider text-slate-300 font-semibold">
                Gross Profit
              </p>
              <p
                className={`font-display text-2xl font-extrabold mt-2 tabular-nums ${
                  parsed.grossProfit >= 0 ? 'text-sky-300' : 'text-rose-400'
                }`}
              >
                {fmt(parsed.grossProfit)}
              </p>
              <p className="text-[11px] text-slate-400 mt-1.5">
                Revenue − COGS
              </p>
            </div>

            <div
              className={`rounded-2xl p-5 shadow-md text-white ${
                parsed.netProfit >= 0
                  ? 'bg-gradient-to-br from-emerald-600 to-teal-700'
                  : 'bg-gradient-to-br from-rose-600 to-red-700'
              }`}
            >
              <p className="text-xs uppercase tracking-wider text-white/80 font-semibold">
                Net Profit
              </p>
              <p className="font-display text-2xl font-extrabold mt-2 tabular-nums">
                {fmt(parsed.netProfit)}
              </p>
              <p className="text-[11px] text-white/80 mt-1.5">
                Revenue − COGS − OpEx − Other
              </p>
            </div>

            <div className={`rounded-2xl p-5 ${tc.card}`}>
              <p className={`text-xs uppercase tracking-wider font-semibold ${tc.mutedText}`}>
                Profit Margin
              </p>
              <p
                className={`font-display text-2xl font-extrabold mt-2 tabular-nums ${
                  parsed.profitMargin >= 20
                    ? 'text-emerald-500'
                    : parsed.profitMargin >= 0
                      ? 'text-amber-500'
                      : 'text-rose-500'
                }`}
              >
                {parsed.profitMargin.toFixed(2)}%
              </p>
              <p className={`text-[11px] mt-1.5 ${tc.mutedText}`}>
                (Net Profit ÷ Revenue) × 100
              </p>
            </div>
          </div>

          <div className={`rounded-2xl p-5 sm:p-6 ${tc.card}`}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display font-bold text-base sm:text-lg">
                  Profitability Waterfall Breakdown
                </h3>
                <p className={`text-xs ${tc.mutedText}`}>
                  Visual comparison of revenue, cost layers, and net profit
                </p>
              </div>
              <TrendingUp className="w-5 h-5 text-emerald-500" />
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={tc.chartGrid} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: tc.chartAxis, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v: number) => formatCompactCurrency(v, settings.currency)}
                    tick={{ fill: tc.chartAxis, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={62}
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
                  <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                    {chartData.map((d) => (
                      <Cell key={d.name} fill={d.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Saved Scenarios */}
      <div className={`rounded-2xl overflow-hidden ${tc.card}`}>
        <div className="p-5 border-b border-slate-200/70 dark:border-slate-800">
          <h3 className="font-display font-bold text-lg">Saved Profit Scenarios</h3>
          <p className={`text-xs ${tc.mutedText}`}>
            Compare previous business models stored in LocalStorage
          </p>
        </div>

        {scenarios.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No saved scenarios yet. Enter numbers above and click Save Profit Scenario.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`text-xs uppercase tracking-wider ${tc.tableHeader}`}>
                  <th className="py-3 px-5 font-semibold">Scenario</th>
                  <th className="py-3 px-5 font-semibold text-right">Revenue</th>
                  <th className="py-3 px-5 font-semibold text-right">Gross Profit</th>
                  <th className="py-3 px-5 font-semibold text-right">Net Profit</th>
                  <th className="py-3 px-5 font-semibold text-right">Margin</th>
                  <th className="py-3 px-5 font-semibold text-right">Saved</th>
                  <th className="py-3 px-5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {scenarios.map((sc) => (
                  <tr key={sc.id} className={tc.tableRow}>
                    <td className="py-3.5 px-5 font-semibold">{sc.name}</td>
                    <td className="py-3.5 px-5 text-right tabular-nums">{fmt(sc.revenue)}</td>
                    <td className="py-3.5 px-5 text-right tabular-nums text-sky-500 font-semibold">
                      {fmt(sc.grossProfit)}
                    </td>
                    <td
                      className={`py-3.5 px-5 text-right tabular-nums font-bold ${
                        sc.netProfit >= 0 ? 'text-emerald-500' : 'text-rose-500'
                      }`}
                    >
                      {fmt(sc.netProfit)}
                    </td>
                    <td className="py-3.5 px-5 text-right tabular-nums font-semibold">
                      {sc.profitMargin.toFixed(2)}%
                    </td>
                    <td className={`py-3.5 px-5 text-right text-xs ${tc.mutedText}`}>
                      {formatDateDisplay(sc.savedAt.slice(0, 10))}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => deleteScenario(sc.id)}
                        aria-label={`Delete scenario ${sc.name}`}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
