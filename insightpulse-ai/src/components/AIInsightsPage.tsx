import React, { useMemo, useState } from 'react'
import {
  AlertOctagon,
  BrainCircuit,
  CheckCircle2,
  Download,
  Info,
  MessageSquare,
  Send,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react'
import { ChatAnswer, CurrencyCode, Dataset, ThemeMode } from '../types/analytics'
import {
  answerNaturalLanguageQuery,
  computeCategoryDistribution,
  computeKPIs,
  computeRegionalPerformance,
  computeTrendSeries,
  detectAnomalies,
  formatCurrency,
  generateAIInsights,
} from '../utils/analyticsEngine'

interface AIInsightsPageProps {
  dataset: Dataset
  currency: CurrencyCode
  theme: ThemeMode
}

const SUGGESTED_QUESTIONS = [
  'Give me an executive summary of this dataset',
  'Which region performs best?',
  'What is the top performing category?',
  'Are there any anomalies or spikes?',
  'What is the period growth trend?',
]

export const AIInsightsPage: React.FC<AIInsightsPageProps> = ({ dataset, currency, theme }) => {
  const isDark = theme === 'navy-dark'
  const [question, setQuestion] = useState('')
  const [qaHistory, setQaHistory] = useState<ChatAnswer[]>([])

  const trend = useMemo(() => computeTrendSeries(dataset, dataset.rows), [dataset])
  const categories = useMemo(() => computeCategoryDistribution(dataset, dataset.rows), [dataset])
  const regions = useMemo(() => computeRegionalPerformance(dataset, dataset.rows), [dataset])
  const kpis = useMemo(
    () => computeKPIs(dataset, dataset.rows, trend, categories, regions),
    [dataset, trend, categories, regions],
  )
  const anomalies = useMemo(() => detectAnomalies(dataset, dataset.rows), [dataset])
  const insights = useMemo(
    () => generateAIInsights(dataset, kpis, trend, categories, regions, anomalies, currency),
    [dataset, kpis, trend, categories, regions, anomalies, currency],
  )

  const cardSurface = isDark
    ? 'bg-[#0C1428]/90 border-white/10 text-white'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm'
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500'

  const handleAsk = (qText: string) => {
    const trimmed = qText.trim()
    if (!trimmed) return
    const res = answerNaturalLanguageQuery(
      trimmed,
      dataset,
      kpis,
      trend,
      categories,
      regions,
      anomalies,
      currency,
    )
    setQaHistory((prev) => [res, ...prev])
    setQuestion('')
  }

  const handleExportReport = () => {
    const mdLines = [
      `# InsightPulse AI — Executive Analytics Report`,
      `Dataset: **${dataset.name}**`,
      `Generated: ${new Date().toLocaleString()}`,
      ``,
      `## Key Performance Indicators`,
      `- Total Records: ${kpis.totalRecords}`,
      `- Total Value: ${formatCurrency(kpis.totalRevenue, currency)}`,
      `- Average Value: ${formatCurrency(kpis.averageValue, currency)}`,
      `- Growth Percentage: ${kpis.growthPercentage >= 0 ? '+' : ''}${kpis.growthPercentage}%`,
      `- Data Quality Score: ${dataset.qualityScore}%`,
      ``,
      `## AI-Generated Insights`,
      ...insights.map((ins) => `### [${ins.tag}] ${ins.title}\n${ins.description}\n`),
      ``,
      `## Statistical Anomalies`,
      ...(anomalies.length === 0
        ? ['No significant anomalies detected.']
        : anomalies.map(
            (a) =>
              `- **${a.label}** (${a.date}, ${a.category}, ${a.region}): ${formatCurrency(a.value, currency)} (Z = ${a.zScore})`,
          )),
    ]

    const blob = new Blob([mdLines.join('\n')], { type: 'text/markdown;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${dataset.name.toLowerCase().replace(/\s+/g, '_')}_insights_report.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header Banner */}
      <section className="rounded-2xl border border-indigo-400/25 bg-gradient-to-r from-[#0E1835] via-[#13183D] to-[#1D1542] p-6 text-white shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-200">
              <BrainCircuit className="h-3.5 w-3.5 text-violet-300" />
              Automated Decision Intelligence
            </div>
            <h2 className="text-xl sm:text-2xl font-bold">AI Insights for “{dataset.name}”</h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Synthesized {insights.length} strategic takeaways and scanned {dataset.rows.length} records for statistical outliers and growth drivers.
            </p>
          </div>
          <button
            onClick={handleExportReport}
            className="inline-flex items-center gap-2 self-start md:self-auto rounded-xl bg-white text-slate-950 px-4 py-2.5 text-xs sm:text-sm font-bold hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <Download className="h-4 w-4" />
            Export Report (.md)
          </button>
        </div>
      </section>

      {/* Ask InsightPulse AI Natural Language Query */}
      <section className={`rounded-2xl border p-5 sm:p-6 ${cardSurface}`}>
        <div className="flex items-center gap-2 mb-3">
          <MessageSquare className="h-5 w-5 text-violet-400" />
          <h3 className="text-base font-bold">Ask InsightPulse AI</h3>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleAsk(question)
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a question (e.g., Which region performs best? Any anomalies?)"
            className={`flex-1 rounded-xl border px-4 py-2.5 text-sm outline-none ${
              isDark
                ? 'bg-[#080E1F] border-white/15 text-white placeholder:text-slate-500 focus:border-indigo-400'
                : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-indigo-500'
            }`}
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110 transition-all cursor-pointer"
          >
            <Send className="h-4 w-4" />
            Ask AI
          </button>
        </form>

        <div className="flex flex-wrap gap-2 mt-3">
          {SUGGESTED_QUESTIONS.map((sq) => (
            <button
              key={sq}
              onClick={() => handleAsk(sq)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                isDark
                  ? 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-indigo-500/20 hover:border-indigo-400/40'
                  : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-indigo-50'
              }`}
            >
              {sq}
            </button>
          ))}
        </div>

        {qaHistory.length > 0 && (
          <div className="mt-5 space-y-3">
            {qaHistory.map((item, idx) => (
              <div
                key={idx}
                className={`rounded-xl border p-4 ${
                  isDark ? 'bg-[#080E1F] border-indigo-400/25' : 'bg-indigo-50/60 border-indigo-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-indigo-400">Q: {item.question}</span>
                  <span className={mutedText}>{item.timestamp}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed">{item.answer}</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {item.highlights.map((h) => (
                    <span
                      key={h}
                      className="rounded-lg bg-indigo-500/15 border border-indigo-400/25 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-300"
                    >
                      {h}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Automated Insight Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {insights.map((item) => {
          const badgeColors: Record<typeof item.severity, string> = {
            positive: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300',
            warning: 'border-amber-400/30 bg-amber-500/10 text-amber-300',
            anomaly: 'border-rose-400/30 bg-rose-500/10 text-rose-300',
            info: 'border-blue-400/30 bg-blue-500/10 text-blue-300',
          }
          const Icon =
            item.severity === 'positive'
              ? TrendingUp
              : item.severity === 'anomaly'
                ? Zap
                : item.severity === 'warning'
                  ? AlertOctagon
                  : Sparkles

          return (
            <div key={item.id} className={`rounded-2xl border p-5 flex flex-col justify-between ${cardSurface}`}>
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badgeColors[item.severity]}`}>
                    <Icon className="h-3 w-3" />
                    {item.tag}
                  </span>
                  {item.metricBadge && (
                    <span className={`text-xs font-bold ${mutedText}`}>{item.metricBadge}</span>
                  )}
                </div>
                <h4 className="text-base font-bold">{item.title}</h4>
                <p className={`mt-2 text-xs sm:text-sm leading-relaxed ${mutedText}`}>{item.description}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                <span className={mutedText}>Decision Impact</span>
                <span
                  className={`font-semibold ${
                    item.impact === 'High' ? 'text-violet-400' : item.impact === 'Medium' ? 'text-blue-400' : 'text-emerald-400'
                  }`}
                >
                  {item.impact} Priority
                </span>
              </div>
            </div>
          )
        })}
      </section>

      {/* Statistical Anomalies Table */}
      <section className={`rounded-2xl border p-5 sm:p-6 ${cardSurface}`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-amber-400" />
            <div>
              <h3 className="text-base font-bold">Statistical Outlier & Anomaly Scanner</h3>
              <p className={`text-xs ${mutedText}`}>Records exceeding |Z-score| ≥ 1.85 from dataset mean</p>
            </div>
          </div>
          <span className="rounded-full bg-amber-500/15 border border-amber-400/25 px-3 py-1 text-xs font-semibold text-amber-300">
            {anomalies.length} Detected
          </span>
        </div>

        {anomalies.length === 0 ? (
          <div className={`rounded-xl border p-6 text-center text-sm flex flex-col items-center gap-2 ${isDark ? 'border-white/10 bg-white/[0.02]' : 'border-slate-200 bg-slate-50'}`}>
            <CheckCircle2 className="h-6 w-6 text-emerald-400" />
            <p className="font-semibold">All values lie within normal statistical variance</p>
            <p className={`text-xs ${mutedText}`}>No extreme spikes or drops found in {dataset.mapping.valueColumn ?? 'primary metric'}.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={isDark ? 'bg-[#080E1F] text-slate-300' : 'bg-slate-100 text-slate-700'}>
                  <th className="px-4 py-3 text-xs font-semibold">Row #</th>
                  <th className="px-4 py-3 text-xs font-semibold">Record Identifier</th>
                  <th className="px-4 py-3 text-xs font-semibold">Date</th>
                  <th className="px-4 py-3 text-xs font-semibold">Category</th>
                  <th className="px-4 py-3 text-xs font-semibold">Region</th>
                  <th className="px-4 py-3 text-xs font-semibold">Value</th>
                  <th className="px-4 py-3 text-xs font-semibold">Z-Score</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-white/10' : 'divide-slate-200'}`}>
                {anomalies.map((a) => (
                  <tr key={a.rowIndex} className={isDark ? 'hover:bg-white/[0.04]' : 'hover:bg-slate-50'}>
                    <td className="px-4 py-3 text-xs font-mono">#{a.rowIndex}</td>
                    <td className="px-4 py-3 text-xs font-semibold">{a.label}</td>
                    <td className="px-4 py-3 text-xs">{a.date}</td>
                    <td className="px-4 py-3 text-xs">{a.category}</td>
                    <td className="px-4 py-3 text-xs">{a.region}</td>
                    <td className="px-4 py-3 text-xs font-bold">{formatCurrency(a.value, currency)}</td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold ${
                          a.direction === 'spike'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        <Info className="h-3 w-3" />
                        {a.zScore > 0 ? `+${a.zScore}` : a.zScore}σ
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
