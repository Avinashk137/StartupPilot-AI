import React from 'react'
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Layers,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UploadCloud,
  Users,
  Zap,
} from 'lucide-react'
import { Area, AreaChart, ResponsiveContainer, Tooltip } from 'recharts'
import { AppView } from '../types/analytics'
import { BrandLogo } from './BrandLogo'

interface LandingPageProps {
  onGetStarted: (targetView?: AppView) => void
  savedDatasetCount: number
}

const HERO_PREVIEW_DATA = [
  { month: 'Jul', rev: 34 },
  { month: 'Aug', rev: 41 },
  { month: 'Sep', rev: 39 },
  { month: 'Oct', rev: 52 },
  { month: 'Nov', rev: 68 },
  { month: 'Dec', rev: 79 },
]

const FEATURES = [
  {
    icon: UploadCloud,
    title: 'Instant CSV Drag & Drop',
    desc: 'Upload any raw CSV file with PapaParse streaming, automatic validation, and zero backend setup required.',
    accent: 'from-blue-500 to-cyan-400',
  },
  {
    icon: Layers,
    title: 'Auto-Schema & Column Detection',
    desc: 'Automatically classifies dates, currencies, metrics, and categories while calculating dataset completeness.',
    accent: 'from-indigo-500 to-violet-500',
  },
  {
    icon: BarChart3,
    title: 'Interactive Visual Dashboards',
    desc: 'Dynamic Recharts trend lines, category donuts, and regional bars that react instantly to date and segment filters.',
    accent: 'from-violet-500 to-fuchsia-500',
  },
  {
    icon: BrainCircuit,
    title: 'AI Insights & Natural Language Q&A',
    desc: 'Generate executive summaries, Pareto concentration alerts, and ask plain-English questions about your dataset.',
    accent: 'from-blue-600 to-indigo-500',
  },
  {
    icon: Zap,
    title: 'Z-Score Anomaly Detection',
    desc: 'Automatically flags statistical spikes and drops across records so teams spot wins or data errors early.',
    accent: 'from-amber-500 to-orange-500',
  },
  {
    icon: Database,
    title: 'LocalStorage Persistence & Export',
    desc: 'Save cleaned datasets and dashboard preferences locally in your browser and export insights reports anytime.',
    accent: 'from-emerald-500 to-teal-400',
  },
]

const STEPS = [
  {
    step: '01',
    title: 'Upload CSV or Choose Sample Data',
    desc: 'Drag and drop your spreadsheet or launch instantly with realistic SaaS, E-Commerce, or University datasets.',
    icon: FileSpreadsheet,
  },
  {
    step: '02',
    title: 'Auto-Profile & Clean Missing Values',
    desc: 'InsightPulse AI detects column types, validates rows, flags missing cells, and cleans data in one click.',
    icon: ShieldCheck,
  },
  {
    step: '03',
    title: 'Explore KPIs & Interactive Charts',
    desc: 'Filter by custom date ranges, categories, and regions to uncover revenue trends and top-performing markets.',
    icon: TrendingUp,
  },
  {
    step: '04',
    title: 'Unlock AI Insights & Decision Reports',
    desc: 'Review automated recommendations, inspect outliers, query your data in plain English, and export results.',
    icon: Sparkles,
  },
]

