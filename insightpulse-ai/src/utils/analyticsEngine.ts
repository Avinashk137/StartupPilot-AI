import {
  AnomalyRow,
  CategorySlice,
  ChatAnswer,
  CurrencyCode,
  DashboardFilters,
  Dataset,
  DatasetRow,
  InsightItem,
  KPIMetrics,
  RegionBar,
  TrendPoint,
} from '../types/analytics'
import { parseDateValue, parseNumericValue } from './dataProfiler'

export function formatCurrency(value: number, currency: CurrencyCode = 'USD', compact = false): string {
  const symbolMap: Record<CurrencyCode, string> = {
    USD: '$',
    INR: '₹',
    EUR: '€',
  }
  const symbol = symbolMap[currency]
  if (compact) {
    if (Math.abs(value) >= 1_000_000) return `${symbol}${(value / 1_000_000).toFixed(2)}M`
    if (Math.abs(value) >= 1_000) return `${symbol}${(value / 1_000).toFixed(1)}K`
  }
  return `${symbol}${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}

export function getDatasetDateBounds(dataset: Dataset): { minDate: Date | null; maxDate: Date | null } {
  const dateCol = dataset.mapping.dateColumn
  if (!dateCol) return { minDate: null, maxDate: null }
  let minTime = Infinity
  let maxTime = -Infinity
  for (const row of dataset.rows) {
    const d = parseDateValue(row[dateCol])
    if (d) {
      const t = d.getTime()
      if (t < minTime) minTime = t
      if (t > maxTime) maxTime = t
    }
  }
  return {
    minDate: Number.isFinite(minTime) ? new Date(minTime) : null,
    maxDate: Number.isFinite(maxTime) ? new Date(maxTime) : null,
  }
}

export function filterDatasetRows(dataset: Dataset, filters: DashboardFilters): DatasetRow[] {
  const { dateColumn, categoryColumn, regionColumn } = dataset.mapping
  const { maxDate } = getDatasetDateBounds(dataset)

  let startCutoff: number | null = null
  let endCutoff: number | null = null

  if (filters.datePreset !== 'all' && dateColumn && maxDate) {
    if (filters.datePreset === 'custom') {
      if (filters.customStart) {
        const s = new Date(filters.customStart)
        if (!Number.isNaN(s.getTime())) startCutoff = s.getTime()
      }
      if (filters.customEnd) {
        const e = new Date(filters.customEnd)
        if (!Number.isNaN(e.getTime())) {
          e.setHours(23, 59, 59, 999)
          endCutoff = e.getTime()
        }
      }
    } else {
      const days = filters.datePreset === '30d' ? 30 : filters.datePreset === '90d' ? 90 : 180
      endCutoff = maxDate.getTime()
      startCutoff = endCutoff - days * 86_400_000
    }
  }

  const searchLower = filters.search.trim().toLowerCase()

  return dataset.rows.filter((row) => {
    if (dateColumn && (startCutoff !== null || endCutoff !== null)) {
      const d = parseDateValue(row[dateColumn])
      if (!d) return false
      const t = d.getTime()
      if (startCutoff !== null && t < startCutoff) return false
      if (endCutoff !== null && t > endCutoff) return false
    }

    if (filters.category !== 'All' && categoryColumn) {
      const cat = String(row[categoryColumn] ?? 'Uncategorized')
      if (cat !== filters.category) return false
    }

    if (filters.region !== 'All' && regionColumn) {
      const reg = String(row[regionColumn] ?? 'Unassigned')
      if (reg !== filters.region) return false
    }

    if (searchLower) {
      const matched = Object.values(row).some((val) =>
        String(val ?? '').toLowerCase().includes(searchLower),
      )
      if (!matched) return false
    }

    return true
  })
}

export function getFilterOptions(dataset: Dataset): { categories: string[]; regions: string[] } {
  const catCol = dataset.mapping.categoryColumn
  const regCol = dataset.mapping.regionColumn
  const cats = new Set<string>()
  const regs = new Set<string>()

  for (const row of dataset.rows) {
    if (catCol && row[catCol] !== null && row[catCol] !== undefined && String(row[catCol]).trim() !== '') {
      cats.add(String(row[catCol]).trim())
    }
    if (regCol && row[regCol] !== null && row[regCol] !== undefined && String(row[regCol]).trim() !== '') {
      regs.add(String(row[regCol]).trim())
    }
  }

  return {
    categories: ['All', ...Array.from(cats).sort()],
    regions: ['All', ...Array.from(regs).sort()],
  }
}

export function computeTrendSeries(dataset: Dataset, rows: DatasetRow[]): TrendPoint[] {
  const dateCol = dataset.mapping.dateColumn
  const valCol = dataset.mapping.valueColumn

  if (rows.length === 0) return []

  if (!dateCol) {
    // Fallback: bucket rows sequentially into batches
    const bucketSize = Math.max(1, Math.ceil(rows.length / 8))
    const buckets: TrendPoint[] = []
    for (let i = 0; i < rows.length; i += bucketSize) {
      const slice = rows.slice(i, i + bucketSize)
      const rev = slice.reduce((acc, r) => acc + (valCol ? parseNumericValue(r[valCol]) ?? 0 : 1), 0)
      buckets.push({
        period: `Batch ${buckets.length + 1}`,
        sortKey: String(buckets.length).padStart(4, '0'),
        revenue: Math.round(rev),
        average: Math.round(rev / slice.length),
        records: slice.length,
        movingAvg: Math.round(rev),
      })
    }
    return buckets
  }

  const grouped = new Map<string, { label: string; sortKey: string; revenue: number; count: number }>()

  for (const row of rows) {
    const d = parseDateValue(row[dateCol])
    if (!d) continue
    const year = d.getFullYear()
    const month = d.getMonth()
    const sortKey = `${year}-${String(month + 1).padStart(2, '0')}`
    const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
    const val = valCol ? parseNumericValue(row[valCol]) ?? 0 : 1

    const existing = grouped.get(sortKey)
    if (existing) {
      existing.revenue += val
      existing.count += 1
    } else {
      grouped.set(sortKey, { label, sortKey, revenue: val, count: 1 })
    }
  }

  const sorted = Array.from(grouped.values()).sort((a, b) => a.sortKey.localeCompare(b.sortKey))

  return sorted.map((item, idx) => {
    const windowStart = Math.max(0, idx - 2)
    const slice = sorted.slice(windowStart, idx + 1)
    const movingAvg = slice.reduce((acc, s) => acc + s.revenue, 0) / slice.length
    return {
      period: item.label,
      sortKey: item.sortKey,
      revenue: Math.round(item.revenue),
      average: Math.round(item.revenue / Math.max(1, item.count)),
      records: item.count,
      movingAvg: Math.round(movingAvg),
    }
  })
}

export function computeCategoryDistribution(dataset: Dataset, rows: DatasetRow[]): CategorySlice[] {
  const catCol = dataset.mapping.categoryColumn
  const valCol = dataset.mapping.valueColumn
  if (rows.length === 0) return []

  const map = new Map<string, { revenue: number; records: number }>()
  for (const row of rows) {
    const key = catCol && row[catCol] !== null && row[catCol] !== undefined && String(row[catCol]).trim() !== ''
      ? String(row[catCol]).trim()
      : 'General'
    const val = valCol ? parseNumericValue(row[valCol]) ?? 0 : 1
    const curr = map.get(key)
    if (curr) {
      curr.revenue += val
      curr.records += 1
    } else {
      map.set(key, { revenue: val, records: 1 })
    }
  }

  const total = Array.from(map.values()).reduce((acc, v) => acc + Math.max(0, v.revenue), 0) || 1
  const sorted = Array.from(map.entries())
    .map(([name, info]) => ({
      name,
      value: Math.round(info.revenue),
      records: info.records,
      share: Number(((info.revenue / total) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.value - a.value)

  // Collapse tiny long-tail categories beyond top 6 into "Other" for clean pie visual
  if (sorted.length <= 6) return sorted
  const top = sorted.slice(0, 5)
  const rest = sorted.slice(5)
  const otherVal = rest.reduce((acc, r) => acc + r.value, 0)
  const otherRecs = rest.reduce((acc, r) => acc + r.records, 0)
  return [
    ...top,
    {
      name: 'Other',
      value: otherVal,
      records: otherRecs,
      share: Number(((otherVal / total) * 100).toFixed(1)),
    },
  ]
}

export function computeRegionalPerformance(dataset: Dataset, rows: DatasetRow[]): RegionBar[] {
  const regCol = dataset.mapping.regionColumn ?? dataset.mapping.categoryColumn
  const valCol = dataset.mapping.valueColumn
  if (rows.length === 0) return []

  const map = new Map<string, { revenue: number; records: number }>()
  for (const row of rows) {
    const key = regCol && row[regCol] !== null && row[regCol] !== undefined && String(row[regCol]).trim() !== ''
      ? String(row[regCol]).trim()
      : 'Global'
    const val = valCol ? parseNumericValue(row[valCol]) ?? 0 : 1
    const curr = map.get(key)
    if (curr) {
      curr.revenue += val
      curr.records += 1
    } else {
      map.set(key, { revenue: val, records: 1 })
    }
  }

  return Array.from(map.entries())
    .map(([region, info]) => ({
      region,
      revenue: Math.round(info.revenue),
      records: info.records,
      average: Math.round(info.revenue / Math.max(1, info.records)),
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8)
}

export function computeKPIs(
  dataset: Dataset,
  filteredRows: DatasetRow[],
  trend: TrendPoint[],
  categories: CategorySlice[],
  regions: RegionBar[],
): KPIMetrics {
  const valCol = dataset.mapping.valueColumn
  const values = filteredRows.map((r) => (valCol ? parseNumericValue(r[valCol]) ?? 0 : 1))
  const totalRevenue = values.reduce((a, b) => a + b, 0)
  const totalRecords = filteredRows.length
  const averageValue = totalRecords > 0 ? totalRevenue / totalRecords : 0

  let growthPercentage = 0
  let previousPeriodRevenue = 0
  if (trend.length >= 2) {
    const mid = Math.floor(trend.length / 2)
    const firstHalf = trend.slice(0, mid).reduce((a, p) => a + p.revenue, 0)
    const secondHalf = trend.slice(mid).reduce((a, p) => a + p.revenue, 0)
    previousPeriodRevenue = firstHalf
    if (firstHalf > 0) {
      growthPercentage = ((secondHalf - firstHalf) / firstHalf) * 100
    }
  } else if (trend.length === 1) {
    growthPercentage = 0
    previousPeriodRevenue = trend[0].revenue
  }

  return {
    totalRecords,
    totalRevenue: Math.round(totalRevenue),
    averageValue: Math.round(averageValue),
    growthPercentage: Number(growthPercentage.toFixed(1)),
    previousPeriodRevenue: Math.round(previousPeriodRevenue),
    topCategory: categories[0]?.name ?? 'N/A',
    topRegion: regions[0]?.region ?? 'N/A',
    filteredOutCount: dataset.rows.length - filteredRows.length,
  }
}

export function detectAnomalies(dataset: Dataset, rows: DatasetRow[]): AnomalyRow[] {
  const valCol = dataset.mapping.valueColumn
  if (!valCol || rows.length < 5) return []

  const numericEntries: { idx: number; val: number; row: DatasetRow }[] = []
  rows.forEach((row, idx) => {
    const v = parseNumericValue(row[valCol])
    if (v !== null) numericEntries.push({ idx, val: v, row })
  })

  if (numericEntries.length < 5) return []
  const mean = numericEntries.reduce((a, e) => a + e.val, 0) / numericEntries.length
  const variance = numericEntries.reduce((a, e) => a + (e.val - mean) ** 2, 0) / numericEntries.length
  const stdDev = Math.sqrt(variance)
  if (stdDev === 0) return []

  const dateCol = dataset.mapping.dateColumn
  const catCol = dataset.mapping.categoryColumn
  const regCol = dataset.mapping.regionColumn

  return numericEntries
    .map((entry) => {
      const z = (entry.val - mean) / stdDev
      return { entry, z }
    })
    .filter(({ z }) => Math.abs(z) >= 1.85)
    .sort((a, b) => Math.abs(b.z) - Math.abs(a.z))
    .slice(0, 6)
    .map(({ entry, z }) => ({
      rowIndex: entry.idx + 1,
      label: String(Object.values(entry.row)[0] ?? `Row #${entry.idx + 1}`),
      date: dateCol ? String(entry.row[dateCol] ?? '—') : '—',
      category: catCol ? String(entry.row[catCol] ?? '—') : '—',
      region: regCol ? String(entry.row[regCol] ?? '—') : '—',
      value: Math.round(entry.val),
      zScore: Number(z.toFixed(2)),
      direction: z >= 0 ? 'spike' : 'drop',
    }))
}

