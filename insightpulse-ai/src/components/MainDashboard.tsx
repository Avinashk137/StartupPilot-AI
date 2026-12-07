import React, { useMemo, useState } from 'react'
import {
  Activity,
  ArrowDownRight,
  ArrowUpDown,
  ArrowUpRight,
  BrainCircuit,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Database,
  DollarSign,
  Filter,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  TrendingUp,
  UploadCloud,
} from 'lucide-react'
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AppView, CurrencyCode, DashboardFilters, Dataset, DatePreset, ThemeMode } from '../types/analytics'
import {
  computeCategoryDistribution,
  computeKPIs,
  computeRegionalPerformance,
  computeTrendSeries,
  filterDatasetRows,
  formatCurrency,
  getDatasetDateBounds,
  getFilterOptions,
} from '../utils/analyticsEngine'

interface MainDashboardProps {
  dataset: Dataset
  allDatasets: Dataset[]
  onSelectDataset: (id: string) => void
  onNavigate: (view: AppView) => void
  currency: CurrencyCode
  theme: ThemeMode
  compactTable: boolean
}

const PIE_COLORS = ['#6366F1', '#8B5CF6', '#3B82F6', '#06B6D4', '#10B981', '#F59E0B']

export const MainDashboard: React.FC<MainDashboardProps> = ({
  dataset,
  allDatasets,
  onSelectDataset,
  onNavigate,
  currency,
  theme,
  compactTable,
}) => {
  const isDark = theme === 'navy-dark'
  const dateBounds = useMemo(() => getDatasetDateBounds(dataset), [dataset])
  const filterOptions = useMemo(() => getFilterOptions(dataset), [dataset])

  const [filters, setFilters] = useState<DashboardFilters>({
    datePreset: 'all',
    customStart: '',
    customEnd: '',
    category: 'All',
    region: 'All',
    search: '',
  })

  const [page, setPage] = useState(1)
  const [sortCol, setSortCol] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const pageSize = compactTable ? 10 : 7

  const filteredRows = useMemo(() => filterDatasetRows(dataset, filters), [dataset, filters])
  const trendData = useMemo(() => computeTrendSeries(dataset, filteredRows), [dataset, filteredRows])
  const categoryData = useMemo(() => computeCategoryDistribution(dataset, filteredRows), [dataset, filteredRows])
  const regionData = useMemo(() => computeRegionalPerformance(dataset, filteredRows), [dataset, filteredRows])
  const kpis = useMemo(
    () => computeKPIs(dataset, filteredRows, trendData, categoryData, regionData),
    [dataset, filteredRows, trendData, categoryData, regionData],
  )

  const sortedRows = useMemo(() => {
    if (!sortCol) return filteredRows
    return [...filteredRows].sort((a, b) => {
      const av = a[sortCol]
      const bv = b[sortCol]
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av
      }
      const as = String(av ?? '')
      const bs = String(bv ?? '')
      return sortDir === 'asc' ? as.localeCompare(bs) : bs.localeCompare(as)
    })
  }, [filteredRows, sortCol, sortDir])

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginatedRows = sortedRows.slice((safePage - 1) * pageSize, safePage * pageSize)

  const cardSurface = isDark
    ? 'bg-[#0C1428]/90 border-white/10 text-white'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm'
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500'
  const gridStroke = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'
  const tickColor = isDark ? '#94A3B8' : '#64748B'
  const tooltipStyle = {
    backgroundColor: isDark ? '#0B1224' : '#FFFFFF',
    borderColor: isDark ? 'rgba(255,255,255,0.14)' : '#E2E8F0',
    borderRadius: '12px',
    color: isDark ? '#FFFFFF' : '#0F172A',
    fontSize: '12px',
    boxShadow: '0 10px 30px rgba(0,0,0,0.25)',
  }

  const resetFilters = () => {
    setFilters({
      datePreset: 'all',
      customStart: '',
      customEnd: '',
      category: 'All',
      region: 'All',
      search: '',
    })
    setPage(1)
  }

  const handleSort = (colName: string) => {
    if (sortCol === colName) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortCol(colName)
      setSortDir('desc')
    }
    setPage(1)
  }

  const numericCols = dataset.columns.filter((c) => c.type === 'numeric' || c.type === 'currency').length
  const categoricalCols = dataset.columns.filter((c) => c.type === 'categorical' || c.type === 'text').length
  const dateCols = dataset.columns.filter((c) => c.type === 'date').length

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Interactive Filter Toolbar */}
      <section className={`rounded-2xl border p-4 sm:p-5 ${cardSurface}`}>
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold mr-1 ${mutedText}`}>
              <Calendar className="h-3.5 w-3.5 text-blue-400" />
              Date Range:
            </span>
            {(
              [
                { id: 'all', label: 'All Time' },
                { id: '30d', label: 'Last 30D' },
                { id: '90d', label: 'Last 90D' },
                { id: '180d', label: 'Last 6M' },
                { id: 'custom', label: 'Custom' },
              ] as { id: DatePreset; label: string }[]
            ).map((preset) => {
              const active = filters.datePreset === preset.id
              return (
                <button
                  key={preset.id}
                  onClick={() => {
                    setFilters((f) => ({ ...f, datePreset: preset.id }))
                    setPage(1)
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                      : isDark
                        ? 'bg-white/5 text-slate-300 hover:bg-white/10'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {filters.datePreset === 'custom' && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={filters.customStart}
                  onChange={(e) => {
                    setFilters((f) => ({ ...f, customStart: e.target.value }))
                    setPage(1)
                  }}
                  className={`rounded-xl border px-2.5 py-1.5 text-xs outline-none ${
                    isDark ? 'bg-[#080E1F] border-white/15 text-white' : 'bg-white border-slate-300 text-slate-800'
                  }`}
                />
                <span className={`text-xs ${mutedText}`}>to</span>
                <input
                  type="date"
                  value={filters.customEnd}
                  onChange={(e) => {
                    setFilters((f) => ({ ...f, customEnd: e.target.value }))
                    setPage(1)
                  }}
                  className={`rounded-xl border px-2.5 py-1.5 text-xs outline-none ${
                    isDark ? 'bg-[#080E1F] border-white/15 text-white' : 'bg-white border-slate-300 text-slate-800'
                  }`}
                />
              </div>
            )}

            {filterOptions.categories.length > 1 && (
              <div className="flex items-center gap-1.5">
                <Filter className={`h-3.5 w-3.5 ${mutedText}`} />
                <select
                  aria-label="Filter by category"
                  value={filters.category}
                  onChange={(e) => {
                    setFilters((f) => ({ ...f, category: e.target.value }))
                    setPage(1)
                  }}
                  className={`rounded-xl border px-2.5 py-1.5 text-xs font-medium outline-none cursor-pointer ${
                    isDark ? 'bg-[#080E1F] border-white/15 text-white' : 'bg-white border-slate-200 text-slate-800'
                  }`}
                >
                  {filterOptions.categories.map((cat) => (
                    <option key={cat} value={cat}>
                      Category: {cat}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {filterOptions.regions.length > 1 && (
              <select
                aria-label="Filter by region"
                value={filters.region}
                onChange={(e) => {
                  setFilters((f) => ({ ...f, region: e.target.value }))
                  setPage(1)
                }}
                className={`rounded-xl border px-2.5 py-1.5 text-xs font-medium outline-none cursor-pointer ${
                  isDark ? 'bg-[#080E1F] border-white/15 text-white' : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                {filterOptions.regions.map((reg) => (
                  <option key={reg} value={reg}>
                    Region: {reg}
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={resetFilters}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                isDark
                  ? 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      </section>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* Total Records */}
        <div className={`rounded-2xl border p-5 relative overflow-hidden transition-transform hover:-translate-y-0.5 ${cardSurface}`}>
          <div className="flex items-start justify-between">
            <div>
              <p className={`text-xs font-semibold uppercase tracking-wider ${mutedText}`}>Total Records</p>
              <p className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
                {kpis.totalRecords.toLocaleString()}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-500/25">
              <Database className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="text-blue-400 font-semibold">{dataset.columns.length} detected columns</span>
            <span className={mutedText}>
              {kpis.filteredOutCount > 0 ? `${kpis.filteredOutCount} filtered out` : 'Full dataset'}
            </span>
          </div>
        </div>

        {/* Total Revenue */}
        <div className={`rounded-2xl border p-5 relative overflow-hidden transition-transform hover:-translate-y-0.5 ${cardSurface}`}>
          <div className="flex items-start justify-between">
            <div>
              <p className={`text-xs font-semibold uppercase tracking-wider ${mutedText}`}>
                Total {dataset.mapping.valueColumn ? dataset.mapping.valueColumn.replace(/_/g, ' ') : 'Revenue'}
              </p>
              <p className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
                {formatCurrency(kpis.totalRevenue, currency)}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-violet-400">
              <Sparkles className="h-3.5 w-3.5" />
              Top: {kpis.topCategory}
            </span>
            <span className={mutedText}>{kpis.topRegion}</span>
          </div>
        </div>

        {/* Average Value */}
        <div className={`rounded-2xl border p-5 relative overflow-hidden transition-transform hover:-translate-y-0.5 ${cardSurface}`}>
          <div className="flex items-start justify-between">
            <div>
              <p className={`text-xs font-semibold uppercase tracking-wider ${mutedText}`}>Average Value</p>
              <p className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
                {formatCurrency(kpis.averageValue, currency)}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-lg shadow-violet-500/25">
              <Activity className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="font-semibold text-fuchsia-400">Per-record mean</span>
            <span className={mutedText}>{dataset.qualityScore}% data quality</span>
          </div>
        </div>

        {/* Growth Percentage */}
        <div className={`rounded-2xl border p-5 relative overflow-hidden transition-transform hover:-translate-y-0.5 ${cardSurface}`}>
          <div className="flex items-start justify-between">
            <div>
              <p className={`text-xs font-semibold uppercase tracking-wider ${mutedText}`}>Growth Percentage</p>
              <p className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2">
                <span>
                  {kpis.growthPercentage >= 0 ? '+' : ''}
                  {kpis.growthPercentage}%
                </span>
              </p>
            </div>
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-lg ${
                kpis.growthPercentage >= 0
                  ? 'bg-gradient-to-br from-emerald-500 to-teal-500 shadow-emerald-500/25'
                  : 'bg-gradient-to-br from-rose-500 to-orange-500 shadow-rose-500/25'
              }`}
            >
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs">
            <span
              className={`inline-flex items-center gap-1 font-semibold ${
                kpis.growthPercentage >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {kpis.growthPercentage >= 0 ? (
                <ArrowUpRight className="h-3.5 w-3.5" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" />
              )}
              {kpis.growthPercentage >= 0 ? 'Upward trend' : 'Downward shift'}
            </span>
            <span className={mutedText}>2nd half vs 1st half</span>
          </div>
        </div>
      </section>

      {/* Primary Charts Grid: Revenue Trend + Category Distribution */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Revenue Trend Line Chart */}
        <div className={`lg:col-span-8 rounded-2xl border p-5 sm:p-6 ${cardSurface}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-base sm:text-lg font-bold">Revenue Trend & Moving Average</h2>
              <p className={`text-xs mt-0.5 ${mutedText}`}>
                Time-series trajectory with 3-period smoothed baseline
              </p>
            </div>
            <span className="rounded-full bg-indigo-500/15 border border-indigo-400/25 px-3 py-1 text-xs font-semibold text-indigo-300">
              {trendData.length} Periods
            </span>
          </div>

          <div className="h-72 sm:h-80 w-full">
            {trendData.length === 0 ? (
              <div className={`h-full flex items-center justify-center text-sm ${mutedText}`}>
                No records match the active filters.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={trendData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revAreaFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366F1" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="period" stroke={tickColor} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke={tickColor}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatCurrency(v, currency, true)}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val: number, name: string) => [formatCurrency(val, currency), name]}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue"
                    stroke="#6366F1"
                    strokeWidth={3}
                    fill="url(#revAreaFill)"
                  />
                  <Line
                    type="monotone"
                    dataKey="movingAvg"
                    name="Moving Avg"
                    stroke="#A855F7"
                    strokeWidth={2.2}
                    strokeDasharray="5 5"
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Category Distribution Pie Chart */}
        <div className={`lg:col-span-4 rounded-2xl border p-5 sm:p-6 flex flex-col ${cardSurface}`}>
          <div className="mb-3">
            <h2 className="text-base sm:text-lg font-bold">Category Distribution</h2>
            <p className={`text-xs mt-0.5 ${mutedText}`}>
              Share by {dataset.mapping.categoryColumn ?? 'segment'}
            </p>
          </div>

          <div className="h-56 w-full">
            {categoryData.length === 0 ? (
              <div className={`h-full flex items-center justify-center text-sm ${mutedText}`}>
                No category data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={3}
                  >
                    {categoryData.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val: number) => [formatCurrency(val, currency), 'Value']}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="mt-2 space-y-2 flex-1">
            {categoryData.slice(0, 5).map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  <span className="truncate font-medium">{item.name}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={mutedText}>{formatCurrency(item.value, currency, true)}</span>
                  <span className="font-bold">{item.share}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Secondary Row: Regional Performance Bar Chart + Data Overview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className={`lg:col-span-7 rounded-2xl border p-5 sm:p-6 ${cardSurface}`}>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base sm:text-lg font-bold">Regional Performance</h2>
              <p className={`text-xs mt-0.5 ${mutedText}`}>
                Value breakdown across {dataset.mapping.regionColumn ?? 'regions'}
              </p>
            </div>
            <span className={`text-xs font-semibold ${mutedText}`}>{regionData.length} Regions</span>
          </div>

          <div className="h-72 w-full">
            {regionData.length === 0 ? (
              <div className={`h-full flex items-center justify-center text-sm ${mutedText}`}>
                No regional breakdown available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={regionData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                  <defs>
                    <linearGradient id="regionBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8B5CF6" />
                      <stop offset="100%" stopColor="#3B82F6" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="region" stroke={tickColor} fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke={tickColor}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatCurrency(v, currency, true)}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val: number) => [formatCurrency(val, currency), 'Revenue']}
                  />
                  <Bar dataKey="revenue" name="Revenue" fill="url(#regionBarGrad)" radius={[8, 8, 0, 0]} maxBarSize={52} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Data Overview Panel */}
        <div className={`lg:col-span-5 rounded-2xl border p-5 sm:p-6 flex flex-col justify-between ${cardSurface}`}>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-violet-400" />
                <h2 className="text-base sm:text-lg font-bold">Data Overview</h2>
              </div>
              <span className="rounded-full bg-emerald-500/15 border border-emerald-400/25 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">
                {dataset.qualityScore}% Clean
              </span>
            </div>

            <p className={`text-xs leading-relaxed ${mutedText}`}>{dataset.description}</p>

            {/* Completeness Progress Bar */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium">Schema Completeness</span>
                <span className="font-bold">{dataset.qualityScore}%</span>
              </div>
              <div className={`h-2 w-full rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-200'}`}>
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-500"
                  style={{ width: `${dataset.qualityScore}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <div className={`rounded-xl p-3 border ${isDark ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <p className={`text-[11px] ${mutedText}`}>Numeric</p>
                <p className="text-lg font-bold mt-0.5">{numericCols}</p>
              </div>
              <div className={`rounded-xl p-3 border ${isDark ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <p className={`text-[11px] ${mutedText}`}>Categories</p>
                <p className="text-lg font-bold mt-0.5">{categoricalCols}</p>
              </div>
              <div className={`rounded-xl p-3 border ${isDark ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <p className={`text-[11px] ${mutedText}`}>Date Cols</p>
                <p className="text-lg font-bold mt-0.5">{dateCols}</p>
              </div>
            </div>

            <div className={`rounded-xl p-3.5 border text-xs space-y-1.5 ${isDark ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
              <div className="flex justify-between">
                <span className={mutedText}>Date Coverage</span>
                <span className="font-semibold">
                  {dateBounds.minDate && dateBounds.maxDate
                    ? `${dateBounds.minDate.toLocaleDateString()} – ${dateBounds.maxDate.toLocaleDateString()}`
                    : 'Non-temporal'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className={mutedText}>Primary Value Field</span>
                <span className="font-semibold">{dataset.mapping.valueColumn ?? 'Row Count'}</span>
              </div>
              <div className="flex justify-between">
                <span className={mutedText}>Top Region</span>
                <span className="font-semibold">{kpis.topRegion}</span>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              onClick={() => onNavigate('insights')}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md hover:brightness-110 transition-all cursor-pointer"
            >
              <BrainCircuit className="h-4 w-4" />
              View AI Insights
            </button>
            <button
              onClick={() => onNavigate('upload')}
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                isDark ? 'border-white/15 bg-white/5 hover:bg-white/10 text-white' : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-800'
              }`}
            >
              <UploadCloud className="h-4 w-4 text-blue-400" />
              Upload CSV
            </button>
          </div>
        </div>
      </section>

      {/* Recent Dataset Table & Saved Registry Strip */}
      <section className={`rounded-2xl border p-5 sm:p-6 ${cardSurface}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base sm:text-lg font-bold">Recent Dataset Records</h2>
            <p className={`text-xs mt-0.5 ${mutedText}`}>
              Showing {paginatedRows.length} of {sortedRows.length} matching records from{' '}
              <span className="font-semibold text-indigo-400">{dataset.name}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className={`h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
              <input
                type="text"
                placeholder="Search records..."
                value={filters.search}
                onChange={(e) => {
                  setFilters((f) => ({ ...f, search: e.target.value }))
                  setPage(1)
                }}
                className={`rounded-xl border pl-9 pr-3 py-2 text-xs outline-none w-52 sm:w-64 ${
                  isDark
                    ? 'bg-[#080E1F] border-white/15 text-white placeholder:text-slate-500 focus:border-indigo-400'
                    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-indigo-500'
                }`}
              />
            </div>
          </div>
        </div>

        {/* Quick Dataset Switcher Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-3">
          <span className={`text-[11px] font-semibold uppercase tracking-wider shrink-0 ${mutedText}`}>
            Recent Datasets:
          </span>
          {allDatasets.map((ds) => {
            const selected = ds.id === dataset.id
            return (
              <button
                key={ds.id}
                onClick={() => {
                  onSelectDataset(ds.id)
                  setPage(1)
                }}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer ${
                  selected
                    ? 'border-indigo-400/50 bg-indigo-500/20 text-indigo-300'
                    : isDark
                      ? 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                }`}
              >
                {ds.name} ({ds.rows.length})
              </button>
            )
          })}
        </div>

        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={isDark ? 'bg-[#080E1F] text-slate-300' : 'bg-slate-100 text-slate-700'}>
                {dataset.columns.map((col) => (
                  <th
                    key={col.name}
                    onClick={() => handleSort(col.name)}
                    className="px-4 py-3 text-xs font-semibold uppercase tracking-wider whitespace-nowrap cursor-pointer select-none hover:text-indigo-400 transition-colors"
                  >
                    <div className="inline-flex items-center gap-1.5">
                      <span>{col.name.replace(/_/g, ' ')}</span>
                      <ArrowUpDown className="h-3 w-3 opacity-60" />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-white/10' : 'divide-slate-200'}`}>
              {paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={dataset.columns.length} className={`px-4 py-10 text-center text-sm ${mutedText}`}>
                    No matching records found. Try clearing your search or date filter.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={`transition-colors ${
                      isDark ? 'hover:bg-white/[0.04]' : 'hover:bg-slate-50'
                    }`}
                  >
                    {dataset.columns.map((col) => {
                      const raw = row[col.name]
                      const isMissing = raw === null || raw === undefined || raw === ''
                      let displayVal = isMissing ? '—' : String(raw)
                      if (!isMissing && col.type === 'currency' && typeof raw === 'number') {
                        displayVal = formatCurrency(raw, currency)
                      }
                      return (
                        <td
                          key={col.name}
                          className={`px-4 ${compactTable ? 'py-2' : 'py-3'} text-xs sm:text-sm whitespace-nowrap ${
                            isMissing ? 'text-amber-400 italic' : ''
                          }`}
                        >
                          {displayVal}
                        </td>
                      )
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="mt-4 flex items-center justify-between text-xs">
          <span className={mutedText}>
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 font-medium disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${
                isDark ? 'border-white/15 bg-white/5 hover:bg-white/10' : 'border-slate-200 bg-white hover:bg-slate-100'
              }`}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 font-medium disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${
                isDark ? 'border-white/15 bg-white/5 hover:bg-white/10' : 'border-slate-200 bg-white hover:bg-slate-100'
              }`}
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