export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted, savedDatasetCount }) => {
  return (
    <div className="min-h-screen bg-[#060B18] text-white relative overflow-hidden">
      {/* Ambient Background Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-36 -left-32 h-[480px] w-[480px] rounded-full bg-blue-600/20 blur-[130px] animate-pulse-glow" />
        <div className="absolute top-1/4 -right-32 h-[520px] w-[520px] rounded-full bg-violet-600/20 blur-[140px] animate-pulse-glow" />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#060B18]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 py-4">
          <BrandLogo size="md" />
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#about" className="hover:text-white transition-colors">
              About
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <button
              onClick={() => onGetStarted('upload')}
              className="hidden sm:inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-white hover:bg-white/10 transition-all cursor-pointer"
            >
              <UploadCloud className="h-4 w-4 text-blue-400" />
              Upload CSV
            </button>
            <button
              onClick={() => onGetStarted('dashboard')}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 hover:brightness-110 transition-all cursor-pointer"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-7 animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5 text-violet-400" />
              <span>AI-Powered Data Analytics & Insights Platform</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-white">
              Turn Your Data Into{' '}
              <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-violet-400 bg-clip-text text-transparent">
                Powerful Insights.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              InsightPulse AI empowers students, startups, businesses, and organizations to upload raw CSV datasets,
              auto-detect schemas, visualize revenue and regional trends, and uncover actionable AI recommendations in seconds.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                onClick={() => onGetStarted('dashboard')}
                className="inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 px-6 py-3.5 text-base font-semibold text-white shadow-xl shadow-indigo-600/30 hover:scale-[1.02] hover:brightness-110 transition-all cursor-pointer"
              >
                Get Started
                <ArrowRight className="h-5 w-5" />
              </button>
              <button
                onClick={() => onGetStarted('upload')}
                className="inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 text-base font-semibold text-white hover:bg-white/10 transition-all cursor-pointer"
              >
                <UploadCloud className="h-5 w-5 text-violet-400" />
                Upload Your CSV
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10 max-w-lg">
              <div>
                <p className="text-2xl font-bold text-white">100%</p>
                <p className="text-xs text-slate-400 mt-0.5">Client-Side Privacy</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white">&lt; 1s</p>
                <p className="text-xs text-slate-400 mt-0.5">CSV Auto-Profiling</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{3 + savedDatasetCount}</p>
                <p className="text-xs text-slate-400 mt-0.5">Ready Datasets</p>
              </div>
            </div>
          </div>

          {/* Interactive Hero Preview Card */}
          <div className="lg:col-span-6 animate-float-slow">
            <div className="relative rounded-2xl border border-white/15 bg-[#0D1428]/90 p-5 sm:p-6 shadow-2xl shadow-indigo-950/60 backdrop-blur-xl">
              <div className="absolute -inset-0.5 rounded-2xl bg-gradient-to-r from-blue-500/20 via-indigo-500/20 to-violet-500/20 -z-10 blur-xl" />

              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-medium text-slate-400">Live Executive Preview · Global SaaS 2026</span>
                </div>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 border border-emerald-500/30">
                  +28.4% Growth
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 my-4">
                <div className="rounded-xl bg-white/5 border border-white/10 p-3.5">
                  <p className="text-[11px] font-medium text-slate-400">Total Revenue</p>
                  <p className="text-xl font-bold text-white mt-1">$482,910</p>
                  <p className="text-[11px] text-emerald-400 mt-1">↑ 24.8% vs prev</p>
                </div>
                <div className="rounded-xl bg-white/5 border border-white/10 p-3.5">
                  <p className="text-[11px] font-medium text-slate-400">Total Records</p>
                  <p className="text-xl font-bold text-white mt-1">96 Rows</p>
                  <p className="text-[11px] text-blue-400 mt-1">100% clean schema</p>
                </div>
                <div className="col-span-2 sm:col-span-1 rounded-xl bg-white/5 border border-white/10 p-3.5">
                  <p className="text-[11px] font-medium text-slate-400">Avg Deal Value</p>
                  <p className="text-xl font-bold text-white mt-1">$5,030</p>
                  <p className="text-[11px] text-violet-400 mt-1">Enterprise AI #1</p>
                </div>
              </div>

              <div className="rounded-xl bg-[#080D1C] border border-white/10 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-200">Revenue Velocity (6M Trend)</span>
                  <span className="text-[11px] text-indigo-300">Auto-computed</span>
                </div>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={HERO_PREVIEW_DATA}>
                      <defs>
                        <linearGradient id="heroGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.55} />
                          <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          borderColor: 'rgba(255,255,255,0.12)',
                          borderRadius: '10px',
                          fontSize: '12px',
                        }}
                        formatter={(v: number) => [`$${v}K`, 'Revenue']}
                      />
                      <Area
                        type="monotone"
                        dataKey="rev"
                        stroke="#8B5CF6"
                        strokeWidth={2.8}
                        fill="url(#heroGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-xl bg-gradient-to-r from-blue-500/15 to-violet-500/15 border border-indigo-400/25 px-4 py-3">
                <BrainCircuit className="h-5 w-5 text-violet-400 shrink-0" />
                <p className="text-xs text-slate-200 leading-snug">
                  <span className="font-semibold text-white">AI Insight:</span> North America leads volume at 34.2% share, while Q4 Enterprise BI deals surged 2.6× above mean.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 border-t border-white/10">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-bold tracking-widest uppercase text-blue-400">Platform Capabilities</span>
          <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-white">
            Everything Needed to Decode Complex Data
          </h2>
          <p className="mt-3 text-slate-400 text-sm sm:text-base">
            From CSV ingestion and schema profiling to interactive dashboards and automated AI storytelling.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((feat) => {
            const Icon = feat.icon
            return (
              <div
                key={feat.title}
                className="group rounded-2xl border border-white/10 bg-[#0C1326]/90 p-6 hover:border-indigo-400/40 hover:-translate-y-1 transition-all duration-300"
              >
                <div
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${feat.accent} shadow-lg mb-4`}
                >
                  <Icon className="h-5 w-5 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-white group-hover:text-blue-300 transition-colors">
                  {feat.title}
                </h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{feat.desc}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 border-t border-white/10">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-bold tracking-widest uppercase text-violet-400">Workflow</span>
          <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-white">How InsightPulse AI Works</h2>
          <p className="mt-3 text-slate-400 text-sm sm:text-base">
            Go from raw spreadsheet to boardroom-ready analytics in four streamlined steps.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {STEPS.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.step}
                className="relative rounded-2xl border border-white/10 bg-white/[0.03] p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-xs font-bold tracking-wider px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-400/25">
                      STEP {item.step}
                    </span>
                    <Icon className="h-5 w-5 text-blue-400" />
                  </div>
                  <h3 className="text-base font-semibold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 border-t border-white/10">
        <div className="rounded-3xl border border-white/15 bg-gradient-to-br from-[#0E1730] via-[#0B1224] to-[#13112E] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/10 border border-blue-400/25 px-3 py-1 text-xs font-semibold text-blue-300">
              <Users className="h-3.5 w-3.5" />
              About InsightPulse AI
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-white">
              Built to Democratize Decision Intelligence
            </h2>
            <p className="text-slate-300 leading-relaxed text-sm sm:text-base">
              Designed for students analyzing research cohorts, small businesses tracking sales, and organizations
              auditing multi-region operations, InsightPulse AI removes the friction of complex BI setups. All data
              parsing, profiling, anomaly detection, and insight synthesis run right in your browser with persistent LocalStorage.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {[
                'Zero-setup browser analytics engine',
                'Supports arbitrary CSV schemas',
                'Interactive date, category & region slicing',
                'One-click missing value cleaning & export',
              ].map((point) => (
                <div key={point} className="flex items-center gap-2 text-sm text-slate-200">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>{point}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-violet-300">Ready to Analyze?</p>
              <h3 className="text-xl font-bold text-white mt-1">Launch the Interactive Platform</h3>
              <p className="text-sm text-slate-400 mt-2">
                Explore preloaded business & university datasets or drop your own CSV file to see instant KPIs and AI insights.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  onClick={() => onGetStarted('dashboard')}
                  className="inline-flex items-center gap-2 rounded-xl bg-white text-slate-950 px-5 py-2.5 text-sm font-bold hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Open Dashboard
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  onClick={() => onGetStarted('insights')}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-violet-400" />
                  AI Insights
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-[#050914]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center md:items-start gap-2">
            <BrandLogo size="sm" />
            <p className="text-xs text-slate-400">Turn Your Data Into Powerful Insights.</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
            {['React', 'TypeScript', 'Tailwind CSS', 'Recharts', 'PapaParse', 'LocalStorage'].map((tech) => (
              <span key={tech} className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-slate-300">
                {tech}
              </span>
            ))}
          </div>

          <p className="text-xs text-slate-500">
            © 2026 InsightPulse AI · Data Analytics & Insights Hackathon Edition
          </p>
        </div>
      </footer>
    </div>
  )
}