export function generateAIInsights(
  dataset: Dataset,
  kpis: KPIMetrics,
  trend: TrendPoint[],
  categories: CategorySlice[],
  regions: RegionBar[],
  anomalies: AnomalyRow[],
  currency: CurrencyCode,
): InsightItem[] {
  const insights: InsightItem[] = []

  // 1. Growth & momentum insight
  if (trend.length >= 2) {
    const latest = trend[trend.length - 1]
    const peak = [...trend].sort((a, b) => b.revenue - a.revenue)[0]
    const isUp = kpis.growthPercentage >= 0
    insights.push({
      id: 'trend-momentum',
      severity: isUp ? 'positive' : 'warning',
      tag: 'Trend',
      title: isUp
        ? `Strong Upward Momentum (+${kpis.growthPercentage}% Period Growth)`
        : `Revenue Softening (${kpis.growthPercentage}% Period Change)`,
      description: `Comparing the second half of the selected timeline against the first half shows a ${Math.abs(kpis.growthPercentage)}% ${isUp ? 'increase' : 'contraction'}. Peak volume occurred in ${peak.period} at ${formatCurrency(peak.revenue, currency)}, while the latest period (${latest.period}) generated ${formatCurrency(latest.revenue, currency)}.`,
      metricBadge: `${isUp ? '+' : ''}${kpis.growthPercentage}%`,
      impact: 'High',
    })
  }

  // 2. Category concentration / Pareto insight
  if (categories.length >= 2) {
    const top = categories[0]
    const runnerUp = categories[1]
    const topTwoShare = Number((top.share + runnerUp.share).toFixed(1))
    insights.push({
      id: 'category-leader',
      severity: top.share > 48 ? 'warning' : 'info',
      tag: 'Category',
      title: `${top.name} Leads Revenue at ${top.share}% Share`,
      description: `${top.name} (${formatCurrency(top.value, currency)}) and ${runnerUp.name} (${formatCurrency(runnerUp.value, currency)}) together account for ${topTwoShare}% of total value.${top.share > 45 ? ' Consider diversifying demand across mid-tier categories to reduce concentration risk.' : ' Balanced multi-category contribution supports resilient growth.'}`,
      metricBadge: `${top.share}% share`,
      impact: 'High',
    })
  }

  // 3. Regional efficiency insight
  if (regions.length >= 2) {
    const best = regions[0]
    const highestAvg = [...regions].sort((a, b) => b.average - a.average)[0]
    insights.push({
      id: 'region-efficiency',
      severity: 'positive',
      tag: 'Region',
      title: `${best.region} Drives Top Volume; ${highestAvg.region} Highest Ticket Size`,
      description: `${best.region} leads overall performance with ${formatCurrency(best.revenue, currency)} across ${best.records} records. Notably, ${highestAvg.region} achieves the highest average transaction value at ${formatCurrency(highestAvg.average, currency)} per record.`,
      metricBadge: `${formatCurrency(highestAvg.average, currency)} avg`,
      impact: 'Medium',
    })
  }

  // 4. Anomaly alert
  if (anomalies.length > 0) {
    const topAnomaly = anomalies[0]
    insights.push({
      id: 'anomaly-alert',
      severity: 'anomaly',
      tag: 'Anomaly',
      title: `${anomalies.length} Statistical ${anomalies.length === 1 ? 'Outlier' : 'Outliers'} Detected (Z = ${topAnomaly.zScore})`,
      description: `Record "${topAnomaly.label}" (${topAnomaly.category} · ${topAnomaly.region}) recorded ${formatCurrency(topAnomaly.value, currency)}, deviating ${Math.abs(topAnomaly.zScore)}σ from the dataset mean. Inspect whether this represents an enterprise win, bulk order, or data entry error.`,
      metricBadge: `${topAnomaly.zScore > 0 ? '+' : ''}${topAnomaly.zScore}σ`,
      impact: 'High',
    })
  }

  // 5. Data quality & readiness
  const missingTotal = dataset.columns.reduce((acc, c) => acc + c.missingCount, 0)
  insights.push({
    id: 'data-quality',
    severity: dataset.qualityScore >= 97 ? 'positive' : 'warning',
    tag: 'Data Quality',
    title: `Dataset Completeness Score: ${dataset.qualityScore}%`,
    description:
      missingTotal === 0
        ? `Zero missing cells detected across all ${dataset.columns.length} columns and ${dataset.rows.length} rows. Schema is clean and analytics-ready.`
        : `${missingTotal} missing cells detected across ${dataset.columns.filter((c) => c.missingCount > 0).length} column(s). Use the Data Upload cleaner to impute or drop incomplete records.`,
    metricBadge: `${dataset.qualityScore}% clean`,
    impact: missingTotal === 0 ? 'Low' : 'Medium',
  })

  // 6. Strategic recommendation
  if (categories.length >= 2 && regions.length >= 2) {
    const growthTargetCat = categories[categories.length - 1]
    const topReg = regions[0]
    insights.push({
      id: 'strategic-rec',
      severity: 'info',
      tag: 'Recommendation',
      title: `Cross-Sell ${growthTargetCat.name} into ${topReg.region}`,
      description: `Bundle or promote ${growthTargetCat.name} (currently ${growthTargetCat.share}% share) inside high-velocity ${topReg.region} accounts to lift overall average value beyond ${formatCurrency(kpis.averageValue, currency)}.`,
      metricBadge: 'Actionable',
      impact: 'Medium',
    })
  }

  return insights
}

