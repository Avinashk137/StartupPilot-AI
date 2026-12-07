import {
  EXPENSE_CATEGORIES,
  type BudgetConfig,
  type Expense,
  type ExpenseCategory,
  type Income,
} from '../types/finance';
import { formatMonthLabel, getMonthKey } from './format';

export interface MonthlySummary {
  monthKey: string;
  label: string;
  income: number;
  expenses: number;
  netProfit: number;
  savingsRate: number;
}

export interface CategoryBreakdownItem {
  category: ExpenseCategory;
  amount: number;
  percentage: number;
  budget: number;
  remaining: number;
  utilization: number;
  isOverBudget: boolean;
}

export interface CombinedTransaction {
  id: string;
  type: 'income' | 'expense';
  title: string;
  category: string;
  amount: number;
  date: string;
  description: string;
}

export function getAvailableMonths(expenses: Expense[], incomes: Income[]): string[] {
  const set = new Set<string>();
  expenses.forEach((e) => set.add(getMonthKey(e.date)));
  incomes.forEach((i) => set.add(getMonthKey(i.date)));
  const nowMonth = new Date().toISOString().slice(0, 7);
  set.add(nowMonth);
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

export function getLatestActiveMonth(expenses: Expense[], incomes: Income[]): string {
  const months = getAvailableMonths(expenses, incomes);
  // Prefer current month if it has data, else latest month with data
  const nowMonth = new Date().toISOString().slice(0, 7);
  const hasNowData =
    expenses.some((e) => getMonthKey(e.date) === nowMonth) ||
    incomes.some((i) => getMonthKey(i.date) === nowMonth);
  if (hasNowData) return nowMonth;
  return months[0] ?? nowMonth;
}

export function computeMonthlySummaries(
  expenses: Expense[],
  incomes: Income[]
): MonthlySummary[] {
  const map = new Map<string, { income: number; expenses: number }>();

  for (const inc of incomes) {
    const mk = getMonthKey(inc.date);
    const cur = map.get(mk) ?? { income: 0, expenses: 0 };
    cur.income += inc.amount;
    map.set(mk, cur);
  }

  for (const exp of expenses) {
    const mk = getMonthKey(exp.date);
    const cur = map.get(mk) ?? { income: 0, expenses: 0 };
    cur.expenses += exp.amount;
    map.set(mk, cur);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, vals]) => {
      const netProfit = vals.income - vals.expenses;
      const savingsRate = vals.income > 0 ? (netProfit / vals.income) * 100 : 0;
      return {
        monthKey,
        label: formatMonthLabel(monthKey),
        income: vals.income,
        expenses: vals.expenses,
        netProfit,
        savingsRate,
      };
    });
}

export function computeCategoryBreakdown(
  expenses: Expense[],
  budget: BudgetConfig,
  monthFilter?: string
): CategoryBreakdownItem[] {
  const filtered =
    monthFilter && monthFilter !== 'ALL'
      ? expenses.filter((e) => getMonthKey(e.date) === monthFilter)
      : expenses;

  const totals = new Map<ExpenseCategory, number>();
  EXPENSE_CATEGORIES.forEach((cat) => totals.set(cat, 0));

  let grandTotal = 0;
  for (const exp of filtered) {
    totals.set(exp.category, (totals.get(exp.category) ?? 0) + exp.amount);
    grandTotal += exp.amount;
  }

  const multiplier = monthFilter && monthFilter !== 'ALL' ? 1 : Math.max(1, getMonthCount(filtered));

  return EXPENSE_CATEGORIES.map((category) => {
    const amount = totals.get(category) ?? 0;
    const catBudget = (budget.categoryBudgets[category] ?? 0) * multiplier;
    const remaining = catBudget - amount;
    const utilization = catBudget > 0 ? (amount / catBudget) * 100 : 0;
    return {
      category,
      amount,
      percentage: grandTotal > 0 ? (amount / grandTotal) * 100 : 0,
      budget: catBudget,
      remaining,
      utilization,
      isOverBudget: catBudget > 0 && amount > catBudget,
    };
  }).sort((a, b) => b.amount - a.amount);
}

function getMonthCount(expenses: Expense[]): number {
  const months = new Set(expenses.map((e) => getMonthKey(e.date)));
  return months.size || 1;
}

