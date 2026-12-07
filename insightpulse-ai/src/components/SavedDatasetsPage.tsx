import React from 'react'
import { CheckCircle2, Database, Download, RotateCcw, Sliders, Trash2, UploadCloud } from 'lucide-react'
import Papa from 'papaparse'
import { AppView, CurrencyCode, Dataset, ThemeMode, UserPreferences } from '../types/analytics'

interface SavedDatasetsPageProps {
  datasets: Dataset[]
  activeDatasetId: string
  preferences: UserPreferences
  onSelectDataset: (id: string) => void
  onDeleteDataset: (id: string) => void
  onResetCustomData: () => void
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void
  onNavigate: (view: AppView) => void
}

export const SavedDatasetsPage: React.FC<SavedDatasetsPageProps> = ({
  datasets,
  activeDatasetId,
  preferences,
  onSelectDataset,
  onDeleteDataset,
  onResetCustomData,
  onUpdatePreferences,
  onNavigate,
}) => {
  const isDark = preferences.theme === 'navy-dark'
  const cardSurface = isDark
    ? 'bg-[#0C1428]/90 border-white/10 text-white'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm'
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500'

  const handleExportCsv = (ds: Dataset) => {
    const csv = Papa.unparse(ds.rows)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${ds.name.toLowerCase().replace(/\s+/g, '_')}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Preferences Panel */}
      <section className={`rounded-2xl border p-5 sm:p-6 ${cardSurface}`}>
        <div className="flex items-center gap-2 mb-4">
          <Sliders className="h-5 w-5 text-indigo-400" />
          <div>
            <h2 className="text-base sm:text-lg font-bold">Saved Workspace Preferences</h2>
            <p className={`text-xs ${mutedText}`}>Automatically persisted to browser LocalStorage</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className={`rounded-xl border p-4 ${isDark ? 'bg-[#080E1F] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
            <p className="text-xs font-semibold mb-2">Interface Theme</p>
            <div className="flex gap-2">
              {(['navy-dark', 'crisp-light'] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => onUpdatePreferences({ theme: mode })}
                  className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold border transition-all cursor-pointer ${
                    preferences.theme === mode
                      ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white border-transparent'
                      : isDark
                        ? 'border-white/15 bg-white/5 text-slate-300'
                        : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {mode === 'navy-dark' ? 'Dark Navy' : 'Crisp White'}
                </button>
              ))}
            </div>
          </div>

          <div className={`rounded-xl border p-4 ${isDark ? 'bg-[#080E1F] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
            <p className="text-xs font-semibold mb-2">Display Currency</p>
            <select
              value={preferences.currency}
              onChange={(e) => onUpdatePreferences({ currency: e.target.value as CurrencyCode })}
              className={`w-full rounded-lg border px-3 py-2 text-xs font-semibold outline-none cursor-pointer ${
                isDark ? 'bg-[#0C1428] border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'
              }`}
            >
              <option value="USD">USD ($)</option>
              <option value="INR">INR (₹)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </div>

          <div className={`rounded-xl border p-4 flex items-center justify-between ${isDark ? 'bg-[#080E1F] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
            <div>
              <p className="text-xs font-semibold">Compact Table Density</p>
              <p className={`text-[11px] mt-0.5 ${mutedText}`}>Show 10 rows per page</p>
            </div>
            <button
              onClick={() => onUpdatePreferences({ compactTable: !preferences.compactTable })}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                preferences.compactTable
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                  : isDark
                    ? 'bg-white/10 text-slate-300'
                    : 'bg-slate-200 text-slate-700'
              }`}
            >
              {preferences.compactTable ? 'Enabled' : 'Standard'}
            </button>
          </div>
        </div>
      </section>

      {/* Dataset Registry */}
      <section className={`rounded-2xl border p-5 sm:p-6 ${cardSurface}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-blue-400" />
            <div>
              <h2 className="text-base sm:text-lg font-bold">Available & Uploaded Datasets ({datasets.length})</h2>
              <p className={`text-xs ${mutedText}`}>
                Built-in demo datasets plus your custom CSV uploads stored in LocalStorage
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onNavigate('upload')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <UploadCloud className="h-3.5 w-3.5" />
              Upload New CSV
            </button>
            <button
              onClick={onResetCustomData}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                isDark ? 'border-white/15 bg-white/5 hover:bg-white/10 text-slate-300' : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear Uploaded Data
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {datasets.map((ds) => {
            const isActive = ds.id === activeDatasetId
            return (
              <div
                key={ds.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                  isActive
                    ? 'border-indigo-400/60 bg-indigo-500/10'
                    : isDark
                      ? 'border-white/10 bg-[#080E1F]'
                      : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        ds.source === 'uploaded'
                          ? 'bg-violet-500/20 text-violet-300 border border-violet-400/30'
                          : 'bg-blue-500/20 text-blue-300 border border-blue-400/30'
                      }`}
                    >
                      {ds.source === 'uploaded' ? 'Uploaded CSV' : 'Demo Dataset'}
                    </span>
                    {isActive && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Active
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-bold">{ds.name}</h3>
                  <p className={`text-xs mt-1 leading-relaxed ${mutedText}`}>{ds.description}</p>

                  <div className={`mt-4 grid grid-cols-3 gap-2 text-center rounded-xl p-2.5 border ${isDark ? 'border-white/10 bg-white/[0.03]' : 'border-slate-200 bg-white'}`}>
                    <div>
                      <p className={`text-[10px] ${mutedText}`}>Rows</p>
                      <p className="text-sm font-bold">{ds.rows.length}</p>
                    </div>
                    <div>
                      <p className={`text-[10px] ${mutedText}`}>Columns</p>
                      <p className="text-sm font-bold">{ds.columns.length}</p>
                    </div>
                    <div>
                      <p className={`text-[10px] ${mutedText}`}>Quality</p>
                      <p className="text-sm font-bold text-emerald-400">{ds.qualityScore}%</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <button
                    onClick={() => {
                      onSelectDataset(ds.id)
                      onNavigate('dashboard')
                    }}
                    className="flex-1 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:brightness-110 transition-all cursor-pointer"
                  >
                    {isActive ? 'Open Dashboard' : 'Activate & View'}
                  </button>
                  <button
                    onClick={() => handleExportCsv(ds)}
                    title="Export CSV"
                    className={`rounded-xl border p-2 transition-colors cursor-pointer ${
                      isDark ? 'border-white/15 bg-white/5 hover:bg-white/10' : 'border-slate-200 bg-white hover:bg-slate-100'
                    }`}
                  >
                    <Download className="h-4 w-4 text-blue-400" />
                  </button>
                  {ds.source === 'uploaded' && (
                    <button
                      onClick={() => onDeleteDataset(ds.id)}
                      title="Delete uploaded dataset"
                      className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2 text-rose-400 hover:bg-rose-500/20 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