export function answerNaturalLanguageQuery(
  question: string,
  dataset: Dataset,
  kpis: KPIMetrics,
  trend: TrendPoint[],
  categories: CategorySlice[],
  regions: RegionBar[],
  anomalies: AnomalyRow[],
  currency: CurrencyCode,
): ChatAnswer {
  const q = question.toLowerCase()
  const ts = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })

  if (/(anomal|outlier|spike|unusual|weird)/.test(q)) {
    if (anomalies.length === 0) {
      return {
        question,
        answer: `No significant statistical outliers (|Z| ≥ 1.85) were found in "${dataset.name}". Values are distributed within normal variance around ${formatCurrency(kpis.averageValue, currency)}.`,
        highlights: [`0 outliers detected`, `Mean value: ${formatCurrency(kpis.averageValue, currency)}`],
        timestamp: ts,
      }
    }
    const top = anomalies[0]
    return {
      question,
      answer: `Detected ${anomalies.length} outlier record(s). The strongest ${top.direction} is "${top.label}" (${top.category}, ${top.region}) at ${formatCurrency(top.value, currency)} with a Z-score of ${top.zScore}σ.`,
      highlights: anomalies.slice(0, 3).map((a) => `${a.label}: ${formatCurrency(a.value, currency)} (${a.zScore}σ)`),
      timestamp: ts,
    }
  }

  if (/(region|country|city|location|campus|where|best market)/.test(q)) {
    const top = regions[0]
    const second = regions[1]
    return {
      question,
      answer: top
        ? `${top.region} is the #1 region in "${dataset.name}", generating ${formatCurrency(top.revenue, currency)} across ${top.records} records (avg ${formatCurrency(top.average, currency)}).${second ? ` ${second.region} follows at ${formatCurrency(second.revenue, currency)}.` : ''}`
        : 'No regional column is mapped for this dataset.',
      highlights: regions.slice(0, 3).map((r) => `${r.region}: ${formatCurrency(r.revenue, currency)} (${r.records} rows)`),
      timestamp: ts,
    }
  }

  if (/(category|product|segment|department|top|best selling|which)/.test(q)) {
    const top = categories[0]
    return {
      question,
      answer: top
        ? `${top.name} leads all categories with ${formatCurrency(top.value, currency)} (${top.share}% of total value across ${top.records} records).`
        : 'No category column is mapped for this dataset.',
      highlights: categories.slice(0, 3).map((c) => `${c.name}: ${c.share}% (${formatCurrency(c.value, currency)})`),
      timestamp: ts,
    }
  }

  if (/(growth|trend|month|forecast|momentum|increase|decrease)/.test(q)) {
    const first = trend[0]
    const last = trend[trend.length - 1]
    return {
      question,
      answer:
        trend.length >= 2
          ? `Period-over-period growth is ${kpis.growthPercentage >= 0 ? '+' : ''}${kpis.growthPercentage}%. Volume moved from ${formatCurrency(first.revenue, currency)} in ${first.period} to ${formatCurrency(last.revenue, currency)} in ${last.period}.`
          : `Only one time period is present (${first ? formatCurrency(first.revenue, currency) : 'N/A'}), so multi-period growth cannot be computed.`,
      highlights: [
        `Growth: ${kpis.growthPercentage >= 0 ? '+' : ''}${kpis.growthPercentage}%`,
        `Latest period: ${last ? `${last.period} (${formatCurrency(last.revenue, currency)})` : 'N/A'}`,
      ],
      timestamp: ts,
    }
  }

  if (/(quality|missing|null|clean|column|schema|row)/.test(q)) {
    const missing = dataset.columns.reduce((acc, c) => acc + c.missingCount, 0)
    return {
      question,
      answer: `"${dataset.name}" has ${dataset.rows.length} rows and ${dataset.columns.length} columns with a ${dataset.qualityScore}% completeness score (${missing} missing cells).`,
      highlights: dataset.columns.slice(0, 4).map((c) => `${c.name} (${c.type})`),
      timestamp: ts,
    }
  }

  // Default executive summary response
  return {
    question,
    answer: `Across ${kpis.totalRecords.toLocaleString()} filtered records in "${dataset.name}", total value is ${formatCurrency(kpis.totalRevenue, currency)} with an average of ${formatCurrency(kpis.averageValue, currency)} per record and ${kpis.growthPercentage >= 0 ? '+' : ''}${kpis.growthPercentage}% growth. Top category is ${kpis.topCategory} and top region is ${kpis.topRegion}.`,
    highlights: [
      `Total: ${formatCurrency(kpis.totalRevenue, currency)}`,
      `Avg: ${formatCurrency(kpis.averageValue, currency)}`,
      `Leader: ${kpis.topCategory} / ${kpis.topRegion}`,
    ],
    timestamp: ts,
  }
}
