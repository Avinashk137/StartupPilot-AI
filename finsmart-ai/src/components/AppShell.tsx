import React, { useState } from 'react';
import {
  BarChart3,
  Bot,
  Calculator,
  FileSpreadsheet,
  Home,
  LayoutDashboard,
  Menu,
  Moon,
  PiggyBank,
  Settings,
  Sparkles,
  Sun,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import type { NavSection } from '../types/finance';

interface AppShellProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onBackToLanding: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'expenses', label: 'Expenses', icon: TrendingDown },
  { id: 'income', label: 'Income', icon: TrendingUp },
  { id: 'budget', label: 'Budget Planner', icon: PiggyBank },
  { id: 'profit', label: 'Profit Calculator', icon: Calculator },
  { id: 'assistant', label: 'AI Assistant', icon: Bot },
  { id: 'insights', label: 'Financial Insights', icon: Sparkles },
  { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AppShell({
  activeSection,
  onSelectSection,
  onBackToLanding,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { settings, updateSettings } = useFinance();

  const isDarkCanvas = settings.theme === 'dark-navy';

  const handleToggleTheme = () => {
    const nextTheme = isDarkCanvas ? 'navy-white' : 'dark-navy';
    updateSettings({ ...settings, theme: nextTheme });
  };

  const activeItem = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#07142B] via-[#0B1D3D] to-[#08152E] text-white">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={onBackToLanding}
          className="flex items-center gap-2.5 text-left group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/25">
            <BarChart3 className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-display font-bold text-base leading-tight text-white group-hover:text-emerald-300 transition-colors">
              FinSmart <span className="text-emerald-400">AI</span>
            </div>
            <div className="text-[11px] text-slate-400 leading-tight">
              Smart FinTech Suite
            </div>
          </div>
        </button>

        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.id === activeSection;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                if (isMobile) setMobileOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-semibold shadow-lg shadow-emerald-500/20'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon
                className={`w-4.5 h-4.5 shrink-0 ${
                  active ? 'text-slate-950' : 'text-slate-400'
                }`}
              />
              <span className="truncate">{item.label}</span>
              {item.id === 'assistant' && !active && (
                <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-semibold">
                  AI
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Profile + Landing Switch */}
      <div className="p-3.5 border-t border-white/10 space-y-2.5 shrink-0">
        <div className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-sky-500 flex items-center justify-center text-slate-950 font-bold text-sm shrink-0">
            {settings.profile.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">
              {settings.profile.name}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {settings.profile.businessName}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToLanding}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <Home className="w-3.5 h-3.5" />
          Back to Landing Page
        </button>
      </div>
    </div>
  );

  return (
    <div
      className={`min-h-screen flex transition-colors duration-200 ${
        isDarkCanvas
          ? 'bg-[#060E1E] text-slate-100'
          : 'bg-[#F4F7FB] text-slate-900'
      }`}
    >
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen shadow-xl z-30">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header
          className={`sticky top-0 z-20 h-16 px-4 sm:px-6 lg:px-8 border-b flex items-center justify-between gap-4 backdrop-blur-md ${
            isDarkCanvas
              ? 'bg-[#081327]/90 border-slate-800 text-white'
              : 'bg-white/90 border-slate-200/80 text-slate-900'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className={`lg:hidden p-2 rounded-xl border cursor-pointer ${
                isDarkCanvas
                  ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-lg sm:text-xl truncate">
                {activeItem.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                isDarkCanvas
                  ? 'bg-slate-800 text-emerald-300 border border-slate-700'
                  : 'bg-[#0B1730] text-emerald-300'
              }`}
            >
              Currency: {settings.currency}
            </span>

            <button
              type="button"
              onClick={handleToggleTheme}
              title="Toggle Dark Navy / Light Theme"
              aria-label="Toggle theme"
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                isDarkCanvas
                  ? 'border-slate-700 bg-slate-800/80 text-amber-300 hover:bg-slate-700'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {isDarkCanvas ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
