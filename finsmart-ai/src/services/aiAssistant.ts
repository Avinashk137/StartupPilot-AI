import type { BudgetConfig, ChatMessage, CurrencyCode, Expense, Income } from '../types/finance';
import { computeCategoryBreakdown, computeInsightsSnapshot, computeMonthlySummaries } from '../utils/analytics';
import { formatCurrency, generateId } from '../utils/format';

export interface FinancialAIContext {
  expenses: Expense[];
  incomes: Income[];
  budget: BudgetConfig;
  currency: CurrencyCode;
}

/**
 * Provider interface designed so a real LLM backend (Gemini / OpenAI / custom FastAPI)
 * can be swapped in later without changing any UI components.
 */
export interface FinancialAIProvider {
  readonly mode: 'demo-rule-based' | 'live-api';
  readonly providerLabel: string;
  generateReply(prompt: string, context: FinancialAIContext): Promise<ChatMessage>;
}

export const SUGGESTED_QUESTIONS = [
  'How can I reduce my expenses?',
  'Analyze my monthly spending.',
  'What is my profit this month?',
  'Give me budgeting suggestions.',
  'Which category has the highest expenses?',
] as const;

export class RuleBasedDemoAIProvider implements FinancialAIProvider {
  readonly mode = 'demo-rule-based' as const;
  readonly providerLabel = 'Demo AI Engine (Rule-Based Local Analyzer)';

