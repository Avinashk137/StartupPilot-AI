import {
  ArrowRight,
  BarChart3,
  Bot,
  Calculator,
  CheckCircle2,
  FileSpreadsheet,
  GraduationCap,
  PiggyBank,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { computeInsightsSnapshot } from '../utils/analytics';
import { formatCurrency } from '../utils/format';

interface LandingPageProps {
  onGetStarted: () => void;
  onJumpToSection: (section: 'dashboard' | 'assistant' | 'profit' | 'budget') => void;
}

export function LandingPage({ onGetStarted, onJumpToSection }: LandingPageProps) {
  const { expenses, incomes, budget, settings } = useFinance();
  const snap = computeInsightsSnapshot(expenses, incomes, budget);
  const fmt = (v: number) => formatCurrency(v, settings.currency);

  const features = [
    {
      icon: TrendingDown,
      accent: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
      title: 'Smart Expense & Income Tracking',
      desc: 'Log daily expenses and multi-source revenues with instant search, category filters, and automatic LocalStorage persistence.',
    },
    {
      icon: PiggyBank,
      accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
      title: 'Budget Planner & Overspend Alerts',
      desc: 'Set monthly overall and category-wise limits with live utilization bars and real-time warnings before overspending spirals.',
    },
    {
      icon: Calculator,
      accent: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
      title: 'Business Profit Calculator',
      desc: 'Compute Gross Profit, Net Profit, and Profit Margin % from Revenue, COGS, Operating, and Other expenses—and save scenarios.',
    },
    {
      icon: Bot,
      accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
      title: 'AI Financial Assistant (Demo Engine)',
      desc: 'Interactive rule-based AI advisor grounded in your actual transaction data, structured cleanly for future live LLM API integration.',
    },
    {
      icon: Sparkles,
      accent: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
      title: 'Automated Financial Insights',
      desc: 'Spot highest spending categories, month-over-month expense trends, income growth, and concrete 15% savings opportunities.',
    },
    {
      icon: FileSpreadsheet,
      accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
      title: 'Monthly Reports & CSV Export',
      desc: 'Filter comprehensive monthly profit & category statements and export clean, ready-to-share CSV reports in one click.',
    },
  ];

  const audiences = [
    {
      icon: GraduationCap,
      title: 'Students',
      desc: 'Track stipends, hostel & education costs, and build lifelong saving discipline early.',
    },
    {
      icon: UserCheck,
      title: 'Individuals & Freelancers',
      desc: 'Separate gig income from living bills and forecast monthly cashflow effortlessly.',
    },
    {
      icon: Store,
      title: 'Small Business Owners',
      desc: 'Monitor COGS, operating burn, net margins, and category budgets in one command center.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#061124] text-white flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#061124]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/25">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-display font-bold text-lg tracking-tight text-white">
                FinSmart <span className="text-emerald-400">AI</span>
              </span>
              <span className="hidden sm:inline-block ml-2 text-[11px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-slate-300 font-medium">
                Business &amp; Expense Analyzer
              </span>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-300 whitespace-nowrap">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#about" className="hover:text-white transition-colors">
              About
            </a>
            <button
              type="button"
              onClick={() => onJumpToSection('profit')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Profit Calculator
            </button>
            <button
              type="button"
              onClick={() => onJumpToSection('assistant')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              AI Assistant
            </button>
          </nav>

          <button
            type="button"
            onClick={onGetStarted}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition-all shadow-lg shadow-emerald-500/20 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Launch App
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-14 pb-20 lg:pt-20 lg:pb-28">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full bg-emerald-500/15 blur-3xl" />
          <div className="absolute top-12 right-0 w-[28rem] h-[28rem] rounded-full bg-blue-600/20 blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6 animate-fade-up">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/25 text-emerald-300 text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5" />
              AI FOR BUSINESS &amp; FINTECH HACKATHON EDITION
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] text-white">
              Smarter Money Decisions.{' '}
              <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-sky-400 bg-clip-text text-transparent">
                Better Business Growth.
              </span>
            </h1>

            <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-xl">
              <strong className="text-white">FinSmart AI</strong> empowers students,
              individuals, and small business owners to track every rupee, control
              category budgets, calculate net profit margins, and uncover instant
              AI-driven savings insights—all offline-ready in your browser.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={onGetStarted}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-base shadow-xl shadow-emerald-500/25 transition-all cursor-pointer"
              >
                Get Started
                <ArrowRight className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => onJumpToSection('assistant')}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-sm transition-all cursor-pointer"
              >
                <Bot className="w-4 h-4 text-emerald-400" />
                Try AI Financial Assistant
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-3 text-xs sm:text-sm text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Realistic sample data pre-loaded
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                100% LocalStorage persisted
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-emerald-400" />
                Live Recharts analytics
              </span>
            </div>
          </div>

          {/* Interactive Live Preview Card */}
          <div className="lg:col-span-6 animate-fade-up">
            <div className="rounded-2xl bg-gradient-to-b from-[#0E1E3A] to-[#09152B] border border-white/15 shadow-2xl p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                    Live Workspace Snapshot
                  </p>
                  <h2 className="font-display text-lg font-bold text-white mt-0.5">
                    {settings.profile.businessName} · {snap.currentMonthLabel}
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse-soft" />
                  Synced
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="rounded-xl bg-white/5 border border-white/10 p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Monthly Income</span>
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                  </div>
                  <p className="font-display text-xl font-bold text-emerald-400 mt-2 tabular-nums">
                    {fmt(snap.currentIncome)}
                  </p>
                </div>

                <div className="rounded-xl bg-white/5 border border-white/10 p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Monthly Expenses</span>
                    <TrendingDown className="w-4 h-4 text-rose-400" />
                  </div>
                  <p className="font-display text-xl font-bold text-rose-400 mt-2 tabular-nums">
                    {fmt(snap.currentExpenses)}
                  </p>
                </div>

                <div className="rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-400/25 p-4">
                  <div className="flex items-center justify-between text-xs text-emerald-200">
                    <span>Net Profit</span>
                    <Wallet className="w-4 h-4 text-emerald-300" />
                  </div>
                  <p className="font-display text-xl font-bold text-white mt-2 tabular-nums">
                    {fmt(snap.currentNetProfit)}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-medium">
                    Monthly Budget Utilization ({snap.overallBudgetUtilization.toFixed(0)}%)
                  </span>
                  <span className="text-slate-300 tabular-nums">
                    {fmt(snap.currentExpenses)} / {fmt(budget.monthlyBudget)}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      snap.overallBudgetExceeded
                        ? 'bg-rose-500'
                        : snap.overallBudgetUtilization > 80
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                    style={{ width: `${Math.min(100, snap.overallBudgetUtilization)}%` }}
                  />
                </div>
                <p className="text-xs text-slate-400">
                  Top spend category:{' '}
                  <strong className="text-white">
                    {snap.highestCategory ? snap.highestCategory.category : 'N/A'}
                  </strong>{' '}
                  {snap.overBudgetCategories.length > 0 && (
                    <span className="text-rose-300">
                      · {snap.overBudgetCategories.length} budget alert(s) active
                    </span>
                  )}
                </p>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => onJumpToSection('dashboard')}
                  className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 cursor-pointer"
                >
                  Open Full Interactive Dashboard
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToSection('budget')}
                  className="text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
                >
                  Review Budget Alerts →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="bg-white text-slate-900 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">
              Complete FinTech Suite
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0A1628] mt-2">
              Everything You Need to Master Cashflow &amp; Profitability
            </h2>
            <p className="text-slate-600 mt-3 text-base">
              Built with real-time charts, validated financial calculators, smart budget
              alerts, and an AI advisor tailored to your numbers.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="group rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:shadow-xl hover:border-slate-300 transition-all p-6"
                >
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-4 ${f.accent}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-lg text-[#0A1628]">
                    {f.title}
                  </h3>
                  <p className="text-slate-600 text-sm leading-relaxed mt-2">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="bg-[#0A1628] text-white py-20 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-5">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              About FinSmart AI
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight">
              Built for the Next Generation of Builders &amp; Earners
            </h2>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Managing finances shouldn&apos;t require messy spreadsheets or expensive
              enterprise accounting tools. FinSmart AI unifies personal budgeting and
              small-business profit intelligence into one fast, transparent interface.
            </p>
            <p className="text-slate-400 text-sm leading-relaxed">
              Designed for the 8-Hour College Hackathon under the theme{' '}
              <strong className="text-white">&ldquo;AI for Business &amp; FinTech&rdquo;</strong>,
              this application runs completely in your browser using LocalStorage and
              features an extensible rule-based AI engine ready to plug into live LLM
              APIs.
            </p>
            <button
              type="button"
              onClick={onGetStarted}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-all cursor-pointer"
            >
              Start Analyzing Now
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-3 gap-5">
            {audiences.map((aud) => {
              const Icon = aud.icon;
              return (
                <div
                  key={aud.title}
                  className="rounded-2xl bg-white/5 border border-white/10 p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-400 mb-4">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display font-bold text-base text-white">
                      {aud.title}
                    </h3>
                    <p className="text-slate-300 text-sm mt-2 leading-relaxed">
                      {aud.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#050D1C] border-t border-white/10 py-10 text-slate-400 text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-500 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-slate-950" />
            </div>
            <span className="font-display font-bold text-white">FinSmart AI</span>
            <span className="text-slate-500">·</span>
            <span>Smarter Money Decisions. Better Business Growth.</span>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs">
            <button
              type="button"
              onClick={onGetStarted}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => onJumpToSection('profit')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Profit Calculator
            </button>
            <button
              type="button"
              onClick={() => onJumpToSection('assistant')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              AI Assistant (Demo)
            </button>
            <span className="text-slate-500">
              AI for Business &amp; FinTech Hackathon
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
