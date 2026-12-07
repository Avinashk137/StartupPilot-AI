import { SAMPLE_DATASETS } from '../data/sampleDatasets'
import { Dataset, UserPreferences } from '../types/analytics'

const DATASETS_STORAGE_KEY = 'insightpulse_uploaded_datasets_v1'
const PREFERENCES_STORAGE_KEY = 'insightpulse_preferences_v1'

export const DEFAULT_PREFERENCES: UserPreferences = {
  currency: 'USD',
  theme: 'navy-dark',
  compactTable: false,
  activeDatasetId: SAMPLE_DATASETS[0].id,
}

export function loadUserPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFERENCES_STORAGE_KEY)
    if (!raw) return DEFAULT_PREFERENCES
    const parsed = JSON.parse(raw) as Partial<UserPreferences>
    return {
      currency: parsed.currency ?? DEFAULT_PREFERENCES.currency,
      theme: parsed.theme ?? DEFAULT_PREFERENCES.theme,
      compactTable: parsed.compactTable ?? DEFAULT_PREFERENCES.compactTable,
      activeDatasetId: parsed.activeDatasetId ?? DEFAULT_PREFERENCES.activeDatasetId,
    }
  } catch {
    return DEFAULT_PREFERENCES
  }
}

export function saveUserPreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadUploadedDatasets(): Dataset[] {
  try {
    const raw = localStorage.getItem(DATASETS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Dataset[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter((d) => d && typeof d.id === 'string' && Array.isArray(d.rows))
  } catch {
    return []
  }
}

export function saveUploadedDatasets(datasets: Dataset[]): { ok: boolean; error?: string } {
  try {
    const customOnly = datasets.filter((d) => d.source === 'uploaded')
    const serialized = JSON.stringify(customOnly)
    localStorage.setItem(DATASETS_STORAGE_KEY, serialized)
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Could not persist dataset in LocalStorage (${err.message}). Try removing older datasets or uploading a smaller CSV.`
          : 'LocalStorage quota exceeded. Please delete an older uploaded dataset.',
    }
  }
}

export function clearUploadedDatasets(): void {
  try {
    localStorage.removeItem(DATASETS_STORAGE_KEY)
  } catch {
    // Ignore
  }
}
