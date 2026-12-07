import React, { useMemo, useState } from 'react';
import {
  Check,
  Filter,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  X,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  CATEGORY_COLORS,
  EXPENSE_CATEGORIES,
  type Expense,
  type ExpenseCategory,
} from '../types/finance';
import { formatCurrency, formatDateDisplay, formatMonthLabel, getMonthKey } from '../utils/format';
import { getThemeClasses } from '../utils/themeClasses';

interface FormErrors {
  amount?: string;
  date?: string;
  description?: string;
}

export function ExpensesPage() {
  const { expenses, settings, addExpense, updateExpense, deleteExpense } = useFinance();
  const tc = getThemeClasses(settings.theme);
  const fmt = (v: number) => formatCurrency(v, settings.currency);

  const todayStr = new Date().toISOString().slice(0, 10);

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food');
  const [date, setDate] = useState(todayStr);
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  // Search & Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [monthFilter, setMonthFilter] = useState<string>('ALL');

  const availableMonths = useMemo(() => {
    const set = new Set(expenses.map((e) => getMonthKey(e.date)));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses
      .filter((e) => {
        if (categoryFilter !== 'ALL' && e.category !== categoryFilter) return false;
        if (monthFilter !== 'ALL' && getMonthKey(e.date) !== monthFilter) return false;
        if (
          q &&
          !e.description.toLowerCase().includes(q) &&
          !e.category.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, categoryFilter, monthFilter, search]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((s, e) => s + e.amount, 0),
    [filteredExpenses]
  );

  const validate = (): boolean => {
    const next: FormErrors = {};
    const num = Number(amount);
    if (!amount.trim() || Number.isNaN(num) || num <= 0) {
      next.amount = 'Enter a valid amount greater than 0.';
    }
    if (!date) {
      next.date = 'Select a valid expense date.';
    }
    if (description.trim().length < 2) {
      next.description = 'Enter a short description (at least 2 characters).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const resetForm = () => {
    setEditingId(null);
    setAmount('');
    setCategory('Food');
    setDate(todayStr);
    setDescription('');
    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const payload = {
      amount: Number(Number(amount).toFixed(2)),
      category,
      date,
      description: description.trim(),
    };
    if (editingId) {
      updateExpense(editingId, payload);
    } else {
      addExpense(payload);
    }
    resetForm();
  };

  const handleEdit = (exp: Expense) => {
    setEditingId(exp.id);
    setAmount(String(exp.amount));
    setCategory(exp.category);
    setDate(exp.date);
    setDescription(exp.description);
    setErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold">Expense Tracker</h2>
          <p className={`text-sm ${tc.mutedText}`}>
            Add, edit, search, and filter expenses across all 7 categories
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-r from-rose-500 to-rose-600 text-white px-5 py-3 shadow-md flex items-center gap-3">
          <TrendingDown className="w-5 h-5" />
          <div>
            <p className="text-[11px] uppercase tracking-wider text-rose-100 font-semibold">
              Filtered Total ({filteredExpenses.length}{' '}
              {filteredExpenses.length === 1 ? 'item' : 'items'})
            </p>
            <p className="font-display text-xl font-extrabold tabular-nums">
              {fmt(filteredTotal)}
            </p>
          </div>
        </div>
      </div>

      {/* Add / Edit Expense Form */}
      <form onSubmit={handleSubmit} noValidate className={`rounded-2xl p-5 sm:p-6 ${tc.card}`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-bold text-base sm:text-lg">
            {editingId ? 'Edit Expense Entry' : 'Add New Expense'}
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="exp-amount" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
              Amount *
            </label>
            <input
              id="exp-amount"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="e.g. 1500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm outline-none ${tc.input}`}
            />
            {errors.amount && <p className="text-xs text-rose-500 mt-1">{errors.amount}</p>}
          </div>

          <div>
            <label htmlFor="exp-category" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
              Category *
            </label>
            <select
              id="exp-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm outline-none cursor-pointer ${tc.input}`}
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="exp-date" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
              Date *
            </label>
            <input
              id="exp-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm outline-none ${tc.input}`}
            />
            {errors.date && <p className="text-xs text-rose-500 mt-1">{errors.date}</p>}
          </div>

          <div>
            <label htmlFor="exp-desc" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
              Description *
            </label>
            <input
              id="exp-desc"
              type="text"
              placeholder="e.g. AWS Hosting or Groceries"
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
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-semibold text-sm shadow-sm transition-colors cursor-pointer"
          >
            {editingId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {editingId ? 'Save Changes' : 'Add Expense'}
          </button>
        </div>
      </form>

      {/* Search & Filters + Table */}
      <div className={`rounded-2xl overflow-hidden ${tc.card}`}>
        <div className="p-4 sm:p-5 border-b border-slate-200/70 dark:border-slate-800/80 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${tc.mutedText}`} />
            <input
              type="text"
              placeholder="Search expense description or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`w-full pl-10 pr-4 py-2 rounded-xl text-sm outline-none ${tc.input}`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <Filter className={`w-4 h-4 ${tc.mutedText}`} />
              <select
                aria-label="Filter by expense category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className={`px-3 py-2 rounded-xl text-xs font-medium outline-none cursor-pointer ${tc.input}`}
              >
                <option value="ALL">All Categories</option>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <select
              aria-label="Filter by month"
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

        {filteredExpenses.length === 0 ? (
          <div className="p-12 text-center">
            <p className={`text-sm font-medium ${tc.mutedText}`}>
              No expenses match your current filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`text-xs uppercase tracking-wider ${tc.tableHeader}`}>
                  <th className="py-3.5 px-5 font-semibold">Date</th>
                  <th className="py-3.5 px-5 font-semibold">Description</th>
                  <th className="py-3.5 px-5 font-semibold">Category</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Amount</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {filteredExpenses.map((exp) => (
                  <tr key={exp.id} className={tc.tableRow}>
                    <td className={`py-3.5 px-5 whitespace-nowrap ${tc.mutedText}`}>
                      {formatDateDisplay(exp.date)}
                    </td>
                    <td className="py-3.5 px-5 font-medium">{exp.description}</td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
                        style={{
                          backgroundColor: `${CATEGORY_COLORS[exp.category]}20`,
                          color: CATEGORY_COLORS[exp.category],
                        }}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: CATEGORY_COLORS[exp.category] }}
                        />
                        {exp.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right font-bold text-rose-500 tabular-nums whitespace-nowrap">
                      -{fmt(exp.amount)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEdit(exp)}
                          aria-label={`Edit ${exp.description}`}
                          className="p-2 rounded-lg text-sky-500 hover:bg-sky-500/10 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteExpense(exp.id)}
                          aria-label={`Delete ${exp.description}`}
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
