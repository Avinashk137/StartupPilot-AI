import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  AppSettings,
  BudgetConfig,
  ChatMessage,
  Expense,
  Income,
  ProfitScenario,
} from '../types/finance';
import { generateId } from '../utils/format';
import { loadOrSeedState, storage } from '../utils/storage';

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface FinanceContextValue {
  expenses: Expense[];
  incomes: Income[];
  budget: BudgetConfig;
  settings: AppSettings;
  scenarios: ProfitScenario[];
  chatHistory: ChatMessage[];
  toasts: ToastItem[];
  notify: (message: string, type?: ToastItem['type']) => void;
  dismissToast: (id: string) => void;
  addExpense: (input: Omit<Expense, 'id' | 'createdAt'>) => void;
  updateExpense: (id: string, input: Omit<Expense, 'id' | 'createdAt'>) => void;
  deleteExpense: (id: string) => void;
  addIncome: (input: Omit<Income, 'id' | 'createdAt'>) => void;
  updateIncome: (id: string, input: Omit<Income, 'id' | 'createdAt'>) => void;
  deleteIncome: (id: string) => void;
  updateBudget: (next: BudgetConfig) => void;
  updateSettings: (next: AppSettings) => void;
  addScenario: (scenario: Omit<ProfitScenario, 'id' | 'savedAt'>) => void;
  deleteScenario: (id: string) => void;
  appendChatMessages: (messages: ChatMessage[]) => void;
  clearChatHistory: () => void;
  resetDemoData: () => void;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [initial] = useState(() => loadOrSeedState());
  const [expenses, setExpenses] = useState<Expense[]>(initial.expenses);
  const [incomes, setIncomes] = useState<Income[]>(initial.incomes);
  const [budget, setBudget] = useState<BudgetConfig>(initial.budget);
  const [settings, setSettings] = useState<AppSettings>(initial.settings);
  const [scenarios, setScenarios] = useState<ProfitScenario[]>(initial.scenarios);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(initial.chatHistory);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    storage.saveExpenses(expenses);
  }, [expenses]);

  useEffect(() => {
    storage.saveIncomes(incomes);
  }, [incomes]);

  useEffect(() => {
    storage.saveBudget(budget);
  }, [budget]);

  useEffect(() => {
    storage.saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    storage.saveScenarios(scenarios);
  }, [scenarios]);

  useEffect(() => {
    storage.saveChat(chatHistory);
  }, [chatHistory]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, type: ToastItem['type'] = 'success') => {
      const id = generateId('toast');
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        dismissToast(id);
      }, 3200);
    },
    [dismissToast]
  );

  const addExpense = useCallback(
    (input: Omit<Expense, 'id' | 'createdAt'>) => {
      const item: Expense = {
        ...input,
        id: generateId('exp'),
        createdAt: new Date().toISOString(),
      };
      setExpenses((prev) => [item, ...prev]);
      notify('Expense added successfully');
    },
    [notify]
  );

  const updateExpense = useCallback(
    (id: string, input: Omit<Expense, 'id' | 'createdAt'>) => {
      setExpenses((prev) =>
        prev.map((e) => (e.id === id ? { ...e, ...input } : e))
      );
      notify('Expense updated');
    },
    [notify]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      notify('Expense deleted', 'info');
    },
    [notify]
  );

  const addIncome = useCallback(
    (input: Omit<Income, 'id' | 'createdAt'>) => {
      const item: Income = {
        ...input,
        id: generateId('inc'),
        createdAt: new Date().toISOString(),
      };
      setIncomes((prev) => [item, ...prev]);
      notify('Income added successfully');
    },
    [notify]
  );

  const updateIncome = useCallback(
    (id: string, input: Omit<Income, 'id' | 'createdAt'>) => {
      setIncomes((prev) =>
        prev.map((i) => (i.id === id ? { ...i, ...input } : i))
      );
      notify('Income updated');
    },
    [notify]
  );

  const deleteIncome = useCallback(
    (id: string) => {
      setIncomes((prev) => prev.filter((i) => i.id !== id));
      notify('Income deleted', 'info');
    },
    [notify]
  );

  const updateBudget = useCallback(
    (next: BudgetConfig) => {
      setBudget(next);
      notify('Budget limits saved');
    },
    [notify]
  );

  const updateSettings = useCallback(
    (next: AppSettings) => {
      setSettings(next);
      notify('Settings saved');
    },
    [notify]
  );

  const addScenario = useCallback(
    (scenario: Omit<ProfitScenario, 'id' | 'savedAt'>) => {
      const item: ProfitScenario = {
        ...scenario,
        id: generateId('scen'),
        savedAt: new Date().toISOString(),
      };
      setScenarios((prev) => [item, ...prev]);
      notify('Profit scenario saved');
    },
    [notify]
  );

  const deleteScenario = useCallback(
    (id: string) => {
      setScenarios((prev) => prev.filter((s) => s.id !== id));
      notify('Scenario removed', 'info');
    },
    [notify]
  );

  const appendChatMessages = useCallback((messages: ChatMessage[]) => {
    setChatHistory((prev) => [...prev, ...messages]);
  }, []);

  const clearChatHistory = useCallback(() => {
    setChatHistory([
      {
        id: generateId('msg'),
        role: 'assistant',
        timestamp: new Date().toISOString(),
        content:
          "Chat history cleared. I'm ready to analyze your current FinSmart AI financial data — ask a question or pick a prompt below!",
      },
    ]);
    notify('Conversation cleared', 'info');
  }, [notify]);

  const resetDemoData = useCallback(() => {
    const fresh = storage.resetDemo();
    setExpenses(fresh.expenses);
    setIncomes(fresh.incomes);
    setBudget(fresh.budget);
    setSettings(fresh.settings);
    setScenarios(fresh.scenarios);
    setChatHistory(fresh.chatHistory);
    notify('Demo data restored to defaults');
  }, [notify]);

  return (
    <FinanceContext.Provider
      value={{
        expenses,
        incomes,
        budget,
        settings,
        scenarios,
        chatHistory,
        toasts,
        notify,
        dismissToast,
        addExpense,
        updateExpense,
        deleteExpense,
        addIncome,
        updateIncome,
        deleteIncome,
        updateBudget,
        updateSettings,
        addScenario,
        deleteScenario,
        appendChatMessages,
        clearChatHistory,
        resetDemoData,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used inside FinanceProvider');
  return ctx;
}
