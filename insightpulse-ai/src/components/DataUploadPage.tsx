import React, { useMemo, useRef, useState } from 'react'
import Papa from 'papaparse'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
  Wand2,
} from 'lucide-react'
import { SAMPLE_CSV_TEMPLATE } from '../data/sampleDatasets'
import { Dataset, DatasetMapping, DatasetRow, ThemeMode } from '../types/analytics'
import { buildDatasetFromRows, isMissingCell, parseNumericValue } from '../utils/dataProfiler'

interface DataUploadPageProps {
  theme: ThemeMode
  onSaveDataset: (dataset: Dataset) => { ok: boolean; error?: string }
  onAnalyzeInDashboard: () => void
}

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024 // 15 MB

export const DataUploadPage: React.FC<DataUploadPageProps> = ({
  theme,
  onSaveDataset,
  onAnalyzeInDashboard,
}) => {
  const isDark = theme === 'navy-dark'
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [isDragging, setIsDragging] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [warningMsg, setWarningMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [draftDataset, setDraftDataset] = useState<Dataset | null>(null)
  const [datasetTitle, setDatasetTitle] = useState('')
  const [previewSearch, setPreviewSearch] = useState('')
  const [previewPage, setPreviewPage] = useState(1)

  const cardSurface = isDark
    ? 'bg-[#0C1428]/90 border-white/10 text-white'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm'
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500'

  const processCsvText = (csvText: string, fileName: string, fileSizeBytes?: number) => {
    setErrorMsg(null)
    setWarningMsg(null)
    setSuccessMsg(null)

    if (!csvText.trim()) {
      setErrorMsg('The uploaded CSV file is empty. Please upload a file containing a header row and data records.')
      return
    }

    Papa.parse<Record<string, unknown>>(csvText, {
      header: true,
      skipEmptyLines: 'greedy',
      dynamicTyping: true,
      transformHeader: (h) => h.trim(),
      complete: (results) => {
        const headers = (results.meta.fields ?? []).filter((h) => h.trim() !== '')
        if (headers.length === 0) {
          setErrorMsg('No valid column headers were detected. Ensure the first row contains comma-separated column names.')
          return
        }

        const rawRows = results.data ?? []
        if (rawRows.length === 0) {
          setErrorMsg('Headers were detected, but the file contains zero data rows.')
          return
        }

        // Normalize rows to clean DatasetRow objects
        const normalizedRows: DatasetRow[] = rawRows.map((raw) => {
          const row: DatasetRow = {}
          for (const h of headers) {
            const val = raw[h]
            if (val === undefined || val === null || String(val).trim() === '') {
              row[h] = null
            } else if (typeof val === 'number' || typeof val === 'string') {
              row[h] = val
            } else {
              row[h] = String(val)
            }
          }
          return row
        })

        if (results.errors && results.errors.length > 0) {
          setWarningMsg(
            `Parsed with ${results.errors.length} formatting notice(s) (e.g., row ${results.errors[0].row ?? '?'}: ${results.errors[0].message}).`,
          )
        }

        const cleanName = fileName.replace(/\.(csv|tsv|txt)$/i, '').replace(/[_-]+/g, ' ').trim() || 'Uploaded Dataset'
        const profiled = buildDatasetFromRows({
          id: `uploaded-${Date.now()}`,
          name: cleanName,
          description: `Uploaded CSV (${normalizedRows.length} rows × ${headers.length} columns) auto-profiled by InsightPulse AI.`,
          source: 'uploaded',
          rows: normalizedRows,
          headers,
          fileSizeBytes,
        })

        setDraftDataset(profiled)
        setDatasetTitle(cleanName)
        setPreviewPage(1)
        setPreviewSearch('')
      },
      error: (err: Error) => {
        setErrorMsg(`Failed to parse CSV file: ${err.message}`)
      },
    })
  }

  const handleFile = (file: File) => {
    setErrorMsg(null)
    setSuccessMsg(null)

    const validExtension = /\.(csv|tsv|txt)$/i.test(file.name)
    if (!validExtension) {
      setErrorMsg(`Unsupported file format "${file.name}". Please upload a .csv file.`)
      return
    }
    if (file.size === 0) {
      setErrorMsg('Selected file is 0 bytes. Please choose a populated CSV file.')
      return
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMsg(`File exceeds the 15 MB browser limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`)
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      const content = String(e.target?.result ?? '')
      processCsvText(content, file.name, file.size)
    }
    reader.onerror = () => {
      setErrorMsg('Unable to read file from disk. Please check file permissions and try again.')
    }
    reader.readAsText(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }

  const handleLoadSampleCsv = () => {
    processCsvText(SAMPLE_CSV_TEMPLATE, 'sample_saas_metrics_2026.csv', new Blob([SAMPLE_CSV_TEMPLATE]).size)
  }

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'insightpulse_sample_template.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleCleanMissingValues = (strategy: 'impute' | 'drop') => {
    if (!draftDataset) return
    let nextRows: DatasetRow[] = []

    if (strategy === 'drop') {
      nextRows = draftDataset.rows.filter((row) =>
        draftDataset.columns.every((col) => !isMissingCell(row[col.name])),
      )
    } else {
      const colMeans: Record<string, number> = {}
      for (const col of draftDataset.columns) {
        if (col.type === 'numeric' || col.type === 'currency') {
          colMeans[col.name] = Math.round((col.mean ?? 0) * 100) / 100
        }
      }
      nextRows = draftDataset.rows.map((row) => {
        const cleaned: DatasetRow = { ...row }
        for (const col of draftDataset.columns) {
          if (isMissingCell(cleaned[col.name])) {
            cleaned[col.name] =
              col.type === 'numeric' || col.type === 'currency' ? colMeans[col.name] ?? 0 : 'Unknown'
          } else if (typeof cleaned[col.name] === 'string') {
            cleaned[col.name] = String(cleaned[col.name]).trim()
          }
        }
        return cleaned
      })
    }

    if (nextRows.length === 0) {
      setWarningMsg('Dropping incomplete rows would leave 0 records. Try "Impute Missing Values" instead.')
      return
    }

    const rebuilt = buildDatasetFromRows({
      id: draftDataset.id,
      name: datasetTitle || draftDataset.name,
      description: draftDataset.description,
      source: 'uploaded',
      rows: nextRows,
      headers: draftDataset.columns.map((c) => c.name),
      fileSizeBytes: draftDataset.fileSizeBytes,
      createdAt: draftDataset.createdAt,
    })
    rebuilt.mapping = draftDataset.mapping
    setDraftDataset(rebuilt)
    setSuccessMsg(
      strategy === 'impute'
        ? 'Missing numeric cells filled with column mean and text cells filled with "Unknown".'
        : `Removed incomplete rows. ${nextRows.length} clean records remaining.`,
    )
  }

  const updateMapping = (field: keyof DatasetMapping, value: string) => {
    if (!draftDataset) return
    setDraftDataset({
      ...draftDataset,
      mapping: {
        ...draftDataset.mapping,
        [field]: value === '' ? null : value,
      },
    })
  }

  const handleSaveAndAnalyze = () => {
    if (!draftDataset) return
    const finalDataset: Dataset = {
      ...draftDataset,
      name: datasetTitle.trim() || draftDataset.name,
    }
    const res = onSaveDataset(finalDataset)
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Could not save dataset.')
      return
    }
    setSuccessMsg(`Saved "${finalDataset.name}" to LocalStorage and set as active dataset!`)
    onAnalyzeInDashboard()
  }

  const totalMissingCells = useMemo(
    () => (draftDataset ? draftDataset.columns.reduce((acc, c) => acc + c.missingCount, 0) : 0),
    [draftDataset],
  )

  const filteredPreviewRows = useMemo(() => {
    if (!draftDataset) return []
    const q = previewSearch.trim().toLowerCase()
    if (!q) return draftDataset.rows
    return draftDataset.rows.filter((r) => Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(q)))
  }, [draftDataset, previewSearch])

  const previewPageSize = 8
  const previewTotalPages = Math.max(1, Math.ceil(filteredPreviewRows.length / previewPageSize))
  const safePreviewPage = Math.min(previewPage, previewTotalPages)
  const previewSlice = filteredPreviewRows.slice(
    (safePreviewPage - 1) * previewPageSize,
    safePreviewPage * previewPageSize,
  )

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Upload Dropzone Card */}
      <section className={`rounded-2xl border p-6 sm:p-8 ${cardSurface}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-lg sm:text-xl font-bold">Upload & Auto-Profile CSV Dataset</h2>
            <p className={`text-xs sm:text-sm mt-1 ${mutedText}`}>
              Drag and drop any CSV file. InsightPulse AI validates rows, detects column schemas, handles missing values, and saves locally.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleLoadSampleCsv}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md hover:brightness-110 transition-all cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Test With Sample CSV
            </button>
            <button
              onClick={handleDownloadTemplate}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                isDark ? 'border-white/15 bg-white/5 hover:bg-white/10 text-white' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800'
              }`}
            >
              <Download className="h-3.5 w-3.5 text-blue-400" />
              Download Template
            </button>
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative rounded-2xl border-2 border-dashed p-10 text-center transition-all cursor-pointer ${
            isDragging
              ? 'border-violet-400 bg-violet-500/10 scale-[1.01]'
              : isDark
                ? 'border-white/20 bg-[#080E1F]/70 hover:border-indigo-400/60 hover:bg-indigo-500/5'
                : 'border-slate-300 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50/40'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.tsv,.txt"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleFile(f)
              e.target.value = ''
            }}
          />
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 border border-indigo-400/30 mb-4">
            <UploadCloud className="h-7 w-7 text-indigo-400" />
          </div>
          <p className="text-sm sm:text-base font-semibold">
            Drop your <span className="text-indigo-400">.CSV file</span> here, or click to browse
          </p>
          <p className={`text-xs mt-1.5 ${mutedText}`}>
            Supports UTF-8 CSV up to 15 MB · Automatic header & type inference · Instant missing-value diagnostics
          </p>
        </div>

        {/* Validation / Status Banners */}
        {errorMsg && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs sm:text-sm text-rose-300">
            <AlertTriangle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-rose-200">Validation Error</p>
              <p className="mt-0.5">{errorMsg}</p>
            </div>
          </div>
        )}

        {warningMsg && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs sm:text-sm text-amber-300">
            <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <p>{warningMsg}</p>
          </div>
        )}

        {successMsg && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs sm:text-sm text-emerald-300">
            <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
            <p>{successMsg}</p>
          </div>
        )}
      </section>

      {/* Profiled Draft Results */}
      {draftDataset && (
        <>
          {/* Summary Metrics Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className={`rounded-2xl border p-4 ${cardSurface}`}>
              <p className={`text-xs ${mutedText}`}>Total Rows</p>
              <p className="text-2xl font-extrabold mt-1">{draftDataset.rows.length.toLocaleString()}</p>
            </div>
            <div className={`rounded-2xl border p-4 ${cardSurface}`}>
              <p className={`text-xs ${mutedText}`}>Total Columns</p>
              <p className="text-2xl font-extrabold mt-1">{draftDataset.columns.length}</p>
            </div>
            <div className={`rounded-2xl border p-4 ${cardSurface}`}>
              <p className={`text-xs ${mutedText}`}>Missing Cells</p>
              <p className={`text-2xl font-extrabold mt-1 ${totalMissingCells > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                {totalMissingCells}
              </p>
            </div>
            <div className={`rounded-2xl border p-4 ${cardSurface}`}>
              <p className={`text-xs ${mutedText}`}>Quality Score</p>
              <p className="text-2xl font-extrabold mt-1 text-indigo-400">{draftDataset.qualityScore}%</p>
            </div>
            <div className={`col-span-2 lg:col-span-1 rounded-2xl border p-4 ${cardSurface}`}>
              <p className={`text-xs ${mutedText}`}>File Size</p>
              <p className="text-2xl font-extrabold mt-1">
                {draftDataset.fileSizeBytes ? `${(draftDataset.fileSizeBytes / 1024).toFixed(1)} KB` : '—'}
              </p>
            </div>
          </section>

          {/* Configuration, Missing Value Cleaner & Column Mapping */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className={`lg:col-span-5 rounded-2xl border p-5 sm:p-6 space-y-4 ${cardSurface}`}>
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-blue-400" />
                <h3 className="text-base font-bold">Dataset Configuration & Cleaning</h3>
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1.5 ${mutedText}`}>Dataset Name</label>
                <input
                  type="text"
                  value={datasetTitle}
                  onChange={(e) => setDatasetTitle(e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2 text-sm outline-none ${
                    isDark ? 'bg-[#080E1F] border-white/15 text-white focus:border-indigo-400' : 'bg-white border-slate-300 text-slate-900'
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Date Column</label>
                  <select
                    value={draftDataset.mapping.dateColumn ?? ''}
                    onChange={(e) => updateMapping('dateColumn', e.target.value)}
                    className={`w-full rounded-xl border px-2.5 py-2 text-xs outline-none ${
                      isDark ? 'bg-[#080E1F] border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  >
                    <option value="">None</option>
                    {draftDataset.columns.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Primary Metric (Value)</label>
                  <select
                    value={draftDataset.mapping.valueColumn ?? ''}
                    onChange={(e) => updateMapping('valueColumn', e.target.value)}
                    className={`w-full rounded-xl border px-2.5 py-2 text-xs outline-none ${
                      isDark ? 'bg-[#080E1F] border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  >
                    <option value="">Row Count</option>
                    {draftDataset.columns.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Category Column</label>
                  <select
                    value={draftDataset.mapping.categoryColumn ?? ''}
                    onChange={(e) => updateMapping('categoryColumn', e.target.value)}
                    className={`w-full rounded-xl border px-2.5 py-2 text-xs outline-none ${
                      isDark ? 'bg-[#080E1F] border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  >
                    <option value="">None</option>
                    {draftDataset.columns.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1 ${mutedText}`}>Region / Group Column</label>
                  <select
                    value={draftDataset.mapping.regionColumn ?? ''}
                    onChange={(e) => updateMapping('regionColumn', e.target.value)}
                    className={`w-full rounded-xl border px-2.5 py-2 text-xs outline-none ${
                      isDark ? 'bg-[#080E1F] border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  >
                    <option value="">None</option>
                    {draftDataset.columns.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Missing Value Handling */}
              <div className={`rounded-xl border p-3.5 space-y-2.5 ${isDark ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <p className="text-xs font-semibold">Handle Missing & Dirty Values</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleCleanMissingValues('impute')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500/20 border border-indigo-400/30 px-3 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/30 transition-colors cursor-pointer"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    Auto-Fill Missing
                  </button>
                  <button
                    onClick={() => handleCleanMissingValues('drop')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/15 border border-rose-400/30 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/25 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Drop Incomplete Rows
                  </button>
                </div>
              </div>

              <button
                onClick={handleSaveAndAnalyze}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 hover:brightness-110 transition-all cursor-pointer"
              >
                Save & Launch Analytics Dashboard
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* Detected Schema Columns */}
            <div className={`lg:col-span-7 rounded-2xl border p-5 sm:p-6 ${cardSurface}`}>
              <h3 className="text-base font-bold mb-1">Auto-Detected Columns & Schema</h3>
              <p className={`text-xs mb-4 ${mutedText}`}>
                Column names, inferred types, unique cardinality, and summary statistics
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[370px] overflow-y-auto pr-1">
                {draftDataset.columns.map((col) => (
                  <div
                    key={col.name}
                    className={`rounded-xl border p-3.5 ${isDark ? 'bg-[#080E1F] border-white/10' : 'bg-slate-50 border-slate-200'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold truncate">{col.name}</span>
                      <span className="rounded-md bg-indigo-500/20 border border-indigo-400/30 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-300">
                        {col.type}
                      </span>
                    </div>
                    <div className={`mt-2 flex items-center justify-between text-xs ${mutedText}`}>
                      <span>Unique: {col.uniqueCount}</span>
                      <span className={col.missingCount > 0 ? 'text-amber-400 font-semibold' : ''}>
                        Missing: {col.missingCount}
                      </span>
                    </div>
                    {col.mean !== undefined && (
                      <p className="mt-1.5 text-[11px] text-blue-400 font-medium">
                        Mean: {col.mean.toFixed(1)} · Range: {col.min}–{col.max}
                      </p>
                    )}
                    {col.mean === undefined && col.sampleValues.length > 0 && (
                      <p className={`mt-1.5 text-[11px] truncate ${mutedText}`}>
                        e.g. {col.sampleValues.join(', ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Preview Uploaded Data Table */}
          <section className={`rounded-2xl border p-5 sm:p-6 ${cardSurface}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-bold">Uploaded Data Preview</h3>
                <p className={`text-xs ${mutedText}`}>
                  Inspect parsed rows before saving to LocalStorage
                </p>
              </div>
              <div className="relative">
                <Search className={`h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
                <input
                  type="text"
                  placeholder="Filter preview..."
                  value={previewSearch}
                  onChange={(e) => {
                    setPreviewSearch(e.target.value)
                    setPreviewPage(1)
                  }}
                  className={`rounded-xl border pl-9 pr-3 py-2 text-xs outline-none w-56 ${
                    isDark ? 'bg-[#080E1F] border-white/15 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={isDark ? 'bg-[#080E1F] text-slate-300' : 'bg-slate-100 text-slate-700'}>
                    <th className="px-3 py-2.5 text-xs font-semibold">#</th>
                    {draftDataset.columns.map((col) => (
                      <th key={col.name} className="px-4 py-2.5 text-xs font-semibold whitespace-nowrap">
                        {col.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-white/10' : 'divide-slate-200'}`}>
                  {previewSlice.map((row, i) => (
                    <tr key={i} className={isDark ? 'hover:bg-white/[0.04]' : 'hover:bg-slate-50'}>
                      <td className={`px-3 py-2.5 text-xs ${mutedText}`}>
                        {(safePreviewPage - 1) * previewPageSize + i + 1}
                      </td>
                      {draftDataset.columns.map((col) => {
                        const val = row[col.name]
                        const missing = isMissingCell(val)
                        const parsed = parseNumericValue(val)
                        return (
                          <td
                            key={col.name}
                            className={`px-4 py-2.5 text-xs whitespace-nowrap ${
                              missing ? 'text-amber-400 italic font-medium' : ''
                            }`}
                          >
                            {missing ? 'NULL' : col.type === 'currency' && parsed !== null ? parsed.toLocaleString() : String(val)}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs">
              <span className={mutedText}>
                Showing {previewSlice.length} of {filteredPreviewRows.length} rows (Page {safePreviewPage} / {previewTotalPages})
              </span>
              <div className="flex gap-2">
                <button
                  disabled={safePreviewPage <= 1}
                  onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                  className={`rounded-lg border px-3 py-1.5 font-medium disabled:opacity-40 cursor-pointer ${
                    isDark ? 'border-white/15 bg-white/5' : 'border-slate-200 bg-white'
                  }`}
                >
                  Prev
                </button>
                <button
                  disabled={safePreviewPage >= previewTotalPages}
                  onClick={() => setPreviewPage((p) => Math.min(previewTotalPages, p + 1))}
                  className={`rounded-lg border px-3 py-1.5 font-medium disabled:opacity-40 cursor-pointer ${
                    isDark ? 'border-white/15 bg-white/5' : 'border-slate-200 bg-white'
                  }`}
                >
                  Next
                </button>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
