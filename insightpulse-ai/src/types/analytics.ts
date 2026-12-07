export type AppView = 'landing' | 'dashboard' | 'upload' | 'insights' | 'datasets'

export type ColumnType = 'numeric' | 'currency' | 'date' | 'categorical' | 'text'

export interface ColumnProfile {
  name: string
  type: ColumnType
  nonNullCount: number
  missingCount: number
  uniqueCount: number
  min?: number
  max?: number
  mean?: number
  sampleValues: string[]
}

export interface DatasetMapping {
  dateColumn: string | null
  valueColumn: string | null
  categoryColumn: string | null
  regionColumn: string | null
}

export type DatasetRow = Record<string, string | number | null>

export interface Dataset {
  id: string
  name: string
  description: string
  source: 'sample' | 'uploaded'
  createdAt: string
  fileSizeBytes?: number
  columns: ColumnProfile[]
  rows: DatasetRow[]
  mapping: DatasetMapping
  qualityScore: number
}

export type DatePreset = 'all' | '30d' | '90d' | '180d' | 'custom'

export interface DashboardFilters {
  datePreset: DatePreset
  customStart: string
  customEnd: string
  category: string
  region: string
  search: string
}

export type CurrencyCode = 'USD' | 'INR' | 'EUR'
export type ThemeMode = 'navy-dark' | 'crisp-light'

export interface UserPreferences {
  currency: CurrencyCode
  theme: ThemeMode
  compactTable: boolean
  activeDatasetId: string
}

export interface KPIMetrics {
  totalRecords: number
  totalRevenue: number
  averageValue: number
  growthPercentage: number
  previousPeriodRevenue: number
  topCategory: string
  topRegion: string
  filteredOutCount: number
}

export interface TrendPoint {
  period: string
  sortKey: string
  revenue: number
  average: number
  records: number
  movingAvg: number
}

export interface CategorySlice {
  name: string
  value: number
  records: number
  share: number
}

export interface RegionBar {
  region: string
  revenue: number
  records: number
  average: number
}

export interface AnomalyRow {
  rowIndex: number
  label: string
  date: string
  category: string
  region: string
  value: number
  zScore: number
  direction: 'spike' | 'drop'
}

export interface InsightItem {
  id: string
  severity: 'positive' | 'warning' | 'info' | 'anomaly'
  tag: 'Trend' | 'Category' | 'Region' | 'Anomaly' | 'Data Quality' | 'Recommendation'
  title: string
  description: string
  metricBadge?: string
  impact: 'High' | 'Medium' | 'Low'
}

export interface ChatAnswer {
  question: string
  answer: string
  highlights: string[]
  timestamp: string
}
