import React, { useEffect, useRef, useState } from 'react';
import { Bot, Info, Send, Sparkles, Trash2, User } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { financialAIProvider, SUGGESTED_QUESTIONS } from '../services/aiAssistant';
import type { ChatMessage } from '../types/finance';
import { generateId } from '../utils/format';
import { getThemeClasses } from '../utils/themeClasses';

function renderFormattedText(content: string) {
  // Simple lightweight bold (**text**) markdown parser without external dependency
  const lines = content.split('\n');
  return lines.map((line, idx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={idx} className={line === '' ? 'h-2' : 'leading-relaxed'}>
        {parts.map((part, pIdx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={pIdx} className="font-bold">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <span key={pIdx}>{part}</span>;
        })}
      </p>
    );
  });
}

export function AIAssistantPage() {
  const {
    expenses,
    incomes,
    budget,
    settings,
    chatHistory,
    appendChatMessages,
    clearChatHistory,
  } = useFinance();
  const tc = getThemeClasses(settings.theme);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [inputError, setInputError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, loading]);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) {
      setInputError('Please enter a financial question.');
      return;
    }
    setInputError(null);
    setInput('');

    const userMsg: ChatMessage = {
      id: generateId('msg'),
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    appendChatMessages([userMsg]);
    setLoading(true);

    try {
      const reply = await financialAIProvider.generateReply(trimmed, {
        expenses,
        incomes,
        budget,
        currency: settings.currency,
      });
      appendChatMessages([reply]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  return (
    <div className="space-y-5 animate-fade-up max-w-5xl mx-auto">
      {/* Header + Demo Limitation Notice */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-2xl font-extrabold">AI Financial Assistant</h2>
            <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
              Demo AI Mode
            </span>
          </div>
          <p className={`text-sm mt-0.5 ${tc.mutedText}`}>
            Ask questions grounded in your live FinSmart AI expenses, income, and budgets
          </p>
        </div>

        <button
          type="button"
          onClick={clearChatHistory}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
            tc.isDark
              ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
              : 'border-slate-300 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear Chat
        </button>
      </div>

      {/* Demo Architecture Banner */}
      <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-3.5 flex items-start gap-3 text-xs sm:text-sm">
        <Info className="w-4.5 h-4.5 text-sky-500 shrink-0 mt-0.5" />
        <div className={tc.isDark ? 'text-sky-100' : 'text-slate-700'}>
          <strong className="text-sky-500">Demo Notice:</strong> Currently powered by{' '}
          <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-sky-500/15">
            RuleBasedDemoAIProvider
          </code>{' '}
          computing live answers from your LocalStorage financial dataset. Built behind a
          clean <code className="font-mono text-xs">FinancialAIProvider</code> interface for
          drop-in Gemini / OpenAI API integration.
        </div>
      </div>

      {/* Chat Container */}
      <div className={`rounded-2xl flex flex-col overflow-hidden ${tc.card} h-[560px]`}>
        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {chatHistory.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    isUser
                      ? 'bg-[#0B1730] text-white'
                      : 'bg-gradient-to-br from-emerald-500 to-teal-600 text-slate-950'
                  }`}
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm space-y-2 ${
                    isUser
                      ? 'bg-[#0B1730] text-white rounded-tr-sm'
                      : tc.isDark
                        ? 'bg-[#122241] border border-slate-700/70 text-slate-100 rounded-tl-sm'
                        : 'bg-slate-100 text-slate-900 rounded-tl-sm'
                  }`}
                >
                  <div className="space-y-1.5">{renderFormattedText(msg.content)}</div>

                  {msg.highlights && msg.highlights.length > 0 && (
                    <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {msg.highlights.map((h) => (
                        <div
                          key={h.label}
                          className={`rounded-xl px-3 py-2 border text-xs ${
                            tc.isDark
                              ? 'bg-[#091327] border-slate-700/80'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          <p className={`text-[11px] ${tc.mutedText}`}>{h.label}</p>
                          <p
                            className={`font-display font-bold mt-0.5 tabular-nums ${
                              h.tone === 'positive'
                                ? 'text-emerald-500'
                                : h.tone === 'negative'
                                  ? 'text-rose-500'
                                  : ''
                            }`}
                          >
                            {h.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-slate-950">
                <Bot className="w-4 h-4" />
              </div>
              <div
                className={`rounded-2xl px-4 py-3 text-xs font-medium animate-pulse-soft ${tc.subCard}`}
              >
                Analyzing your financial data...
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Suggested Questions */}
        <div className="px-4 sm:px-6 py-3 border-t border-slate-200/70 dark:border-slate-800/80 flex flex-wrap gap-2">
          <span className={`inline-flex items-center gap-1 text-xs font-semibold mr-1 ${tc.mutedText}`}>
            <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
            Suggested:
          </span>
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => void sendPrompt(q)}
              className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
                tc.isDark
                  ? 'border-slate-700 bg-slate-800/70 hover:bg-emerald-500/20 hover:border-emerald-500/40 text-slate-200'
                  : 'border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-slate-700'
              }`}
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-slate-200/70 dark:border-slate-800/80"
        >
          <div className="flex gap-2.5">
            <input
              type="text"
              placeholder="Ask FinSmart AI about your spending, profit, or budget..."
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (inputError) setInputError(null);
              }}
              className={`flex-1 px-4 py-2.5 rounded-xl text-sm outline-none ${tc.input}`}
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
          {inputError && <p className="text-xs text-rose-500 mt-1.5">{inputError}</p>}
        </form>
      </div>
    </div>
  );
}
