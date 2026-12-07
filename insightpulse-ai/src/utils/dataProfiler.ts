import { ColumnProfile, ColumnType, Dataset, DatasetMapping, DatasetRow } from '../types/analytics'

/**
 * Safely parse numeric / currency strings such as "$1,240.50", "€890", "45.2%"
 */
export function parseNumericValue(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null
  }
  if (raw === null || raw === undefined) return null
  const text = String(raw).trim()
  if (!text || text === '-' || text.toLowerCase() === 'null' || text.toLowerCase() === 'n/a' || text.toLowerCase() === 'na') {
    return null
  }
  const cleaned = text.replace(/[$€£₹,\s%]/g, '')
  if (!cleaned) return null
  const num = Number(cleaned)
  return Number.isFinite(num) ? num : null
}

/**
 * Parse various date formats safely into a Date object.
 */
export function parseDateValue(raw: unknown): Date | null {
  if (raw === null || raw === undefined) return null
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : raw
  const str = String(raw).trim()
  if (!str || /^\d+(\.\d+)?$/.test(str)) return null
  // Support YYYY-MM-DD, YYYY/MM/DD, MM/DD/YYYY, DD-MM-YYYY, ISO strings
  const parsed = new Date(str)
  if (!Number.isNaN(parsed.getTime()) && parsed.getFullYear() >= 1970 && parsed.getFullYear() <= 2100) {
    return parsed
  }
  // Handle DD/MM/YYYY or DD-MM-YYYY
  const dmy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/)
  if (dmy) {
    const day = Number(dmy[1])
    const month = Number(dmy[2]) - 1
    const year = Number(dmy[3])
    const candidate = new Date(year, month, day)
    if (!Number.isNaN(candidate.getTime())) return candidate
  }
  return null
}

export function isMissingCell(val: unknown): boolean {
  if (val === null || val === undefined) return true
  if (typeof val === 'number') return !Number.isFinite(val)
  const s = String(val).trim().toLowerCase()
  return s === '' || s === 'null' || s === 'nan' || s === 'n/a' || s === 'na' || s === 'undefined'
}

export function profileColumns(rows: DatasetRow[], explicitHeaders?: string[]): ColumnProfile[] {
  if (rows.length === 0 && (!explicitHeaders || explicitHeaders.length === 0)) return []
  const headers = explicitHeaders && explicitHeaders.length > 0
    ? explicitHeaders
    : Array.from(new Set(rows.flatMap((r) => Object.keys(r))))

  return headers.map((name) => {
    const values = rows.map((r) => r[name])
    const nonNull = values.filter((v) => !isMissingCell(v))
    const missingCount = rows.length - nonNull.length
    const uniqueValues = new Set(nonNull.map((v) => String(v).trim()))

    let numericCount = 0
    let currencyLikeCount = 0
    let dateCount = 0
    const numericVals: number[] = []

    for (const v of nonNull) {
      const str = String(v).trim()
      if (/^[$€£₹]/.test(str)) currencyLikeCount++
      const num = parseNumericValue(v)
      if (num !== null) {
        numericCount++
        numericVals.push(num)
      } else if (parseDateValue(v) !== null) {
        dateCount++
      }
    }

    const totalNonNull = nonNull.length || 1
    let type: ColumnType = 'text'
    const lowerName = name.toLowerCase()

    if (dateCount / totalNonNull >= 0.75 || (/(date|time|month|day|created|order_dt|timestamp)/.test(lowerName) && dateCount > 0)) {
      type = 'date'
    } else if (numericCount / totalNonNull >= 0.8) {
      if (currencyLikeCount > 0 || /(revenue|sales|amount|price|cost|profit|income|total|spend|mrr|arr|budget|value)/.test(lowerName)) {
        type = 'currency'
      } else {
        type = 'numeric'
      }
    } else if (uniqueValues.size <= Math.max(25, Math.floor(rows.length * 0.35))) {
      type = 'categorical'
    }

    let min: number | undefined
    let max: number | undefined
    let mean: number | undefined
    if (numericVals.length > 0 && (type === 'numeric' || type === 'currency')) {
      min = Math.min(...numericVals)
      max = Math.max(...numericVals)
      mean = numericVals.reduce((a, b) => a + b, 0) / numericVals.length
    }

    return {
      name,
      type,
      nonNullCount: nonNull.length,
      missingCount,
      uniqueCount: uniqueValues.size,
      min,
      max,
      mean,
      sampleValues: Array.from(uniqueValues).slice(0, 4),
    }
  })
}

export function inferDatasetMapping(columns: ColumnProfile[]): DatasetMapping {
  const dateCol =
    columns.find((c) => c.type === 'date')?.name ??
    columns.find((c) => /(date|month|time|period|day|created)/.test(c.name.toLowerCase()))?.name ??
    null

  const valueCol =
    columns.find((c) => c.type === 'currency')?.name ??
    columns.find((c) =>
      (c.type === 'numeric' || c.type === 'currency') &&
      /(revenue|sales|amount|total|value|profit|income|spend|price|score|metric)/.test(c.name.toLowerCase()),
    )?.name ??
    columns.find((c) => c.type === 'numeric')?.name ??
    null

  const categoryCol =
    columns.find(
      (c) =>
        (c.type === 'categorical' || c.type === 'text') &&
        /(category|product|segment|plan|department|channel|type|course|tier|status)/.test(c.name.toLowerCase()),
    )?.name ??
    columns.find((c) => c.type === 'categorical' && c.name !== dateCol)?.name ??
    null

  const regionCol =
    columns.find(
      (c) =>
        (c.type === 'categorical' || c.type === 'text') &&
        c.name !== categoryCol &&
        /(region|country|state|city|location|market|territory|zone|branch|campus)/.test(c.name.toLowerCase()),
    )?.name ??
    columns.find((c) => c.type === 'categorical' && c.name !== categoryCol && c.name !== dateCol)?.name ??
    null

  return {
    dateColumn: dateCol,
    valueColumn: valueCol,
    categoryColumn: categoryCol,
    regionColumn: regionCol,
  }
}

export function computeQualityScore(rows: DatasetRow[], columns: ColumnProfile[]): number {
  if (rows.length === 0 || columns.length === 0) return 0
  const totalCells = rows.length * columns.length
  const totalMissing = columns.reduce((acc, c) => acc + c.missingCount, 0)
  const completeness = ((totalCells - totalMissing) / totalCells) * 100
  return Math.max(0, Math.min(100, Math.round(completeness * 10) / 10))
}

export function buildDatasetFromRows(params: {
  id: string
  name: string
  description: string
  source: 'sample' | 'uploaded'
  rows: DatasetRow[]
  headers?: string[]
  fileSizeBytes?: number
  createdAt?: string
}): Dataset {
  const columns = profileColumns(params.rows, params.headers)
  const mapping = inferDatasetMapping(columns)
  const qualityScore = computeQualityScore(params.rows, columns)

  return {
    id: params.id,
    name: params.name,
    description: params.description,
    source: params.source,
    createdAt: params.createdAt ?? new Date().toISOString(),
    fileSizeBytes: params.fileSizeBytes,
    columns,
    rows: params.rows,
    mapping,
    qualityScore,
  }
}