export function getRecentTransactions(
  expenses: Expense[],
  incomes: Income[],
  limit = 8
): CombinedTransaction[] {
  const combined: CombinedTransaction[] = [
    ...expenses.map((e) => ({
      id: e.id,
      type: 'expense' as const,
      title: e.description,
      category: e.category,
      amount: e.amount,
      date: e.date,
      description: e.description,
    })),
    ...incomes.map((i) => ({
      id: i.id,
      type: 'income' as const,
      title: i.source,
      category: i.category,
      amount: i.amount,
      date: i.date,
      description: i.description,
    })),
  ];

  return combined
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
}

export interface FinancialInsightsSnapshot {
  currentMonthKey: string;
  currentMonthLabel: string;
  currentIncome: number;
  currentExpenses: number;
  currentNetProfit: number;
  previousIncome: number;
  previousExpenses: number;
  incomeGrowthPct: number | null;
  expenseTrendPct: number | null;
  highestCategory: CategoryBreakdownItem | null;
  overBudgetCategories: CategoryBreakdownItem[];
  overallBudgetExceeded: boolean;
  overallBudgetRemaining: number;
  overallBudgetUtilization: number;
  potentialMonthlySavings: number;
  topSavingsCategory: CategoryBreakdownItem | null;
}

export function computeInsightsSnapshot(
  expenses: Expense[],
  incomes: Income[],
  budget: BudgetConfig,
  selectedMonth?: string
): FinancialInsightsSnapshot {
  const currentMonthKey = selectedMonth ?? getLatestActiveMonth(expenses, incomes);
  const summaries = computeMonthlySummaries(expenses, incomes);
  const idx = summaries.findIndex((s) => s.monthKey === currentMonthKey);
  const curSummary = idx >= 0 ? summaries[idx] : {
    monthKey: currentMonthKey,
    label: formatMonthLabel(currentMonthKey),
    income: 0,
    expenses: 0,
    netProfit: 0,
    savingsRate: 0,
  };
  const prevSummary = idx > 0 ? summaries[idx - 1] : null;

  const incomeGrowthPct =
    prevSummary && prevSummary.income > 0
      ? ((curSummary.income - prevSummary.income) / prevSummary.income) * 100
      : null;

  const expenseTrendPct =
    prevSummary && prevSummary.expenses > 0
      ? ((curSummary.expenses - prevSummary.expenses) / prevSummary.expenses) * 100
      : null;

  const breakdown = computeCategoryBreakdown(expenses, budget, currentMonthKey);
  const highestCategory = breakdown.find((b) => b.amount > 0) ?? null;
  const overBudgetCategories = breakdown.filter((b) => b.isOverBudget);

  const overallBudgetRemaining = budget.monthlyBudget - curSummary.expenses;
  const overallBudgetUtilization =
    budget.monthlyBudget > 0 ? (curSummary.expenses / budget.monthlyBudget) * 100 : 0;

  // Potential savings: 15% reduction on top discretionary categories (Food, Shopping, Other, Transport)
  const discretionaryCats: ExpenseCategory[] = ['Food', 'Shopping', 'Other', 'Transport'];
  const discretionaryItems = breakdown.filter(
    (b) => discretionaryCats.includes(b.category) && b.amount > 0
  );
  const topSavingsCategory = discretionaryItems[0] ?? highestCategory;
  const potentialMonthlySavings = Math.round(
    discretionaryItems.reduce((sum, item) => sum + item.amount * 0.15, 0)
  );

  return {
    currentMonthKey,
    currentMonthLabel: curSummary.label,
    currentIncome: curSummary.income,
    currentExpenses: curSummary.expenses,
    currentNetProfit: curSummary.netProfit,
    previousIncome: prevSummary?.income ?? 0,
    previousExpenses: prevSummary?.expenses ?? 0,
    incomeGrowthPct,
    expenseTrendPct,
    highestCategory,
    overBudgetCategories,
    overallBudgetExceeded: curSummary.expenses > budget.monthlyBudget,
    overallBudgetRemaining,
    overallBudgetUtilization,
    potentialMonthlySavings,
    topSavingsCategory,
  };
}
