export type ExpenseCategory =
  | 'Food'
  | 'Transport'
  | 'Education'
  | 'Shopping'
  | 'Business'
  | 'Bills'
  | 'Other';

export type IncomeCategory =
  | 'Salary'
  | 'Business Revenue'
  | 'Freelancing'
  | 'Investments'
  | 'Other';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export type ThemeMode = 'navy-white' | 'dark-navy' | 'clean-light';

export type NavSection =
  | 'dashboard'
  | 'expenses'
  | 'income'
  | 'budget'
  | 'profit'
  | 'assistant'
  | 'insights'
  | 'reports'
  | 'settings';

export interface Expense {
  id: string;
  amount: number;
  category: ExpenseCategory;
  date: string; // YYYY-MM-DD
  description: string;
  createdAt: string;
}

export interface Income {
  id: string;
  source: string;
  amount: number;
  category: IncomeCategory;
  date: string; // YYYY-MM-DD
  description: string;
  createdAt: string;
}

export interface BudgetConfig {
  monthlyBudget: number;
  categoryBudgets: Record<ExpenseCategory, number>;
}

export interface UserProfile {
  name: string;
  businessName: string;
  email: string;
  role: 'Student' | 'Individual' | 'Small Business Owner' | 'Freelancer';
}

export interface AppSettings {
  profile: UserProfile;
  currency: CurrencyCode;
  theme: ThemeMode;
}

export interface ProfitScenario {
  id: string;
  name: string;
  revenue: number;
  cogs: number;
  operatingExpenses: number;
  otherExpenses: number;
  grossProfit: number;
  netProfit: number;
  profitMargin: number;
  savedAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  highlights?: Array<{
    label: string;
    value: string;
    tone?: 'positive' | 'negative' | 'neutral';
  }>;
}

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food',
  'Transport',
  'Education',
  'Shopping',
  'Business',
  'Bills',
  'Other',
];

export const INCOME_CATEGORIES: IncomeCategory[] = [
  'Salary',
  'Business Revenue',
  'Freelancing',
  'Investments',
  'Other',
];

export const CURRENCY_CONFIG: Record<
  CurrencyCode,
  { symbol: string; label: string; locale: string }
> = {
  INR: { symbol: '₹', label: 'Indian Rupee (₹)', locale: 'en-IN' },
  USD: { symbol: '$', label: 'US Dollar ($)', locale: 'en-US' },
  EUR: { symbol: '€', label: 'Euro (€)', locale: 'de-DE' },
  GBP: { symbol: '£', label: 'British Pound (£)', locale: 'en-GB' },
};

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  Food: '#10B981',
  Transport: '#3B82F6',
  Education: '#8B5CF6',
  Shopping: '#F59E0B',
  Business: '#0EA5E9',
  Bills: '#EF4444',
  Other: '#64748B',
};
