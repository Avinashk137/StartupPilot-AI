import React, { useMemo, useState } from 'react';
import {
  Check,
  Filter,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  INCOME_CATEGORIES,
  type Income,
  type IncomeCategory,
} from '../types/finance';
import { formatCurrency, formatDateDisplay, formatMonthLabel, getMonthKey } from '../utils/format';
import { getThemeClasses } from '../utils/themeClasses';

interface IncomeFormErrors {
  source?: string;
  amount?: string;
  date?: string;
  description?: string;
}

export function IncomePage() {
  const { incomes, settings, addIncome, updateIncome, deleteIncome } = useFinance();
  const tc = getThemeClasses(settings.theme);
  const fmt = (v: number) => formatCurrency(v, settings.currency);

  const todayStr = new Date().toISOString().slice(0, 10);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [source, setSource] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<IncomeCategory>('Business Revenue');
  const [date, setDate] = useState(todayStr);
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<IncomeFormErrors>({});

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [monthFilter, setMonthFilter] = useState<string>('ALL');

  const availableMonths = useMemo(() => {
    const set = new Set(incomes.map((i) => getMonthKey(i.date)));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [incomes]);

  const filteredIncomes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incomes
      .filter((i) => {
        if (categoryFilter !== 'ALL' && i.category !== categoryFilter) return false;
        if (monthFilter !== 'ALL' && getMonthKey(i.date) !== monthFilter) return false;
        if (
          q &&
          !i.source.toLowerCase().includes(q) &&
          !i.description.toLowerCase().includes(q) &&
          !i.category.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [incomes, categoryFilter, monthFilter, search]);

  const filteredTotal = useMemo(
    () => filteredIncomes.reduce((s, i) => s + i.amount, 0),
    [filteredIncomes]
  );

  const validate = (): boolean => {
    const next: IncomeFormErrors = {};
    const num = Number(amount);
    if (source.trim().length < 2) {
      next.source = 'Enter an income source (at least 2 characters).';
    }
    if (!amount.trim() || Number.isNaN(num) || num <= 0) {
      next.amount = 'Enter a valid amount greater than 0.';
    }
    if (!date) {
      next.date = 'Select a valid income date.';
    }
    if (description.trim().length < 2) {
      next.description = 'Enter a short description.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const resetForm = () => {
    setEditingId(null);
    setSource('');
    setAmount('');
    setCategory('Business Revenue');
    setDate(todayStr);
    setDescription('');
    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const payload = {
      source: source.trim(),
      amount: Number(Number(amount).toFixed(2)),
      category,
      date,
      description: description.trim(),
    };
    if (editingId) {
      updateIncome(editingId, payload);
    } else {
      addIncome(payload);
    }
    resetForm();
  };

  const handleEdit = (inc: Income) => {
    setEditingId(inc.id);
    setSource(inc.source);
    setAmount(String(inc.amount));
    setCategory(inc.category);
    setDate(inc.date);
    setDescription(inc.description);
    setErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold">Income Tracker</h2>
          <p className={`text-sm ${tc.mutedText}`}>
            Track salary, business revenue, freelancing gigs, and investment returns
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-950 px-5 py-3 shadow-md flex items-center gap-3">
          <TrendingUp className="w-5 h-5" />
          <div>
            <p className="text-[11px] uppercase tracking-wider font-bold opacity-80">
              Filtered Income ({filteredIncomes.length}{' '}
              {filteredIncomes.length === 1 ? 'entry' : 'entries'})
            </p>
            <p className="font-display text-xl font-extrabold tabular-nums">
              {fmt(filteredTotal)}
            </p>
          </div>
        </div>
      </div>

      {/* Add / Edit Form */}
      <form onSubmit={handleSubmit} noValidate className={`rounded-2xl p-5 sm:p-6 ${tc.card}`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-bold text-base sm:text-lg">
            {editingId ? 'Edit Income Entry' : 'Record New Income'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className={`inline-flex items-center gap-1 text-xs font-semibold hover:underline cursor-pointer ${tc.mutedText}`}
            >
              <X className="w-3.5 h-3.5" />
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label htmlFor="inc-source" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
              Income Source *
            </label>
            <input
              id="inc-source"
              type="text"
              placeholder="e.g. SaaS Subscriptions"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm outline-none ${tc.input}`}
            />
            {errors.source && <p className="text-xs text-rose-500 mt-1">{errors.source}</p>}
          </div>

          <div>
            <label htmlFor="inc-amount" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
              Amount *
            </label>
            <input
              id="inc-amount"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="e.g. 25000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm outline-none ${tc.input}`}
            />
            {errors.amount && <p className="text-xs text-rose-500 mt-1">{errors.amount}</p>}
          </div>

          <div>
            <label htmlFor="inc-category" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
              Category *
            </label>
            <select
              id="inc-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as IncomeCategory)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm outline-none cursor-pointer ${tc.input}`}
            >
              {INCOME_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="inc-date" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
              Date *
            </label>
            <input
              id="inc-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm outline-none ${tc.input}`}
            />
            {errors.date && <p className="text-xs text-rose-500 mt-1">{errors.date}</p>}
          </div>

          <div>
            <label htmlFor="inc-desc" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
              Description *
            </label>
            <input
              id="inc-desc"
              type="text"
              placeholder="e.g. Client retainer payment"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm outline-none ${tc.input}`}
            />
            {errors.description && (
              <p className="text-xs text-rose-500 mt-1">{errors.description}</p>
            )}
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-sm transition-colors cursor-pointer"
          >
            {editingId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {editingId ? 'Save Changes' : 'Add Income'}
          </button>
        </div>
      </form>

      {/* Filters & Table */}
      <div className={`rounded-2xl overflow-hidden ${tc.card}`}>
        <div className="p-4 sm:p-5 border-b border-slate-200/70 dark:border-slate-800/80 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${tc.mutedText}`} />
            <input
              type="text"
              placeholder="Search income source or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`w-full pl-10 pr-4 py-2 rounded-xl text-sm outline-none ${tc.input}`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <Filter className={`w-4 h-4 ${tc.mutedText}`} />
              <select
                aria-label="Filter by income category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className={`px-3 py-2 rounded-xl text-xs font-medium outline-none cursor-pointer ${tc.input}`}
              >
                <option value="ALL">All Categories</option>
                {INCOME_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <select
              aria-label="Filter income by month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className={`px-3 py-2 rounded-xl text-xs font-medium outline-none cursor-pointer ${tc.input}`}
            >
              <option value="ALL">All Months</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredIncomes.length === 0 ? (
          <div className="p-12 text-center">
            <p className={`text-sm font-medium ${tc.mutedText}`}>
              No income records match your current filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`text-xs uppercase tracking-wider ${tc.tableHeader}`}>
                  <th className="py-3.5 px-5 font-semibold">Date</th>
                  <th className="py-3.5 px-5 font-semibold">Source</th>
                  <th className="py-3.5 px-5 font-semibold">Category</th>
                  <th className="py-3.5 px-5 font-semibold">Description</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Amount</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {filteredIncomes.map((inc) => (
                  <tr key={inc.id} className={tc.tableRow}>
                    <td className={`py-3.5 px-5 whitespace-nowrap ${tc.mutedText}`}>
                      {formatDateDisplay(inc.date)}
                    </td>
                    <td className="py-3.5 px-5 font-semibold">{inc.source}</td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-500">
                        {inc.category}
                      </span>
                    </td>
                    <td className={`py-3.5 px-5 ${tc.mutedText}`}>{inc.description}</td>
                    <td className="py-3.5 px-5 text-right font-bold text-emerald-500 tabular-nums whitespace-nowrap">
                      +{fmt(inc.amount)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEdit(inc)}
                          aria-label={`Edit ${inc.source}`}
                          className="p-2 rounded-lg text-sky-500 hover:bg-sky-500/10 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteIncome(inc.id)}
                          aria-label={`Delete ${inc.source}`}
                          className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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
