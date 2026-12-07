import React, { useState } from 'react'
import {
  BrainCircuit,
  Database,
  Home,
  LayoutDashboard,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  UploadCloud,
  X,
} from 'lucide-react'
import { AppView, CurrencyCode, Dataset, ThemeMode } from '../types/analytics'
import { BrandLogo } from './BrandLogo'

interface SidebarLayoutProps {
  activeView: AppView
  onNavigate: (view: AppView) => void
  datasets: Dataset[]
  activeDataset: Dataset
  onSelectDataset: (id: string) => void
  theme: ThemeMode
  onToggleTheme: () => void
  currency: CurrencyCode
  onChangeCurrency: (c: CurrencyCode) => void
  children: React.ReactNode
}

const NAV_ITEMS: { id: AppView; label: string; icon: React.ComponentType<{ className?: string }>; badge?: string }[] = [
  { id: 'dashboard', label: 'Main Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Data Upload', icon: UploadCloud },
  { id: 'insights', label: 'AI Insights', icon: BrainCircuit, badge: 'AI' },
  { id: 'datasets', label: 'Saved Datasets', icon: Database },
]

export const SidebarLayout: React.FC<SidebarLayoutProps> = ({
  activeView,
  onNavigate,
  datasets,
  activeDataset,
  onSelectDataset,
  theme,
  onToggleTheme,
  currency,
  onChangeCurrency,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const isDark = theme === 'navy-dark'

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between px-4 py-5 border-b border-white/10">
          {!collapsed && <BrandLogo size="md" lightText={true} />}
          {collapsed && (
            <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-white font-bold">
              IP
            </div>
          )}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:inline-flex rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-3 py-4 space-y-1.5">
          {!collapsed && (
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Analytics Suite
            </p>
          )}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activeView === item.id
            return (
              <button
                key={item.id}
                onClick={() => {
                  onNavigate(item.id)
                  setMobileOpen(false)
                }}
                className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600/90 to-violet-600/90 text-white shadow-lg shadow-indigo-600/25'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
                title={collapsed ? item.label : undefined}
              >
                <div className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </div>
                {!collapsed && item.badge && (
                  <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-bold text-indigo-100">
                    {item.badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      <div className="p-3 border-t border-white/10 space-y-2">
        {!collapsed && (
          <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Active Source</p>
            <p className="text-xs font-semibold text-white truncate mt-1">{activeDataset.name}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {activeDataset.rows.length} rows · {activeDataset.columns.length} cols
            </p>
          </div>
        )}
        <button
          onClick={() => onNavigate('landing')}
          className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          title="Back to Landing Page"
        >
          <Home className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Landing Page</span>}
        </button>
      </div>
    </div>
  )

  return (
    <div
      className={`min-h-screen flex transition-colors duration-300 ${
        isDark ? 'bg-[#060B18] text-white' : 'bg-[#F4F7FC] text-slate-900'
      }`}
    >
      {/* Desktop Sidebar (Always Dark Navy Brand Anchor) */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[#091024] border-r border-white/10 transition-all duration-300 sticky top-0 h-screen ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-72 bg-[#091024] border-r border-white/10 h-full">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header
          className={`sticky top-0 z-30 border-b backdrop-blur-xl px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3 ${
            isDark
              ? 'bg-[#060B18]/85 border-white/10'
              : 'bg-white/90 border-slate-200 shadow-xs'
          }`}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className={`lg:hidden rounded-xl p-2 border cursor-pointer ${
                isDark ? 'border-white/15 bg-white/5 text-white' : 'border-slate-200 bg-white text-slate-700'
              }`}
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className={`text-base sm:text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {activeView === 'dashboard' && 'Analytics Overview'}
                {activeView === 'upload' && 'CSV Data Ingestion & Profiling'}
                {activeView === 'insights' && 'AI Insights & Anomaly Explorer'}
                {activeView === 'datasets' && 'Saved Datasets & Preferences'}
              </h1>
              <p className={`text-xs hidden sm:block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Turn Your Data Into Powerful Insights
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Active Dataset Switcher */}
            <div className="flex items-center gap-2">
              <label htmlFor="dataset-switcher" className="sr-only">
                Active Dataset
              </label>
              <select
                id="dataset-switcher"
                value={activeDataset.id}
                onChange={(e) => onSelectDataset(e.target.value)}
                className={`rounded-xl border px-3 py-2 text-xs sm:text-sm font-medium outline-none transition-colors cursor-pointer max-w-[200px] sm:max-w-[240px] ${
                  isDark
                    ? 'bg-[#0E1730] border-white/15 text-white focus:border-indigo-400'
                    : 'bg-white border-slate-200 text-slate-800 focus:border-indigo-500'
                }`}
              >
                {datasets.map((ds) => (
                  <option key={ds.id} value={ds.id}>
                    {ds.source === 'uploaded' ? '★ ' : ''}
                    {ds.name} ({ds.rows.length})
                  </option>
                ))}
              </select>
            </div>

            {/* Currency Switcher */}
            <select
              aria-label="Currency"
              value={currency}
              onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
              className={`rounded-xl border px-2.5 py-2 text-xs font-semibold outline-none cursor-pointer ${
                isDark
                  ? 'bg-[#0E1730] border-white/15 text-slate-200'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              <option value="USD">USD ($)</option>
              <option value="INR">INR (₹)</option>
              <option value="EUR">EUR (€)</option>
            </select>

            {/* Theme Toggle */}
            <button
              onClick={onToggleTheme}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                isDark
                  ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                  : 'border-slate-200 bg-slate-100 text-slate-800 hover:bg-slate-200'
              }`}
              title="Toggle Dark Navy / Crisp White Theme"
            >
              {isDark ? <Sun className="h-3.5 w-3.5 text-amber-300" /> : <Moon className="h-3.5 w-3.5 text-indigo-600" />}
              <span className="hidden sm:inline">{isDark ? 'White Mode' : 'Navy Mode'}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  )
}