  async generateReply(prompt: string, context: FinancialAIContext): Promise<ChatMessage> {
    // Brief simulated thinking delay for responsive UX
    await new Promise((resolve) => setTimeout(resolve, 350));

    const q = prompt.toLowerCase().trim();
    const { expenses, incomes, budget, currency } = context;
    const snap = computeInsightsSnapshot(expenses, incomes, budget);
    const breakdown = computeCategoryBreakdown(expenses, budget, snap.currentMonthKey);
    const summaries = computeMonthlySummaries(expenses, incomes);

    const fmt = (val: number) => formatCurrency(val, currency);

    if (
      q.includes('reduce') ||
      q.includes('save') ||
      q.includes('cut') ||
      q.includes('lower')
    ) {
      const overList = snap.overBudgetCategories
        .map((c) => `${c.category} (over by ${fmt(Math.abs(c.remaining))})`)
        .join(', ');
      const topDisc = snap.topSavingsCategory;

      return {
        id: generateId('msg'),
        role: 'assistant',
        timestamp: new Date().toISOString(),
        content: [
          `Here is a personalized cost-reduction plan based on your **${snap.currentMonthLabel}** transactions:`,
          overList
            ? `• **Immediate Overspend Fix:** You exceeded your budget in **${overList}**. Trimming these back to target saves **${fmt(snap.overBudgetCategories.reduce((s, c) => s + Math.abs(c.remaining), 0))}** immediately.`
            : `• **Budget Discipline:** Great job! All individual categories are currently within their monthly targets.`,
          topDisc
            ? `• **15% Discretionary Trim:** Your highest discretionary spend is **${topDisc.category}** at **${fmt(topDisc.amount)}**. Reducing Food, Shopping, Transport, and Other by 15% unlocks **${fmt(snap.potentialMonthlySavings)}/month** in extra savings.`
            : `• **Track Discretionary Spend:** Log daily Food and Shopping transactions to uncover recurring leaks.`,
          `• **Audit Recurring Subscriptions:** Review Business & Bills entries to pause unused SaaS tools or bundle utilities.`,
        ].join('\n\n'),
        highlights: [
          {
            label: 'Potential Monthly Savings',
            value: fmt(snap.potentialMonthlySavings),
            tone: 'positive',
          },
          {
            label: 'Over-Budget Categories',
            value: String(snap.overBudgetCategories.length),
            tone: snap.overBudgetCategories.length > 0 ? 'negative' : 'positive',
          },
        ],
      };
    }

    if (q.includes('highest') || q.includes('top category') || q.includes('most')) {
      const top = snap.highestCategory;
      const second = breakdown[1];
      if (!top) {
        return {
          id: generateId('msg'),
          role: 'assistant',
          timestamp: new Date().toISOString(),
          content:
            'There are no expenses recorded for the active month yet. Add expenses in the Expense Tracker to see category analytics.',
        };
      }

      return {
        id: generateId('msg'),
        role: 'assistant',
        timestamp: new Date().toISOString(),
        content: [
          `In **${snap.currentMonthLabel}**, your highest spending category is **${top.category}** at **${fmt(top.amount)}**, representing **${top.percentage.toFixed(1)}%** of total monthly expenses.`,
          second && second.amount > 0
            ? `Your second-largest category is **${second.category}** (**${fmt(second.amount)}**, ${second.percentage.toFixed(1)}%).`
            : '',
          top.isOverBudget
            ? `Warning: **${top.category}** has exceeded its allocated budget of **${fmt(top.budget)}** by **${fmt(Math.abs(top.remaining))}**.`
            : `It remains within its allocated budget of **${fmt(top.budget)}** (${fmt(top.remaining)} remaining).`,
        ]
          .filter(Boolean)
          .join('\n\n'),
        highlights: [
          { label: 'Top Category', value: top.category, tone: 'neutral' },
          { label: 'Amount Spent', value: fmt(top.amount), tone: 'negative' },
          { label: 'Share of Spend', value: `${top.percentage.toFixed(1)}%`, tone: 'neutral' },
        ],
      };
    }

    if (q.includes('profit') || q.includes('margin') || q.includes('earn') || q.includes('net')) {
      const margin =
        snap.currentIncome > 0 ? (snap.currentNetProfit / snap.currentIncome) * 100 : 0;
      return {
        id: generateId('msg'),
        role: 'assistant',
        timestamp: new Date().toISOString(),
        content: [
          `For **${snap.currentMonthLabel}**, your financial bottom line is:`,
          `• **Total Income:** ${fmt(snap.currentIncome)}${snap.incomeGrowthPct !== null ? ` (${snap.incomeGrowthPct >= 0 ? '+' : ''}${snap.incomeGrowthPct.toFixed(1)}% vs prior month)` : ''}`,
          `• **Total Expenses:** ${fmt(snap.currentExpenses)}`,
          `• **Net Profit:** ${fmt(snap.currentNetProfit)} (**${margin.toFixed(1)}%** net profit/savings margin)`,
          snap.currentNetProfit >= 0
            ? `You are operating profitably this month. Consider allocating 20–30% of your **${fmt(snap.currentNetProfit)}** surplus into emergency reserves or business reinvestment.`
            : `Your expenses exceed income by **${fmt(Math.abs(snap.currentNetProfit))}**. Focus on cutting non-essential spending or boosting freelance/business revenue.`,
        ].join('\n\n'),
        highlights: [
          { label: 'Total Income', value: fmt(snap.currentIncome), tone: 'positive' },
          { label: 'Total Expenses', value: fmt(snap.currentExpenses), tone: 'negative' },
          {
            label: 'Net Profit',
            value: fmt(snap.currentNetProfit),
            tone: snap.currentNetProfit >= 0 ? 'positive' : 'negative',
          },
        ],
      };
    }

    if (q.includes('budget')) {
      const top3 = breakdown.slice(0, 3);
      return {
        id: generateId('msg'),
        role: 'assistant',
        timestamp: new Date().toISOString(),
        content: [
          `Here is your **Smart Budget Assessment** for **${snap.currentMonthLabel}**:`,
          `• **Monthly Budget Limit:** ${fmt(budget.monthlyBudget)} | **Spent:** ${fmt(snap.currentExpenses)} (**${snap.overallBudgetUtilization.toFixed(1)}%** used)`,
          snap.overallBudgetExceeded
            ? `• **Alert:** Total spending exceeded your monthly budget by **${fmt(Math.abs(snap.overallBudgetRemaining))}**.`
            : `• **Status:** You still have **${fmt(snap.overallBudgetRemaining)}** remaining in your overall monthly budget.`,
          `• **Suggested 50/30/20 Allocation** (based on ${fmt(snap.currentIncome)} income): Needs/Bills & Business **${fmt(snap.currentIncome * 0.5)}**, Discretionary/Lifestyle **${fmt(snap.currentIncome * 0.3)}**, Savings & Investments **${fmt(snap.currentIncome * 0.2)}**.`,
          `• **Categories to Watch:** ${top3.map((c) => `${c.category} (${c.utilization.toFixed(0)}% of budget)`).join(', ')}.`,
        ].join('\n\n'),
        highlights: [
          {
            label: 'Budget Used',
            value: `${snap.overallBudgetUtilization.toFixed(1)}%`,
            tone: snap.overallBudgetExceeded ? 'negative' : 'positive',
          },
          {
            label: 'Remaining Budget',
            value: fmt(snap.overallBudgetRemaining),
            tone: snap.overallBudgetRemaining >= 0 ? 'positive' : 'negative',
          },
        ],
      };
    }

    if (q.includes('analyze') || q.includes('spending') || q.includes('overview') || q.includes('trend')) {
      const avgExpense =
        summaries.length > 0
          ? summaries.reduce((s, m) => s + m.expenses, 0) / summaries.length
          : 0;
      const top3 = breakdown
        .filter((b) => b.amount > 0)
        .slice(0, 3)
        .map((b) => `${b.category} (${fmt(b.amount)}, ${b.percentage.toFixed(0)}%)`)
        .join(', ');

      return {
        id: generateId('msg'),
        role: 'assistant',
        timestamp: new Date().toISOString(),
        content: [
          `**Monthly Spending Analysis (${snap.currentMonthLabel})**`,
          `• You spent **${fmt(snap.currentExpenses)}** this month across **${breakdown.filter((b) => b.amount > 0).length}** active categories, compared to your multi-month average of **${fmt(avgExpense)}**.`,
          snap.expenseTrendPct !== null
            ? `• Month-over-month spending ${snap.expenseTrendPct >= 0 ? 'increased' : 'decreased'} by **${Math.abs(snap.expenseTrendPct).toFixed(1)}%**.`
            : '',
          top3 ? `• **Top Drivers:** ${top3}.` : '',
          snap.overBudgetCategories.length > 0
            ? `• **Overspending Warning:** ${snap.overBudgetCategories.map((c) => c.category).join(', ')} crossed category budget limits.`
            : `• All categories are currently tracking safely under their limits.`,
        ]
          .filter(Boolean)
          .join('\n\n'),
        highlights: [
          { label: `${snap.currentMonthLabel} Spend`, value: fmt(snap.currentExpenses), tone: 'negative' },
          { label: 'Multi-Month Avg', value: fmt(avgExpense), tone: 'neutral' },
          {
            label: 'MoM Trend',
            value:
              snap.expenseTrendPct !== null
                ? `${snap.expenseTrendPct >= 0 ? '+' : ''}${snap.expenseTrendPct.toFixed(1)}%`
                : 'N/A',
            tone: (snap.expenseTrendPct ?? 0) <= 0 ? 'positive' : 'negative',
          },
        ],
      };
    }

    // General smart fallback answering with live snapshot
    return {
      id: generateId('msg'),
      role: 'assistant',
      timestamp: new Date().toISOString(),
      content: [
        `Based on your live **${snap.currentMonthLabel}** data:`,
        `• **Income:** ${fmt(snap.currentIncome)} | **Expenses:** ${fmt(snap.currentExpenses)} | **Net Profit:** ${fmt(snap.currentNetProfit)}`,
        snap.highestCategory
          ? `• **Highest Category:** ${snap.highestCategory.category} (${fmt(snap.highestCategory.amount)})`
          : '',
        `• **Budget Remaining:** ${fmt(snap.overallBudgetRemaining)} (${snap.overallBudgetUtilization.toFixed(1)}% utilized)`,
        `\n*Note: I am running in Demo Rule-Based AI Mode. Ask me about reducing expenses, monthly spending analysis, profit margins, budget suggestions, or your top category!*`,
      ]
        .filter(Boolean)
        .join('\n\n'),
      highlights: [
        { label: 'Net Profit', value: fmt(snap.currentNetProfit), tone: snap.currentNetProfit >= 0 ? 'positive' : 'negative' },
        { label: 'Top Spend', value: snap.highestCategory?.category ?? 'None', tone: 'neutral' },
      ],
    };
  }
}

export const financialAIProvider: FinancialAIProvider = new RuleBasedDemoAIProvider();
