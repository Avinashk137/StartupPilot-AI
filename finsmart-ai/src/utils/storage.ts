import {
  DEFAULT_BUDGET,
  DEFAULT_SETTINGS,
  INITIAL_CHAT_HISTORY,
  SAMPLE_EXPENSES,
  SAMPLE_INCOMES,
  SAMPLE_SCENARIOS,
} from '../data/sampleData';
import type {
  AppSettings,
  BudgetConfig,
  ChatMessage,
  Expense,
  Income,
  ProfitScenario,
} from '../types/finance';

const KEYS = {
  INITIALIZED: 'finsmart_ai_v1_initialized',
  EXPENSES: 'finsmart_ai_v1_expenses',
  INCOMES: 'finsmart_ai_v1_incomes',
  BUDGET: 'finsmart_ai_v1_budget',
  SETTINGS: 'finsmart_ai_v1_settings',
  SCENARIOS: 'finsmart_ai_v1_profit_scenarios',
  CHAT: 'finsmart_ai_v1_chat_history',
} as const;

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export interface PersistedState {
  expenses: Expense[];
  incomes: Income[];
  budget: BudgetConfig;
  settings: AppSettings;
  scenarios: ProfitScenario[];
  chatHistory: ChatMessage[];
}

export function loadOrSeedState(): PersistedState {
  const initialized = localStorage.getItem(KEYS.INITIALIZED);
  if (!initialized) {
    const initial: PersistedState = {
      expenses: SAMPLE_EXPENSES,
      incomes: SAMPLE_INCOMES,
      budget: DEFAULT_BUDGET,
      settings: DEFAULT_SETTINGS,
      scenarios: SAMPLE_SCENARIOS,
      chatHistory: INITIAL_CHAT_HISTORY,
    };
    saveAllState(initial);
    localStorage.setItem(KEYS.INITIALIZED, 'true');
    return initial;
  }

  return {
    expenses: readJSON<Expense[]>(KEYS.EXPENSES, SAMPLE_EXPENSES),
    incomes: readJSON<Income[]>(KEYS.INCOMES, SAMPLE_INCOMES),
    budget: readJSON<BudgetConfig>(KEYS.BUDGET, DEFAULT_BUDGET),
    settings: readJSON<AppSettings>(KEYS.SETTINGS, DEFAULT_SETTINGS),
    scenarios: readJSON<ProfitScenario[]>(KEYS.SCENARIOS, SAMPLE_SCENARIOS),
    chatHistory: readJSON<ChatMessage[]>(KEYS.CHAT, INITIAL_CHAT_HISTORY),
  };
}

export function saveAllState(state: PersistedState): void {
  writeJSON(KEYS.EXPENSES, state.expenses);
  writeJSON(KEYS.INCOMES, state.incomes);
  writeJSON(KEYS.BUDGET, state.budget);
  writeJSON(KEYS.SETTINGS, state.settings);
  writeJSON(KEYS.SCENARIOS, state.scenarios);
  writeJSON(KEYS.CHAT, state.chatHistory);
}

export const storage = {
  saveExpenses: (expenses: Expense[]) => writeJSON(KEYS.EXPENSES, expenses),
  saveIncomes: (incomes: Income[]) => writeJSON(KEYS.INCOMES, incomes),
  saveBudget: (budget: BudgetConfig) => writeJSON(KEYS.BUDGET, budget),
  saveSettings: (settings: AppSettings) => writeJSON(KEYS.SETTINGS, settings),
  saveScenarios: (scenarios: ProfitScenario[]) => writeJSON(KEYS.SCENARIOS, scenarios),
  saveChat: (chat: ChatMessage[]) => writeJSON(KEYS.CHAT, chat),
  resetDemo: (): PersistedState => {
    const fresh: PersistedState = {
      expenses: SAMPLE_EXPENSES,
      incomes: SAMPLE_INCOMES,
      budget: DEFAULT_BUDGET,
      settings: DEFAULT_SETTINGS,
      scenarios: SAMPLE_SCENARIOS,
      chatHistory: INITIAL_CHAT_HISTORY,
    };
    saveAllState(fresh);
    localStorage.setItem(KEYS.INITIALIZED, 'true');
    return fresh;
  },
};
