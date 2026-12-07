import { useEffect, useMemo, useState } from 'react'
import { AIInsightsPage } from './components/AIInsightsPage'
import { DataUploadPage } from './components/DataUploadPage'
import { LandingPage } from './components/LandingPage'
import { MainDashboard } from './components/MainDashboard'
import { SavedDatasetsPage } from './components/SavedDatasetsPage'
import { SidebarLayout } from './components/SidebarLayout'
import { SAMPLE_DATASETS } from './data/sampleDatasets'
import { AppView, CurrencyCode, Dataset, UserPreferences } from './types/analytics'
import {
  clearUploadedDatasets,
  loadUploadedDatasets,
  loadUserPreferences,
  saveUploadedDatasets,
  saveUserPreferences,
} from './utils/storage'

export function App() {
  const [activeView, setActiveView] = useState<AppView>('landing')
  const [uploadedDatasets, setUploadedDatasets] = useState<Dataset[]>(() => loadUploadedDatasets())
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadUserPreferences())

  const allDatasets = useMemo(() => [...uploadedDatasets, ...SAMPLE_DATASETS], [uploadedDatasets])

  const activeDataset = useMemo(
    () => allDatasets.find((d) => d.id === preferences.activeDatasetId) ?? SAMPLE_DATASETS[0],
    [allDatasets, preferences.activeDatasetId],
  )

  useEffect(() => {
    saveUserPreferences(preferences)
  }, [preferences])

  const updatePreferences = (patch: Partial<UserPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }))
  }

  const handleSelectDataset = (id: string) => {
    updatePreferences({ activeDatasetId: id })
  }

  const handleSaveUploadedDataset = (dataset: Dataset): { ok: boolean; error?: string } => {
    const nextUploaded = [dataset, ...uploadedDatasets.filter((d) => d.id !== dataset.id)]
    const result = saveUploadedDatasets(nextUploaded)
    if (!result.ok) return result
    setUploadedDatasets(nextUploaded)
    updatePreferences({ activeDatasetId: dataset.id })
    return { ok: true }
  }

  const handleDeleteUploadedDataset = (id: string) => {
    const nextUploaded = uploadedDatasets.filter((d) => d.id !== id)
    saveUploadedDatasets(nextUploaded)
    setUploadedDatasets(nextUploaded)
    if (preferences.activeDatasetId === id) {
      updatePreferences({ activeDatasetId: SAMPLE_DATASETS[0].id })
    }
  }

  const handleResetCustomData = () => {
    clearUploadedDatasets()
    setUploadedDatasets([])
    updatePreferences({ activeDatasetId: SAMPLE_DATASETS[0].id })
  }

  if (activeView === 'landing') {
    return (
      <LandingPage
        savedDatasetCount={uploadedDatasets.length}
        onGetStarted={(targetView = 'dashboard') => setActiveView(targetView)}
      />
    )
  }

  return (
    <SidebarLayout
      activeView={activeView}
      onNavigate={setActiveView}
      datasets={allDatasets}
      activeDataset={activeDataset}
      onSelectDataset={handleSelectDataset}
      theme={preferences.theme}
      onToggleTheme={() =>
        updatePreferences({
          theme: preferences.theme === 'navy-dark' ? 'crisp-light' : 'navy-dark',
        })
      }
      currency={preferences.currency}
      onChangeCurrency={(currency: CurrencyCode) => updatePreferences({ currency })}
    >
      {activeView === 'dashboard' && (
        <MainDashboard
          dataset={activeDataset}
          allDatasets={allDatasets}
          onSelectDataset={handleSelectDataset}
          onNavigate={setActiveView}
          currency={preferences.currency}
          theme={preferences.theme}
          compactTable={preferences.compactTable}
        />
      )}

      {activeView === 'upload' && (
        <DataUploadPage
          theme={preferences.theme}
          onSaveDataset={handleSaveUploadedDataset}
          onAnalyzeInDashboard={() => setActiveView('dashboard')}
        />
      )}

      {activeView === 'insights' && (
        <AIInsightsPage
          dataset={activeDataset}
          currency={preferences.currency}
          theme={preferences.theme}
        />
      )}

      {activeView === 'datasets' && (
        <SavedDatasetsPage
          datasets={allDatasets}
          activeDatasetId={activeDataset.id}
          preferences={preferences}
          onSelectDataset={handleSelectDataset}
          onDeleteDataset={handleDeleteUploadedDataset}
          onResetCustomData={handleResetCustomData}
          onUpdatePreferences={updatePreferences}
          onNavigate={setActiveView}
        />
      )}
    </SidebarLayout>
  )
}

export default App
