import type { ThemeMode } from '../types/finance';

export function getThemeClasses(theme: ThemeMode) {
  const isDark = theme === 'dark-navy';
  return {
    isDark,
    card: isDark
      ? 'bg-[#0D1A33] border border-slate-800/90 text-slate-100 shadow-lg shadow-black/20'
      : 'bg-white border border-slate-200/80 text-slate-900 shadow-sm',
    subCard: isDark
      ? 'bg-[#122241] border border-slate-700/70 text-slate-100'
      : 'bg-slate-50 border border-slate-200/70 text-slate-900',
    mutedText: isDark ? 'text-slate-400' : 'text-slate-500',
    labelText: isDark ? 'text-slate-300' : 'text-slate-700',
    input: isDark
      ? 'bg-[#091327] border border-slate-700 text-white placeholder-slate-500 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20'
      : 'bg-white border border-slate-300 text-slate-900 placeholder-slate-400 focus:border-[#0B1730] focus:ring-2 focus:ring-emerald-500/20',
    tableHeader: isDark
      ? 'bg-[#091327] text-slate-400 border-b border-slate-800'
      : 'bg-slate-50 text-slate-500 border-b border-slate-200',
    tableRow: isDark
      ? 'border-b border-slate-800/70 hover:bg-white/[0.03]'
      : 'border-b border-slate-100 hover:bg-slate-50/80',
    chartGrid: isDark ? '#1E293B' : '#E2E8F0',
    chartAxis: isDark ? '#94A3B8' : '#64748B',
    tooltipBg: isDark ? '#0B1730' : '#FFFFFF',
    tooltipBorder: isDark ? '#334155' : '#E2E8F0',
    tooltipText: isDark ? '#F8FAFC' : '#0F172A',
  };
}
