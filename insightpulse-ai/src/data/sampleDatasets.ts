import { Dataset, DatasetRow } from '../types/analytics'
import { buildDatasetFromRows } from '../utils/dataProfiler'

function generateSaasRows(): DatasetRow[] {
  const categories = ['AI Analytics Suite', 'Cloud Data Sync', 'Enterprise BI', 'API Connectors', 'Team Workspaces']
  const regions = ['North America', 'Europe', 'Asia Pacific', 'Latin America', 'Middle East']
  const plans = ['Starter', 'Growth', 'Scale', 'Enterprise']
  const baseRevByCategory: Record<string, number> = {
    'AI Analytics Suite': 4200,
    'Cloud Data Sync': 2900,
    'Enterprise BI': 5400,
    'API Connectors': 1850,
    'Team Workspaces': 2300,
  }
  const regionMultiplier: Record<string, number> = {
    'North America': 1.32,
    Europe: 1.12,
    'Asia Pacific': 1.18,
    'Latin America': 0.82,
    'Middle East': 0.94,
  }

  const rows: DatasetRow[] = []
  // 12 months: Jan 2026 to Dec 2026 (aligned up to Dec 03, 2026)
  for (let m = 0; m < 12; m++) {
    const monthStr = String(m + 1).padStart(2, '0')
    const growthFactor = 1 + m * 0.048 // strong realistic SaaS growth curve
    for (let k = 0; k < 8; k++) {
      const cat = categories[(m * 3 + k) % categories.length]
      const reg = regions[(m * 2 + k * 3) % regions.length]
      const plan = plans[(m + k) % plans.length]
      const day = String(Math.min(28, 2 + k * 3 + (m % 3))).padStart(2, '0')
      const noise = 0.86 + ((m * 7 + k * 13) % 35) / 100
      const spike = m === 10 && k === 2 ? 2.65 : 1 // realistic enterprise spike in Nov for anomaly detector
      const revenue = Math.round(baseRevByCategory[cat] * regionMultiplier[reg] * growthFactor * noise * spike)
      const seats = Math.max(4, Math.round(revenue / 185))
      const conversionRate = Number((3.1 + ((m + k) % 5) * 0.65).toFixed(1))

      rows.push({
        Order_ID: `IP-${2026}${monthStr}-${String(rows.length + 1).padStart(3, '0')}`,
        Date: `2026-${monthStr}-${day}`,
        Category: cat,
        Region: reg,
        Plan_Tier: plan,
        Revenue: revenue,
        Active_Seats: seats,
        Conversion_Rate: conversionRate,
        Customer_Type: seats > 28 ? 'Enterprise' : seats > 14 ? 'Mid-Market' : 'SMB',
      })
    }
  }
  return rows
}

function generateEcommerceRows(): DatasetRow[] {
  const categories = ['Electronics', 'Smart Wearables', 'Home Automation', 'Audio Gear', 'Accessories']
  const regions = ['North America', 'Europe', 'Asia Pacific', 'India', 'United Kingdom']
  const channels = ['Direct Web', 'Mobile App', 'Marketplace', 'Affiliate']
  const baseByCat: Record<string, number> = {
    Electronics: 1450,
    'Smart Wearables': 980,
    'Home Automation': 1220,
    'Audio Gear': 760,
    Accessories: 420,
  }

  const rows: DatasetRow[] = []
  for (let m = 5; m < 12; m++) {
    const monthStr = String(m + 1).padStart(2, '0')
    const seasonal = m === 10 ? 1.45 : m === 11 ? 1.32 : 1 + (m - 5) * 0.04
    for (let k = 0; k < 10; k++) {
      const cat = categories[(m + k * 2) % categories.length]
      const reg = regions[(m * 3 + k) % regions.length]
      const day = String(Math.min(28, 1 + k * 2 + (m % 4))).padStart(2, '0')
      const variance = 0.8 + ((m * 11 + k * 17) % 45) / 100
      const revenue = Math.round(baseByCat[cat] * seasonal * variance)
      const units = Math.max(1, Math.round(revenue / 190))

      rows.push({
        Transaction_ID: `EC-${monthStr}${day}-${100 + rows.length}`,
        Date: `2026-${monthStr}-${day}`,
        Category: cat,
        Region: reg,
        Sales_Channel: channels[(m + k) % channels.length],
        Revenue: revenue,
        Units_Sold: units,
        Avg_Order_Value: Math.round(revenue / units),
        Return_Risk: units > 8 ? 'Low' : 'Moderate',
      })
    }
  }
  return rows
}

function generateStudentAnalyticsRows(): DatasetRow[] {
  const departments = ['Data Science', 'Computer Science', 'Business Analytics', 'Design & UX', 'FinTech Lab']
  const campuses = ['Main Campus', 'North Innovation Hub', 'Online Cohort', 'City Research Center']
  const baseGrant: Record<string, number> = {
    'Data Science': 3100,
    'Computer Science': 2800,
    'Business Analytics': 2400,
    'Design & UX': 1950,
    'FinTech Lab': 3450,
  }

  const rows: DatasetRow[] = []
  for (let m = 6; m < 12; m++) {
    const monthStr = String(m + 1).padStart(2, '0')
    for (let k = 0; k < 8; k++) {
      const dept = departments[(m + k) % departments.length]
      const campus = campuses[(m * 2 + k) % campuses.length]
      const day = String(Math.min(28, 3 + k * 3)).padStart(2, '0')
      const factor = 0.88 + ((m * 5 + k * 9) % 30) / 100 + (m - 6) * 0.035
      const fundingValue = Math.round(baseGrant[dept] * factor)
      const participants = 18 + ((m * 3 + k * 7) % 42)
      const completionPct = Number((74 + ((m + k * 2) % 24)).toFixed(1))

      rows.push({
        Cohort_ID: `EDU-${monthStr}-${rows.length + 1}`,
        Date: `2026-${monthStr}-${day}`,
        Department: dept,
        Campus: campus,
        Project_Budget: fundingValue,
        Enrolled_Students: participants,
        Completion_Score: completionPct,
        Hackathon_Ready: completionPct >= 85 ? 'Yes' : 'In Progress',
      })
    }
  }
  return rows
}

export const SAMPLE_DATASETS: Dataset[] = [
  buildDatasetFromRows({
    id: 'sample-saas-2026',
    name: 'Global SaaS Revenue 2026',
    description: 'B2B subscription revenue, seat expansion, and regional performance across 96 transactions.',
    source: 'sample',
    rows: generateSaasRows(),
    createdAt: '2026-12-01T09:00:00.000Z',
  }),
  buildDatasetFromRows({
    id: 'sample-ecommerce-2026',
    name: 'OmniChannel Retail Pulse',
    description: 'Multi-region e-commerce orders, units sold, and seasonal Q3–Q4 retail revenue trends.',
    source: 'sample',
    rows: generateEcommerceRows(),
    createdAt: '2026-11-28T14:30:00.000Z',
  }),
  buildDatasetFromRows({
    id: 'sample-campus-2026',
    name: 'University Research & Cohorts',
    description: 'Academic department budgets, student enrollment, and project completion metrics.',
    source: 'sample',
    rows: generateStudentAnalyticsRows(),
    createdAt: '2026-11-25T11:15:00.000Z',
  }),
]

export const SAMPLE_CSV_TEMPLATE = `Date,Category,Region,Revenue,Units_Sold,Customer_Segment
2026-07-05,AI Analytics,North America,4850,14,Enterprise
2026-07-14,Cloud Sync,Europe,3120,9,Mid-Market
2026-07-22,Data Pipelines,Asia Pacific,2780,11,SMB
2026-08-04,AI Analytics,Europe,5240,16,Enterprise
2026-08-18,BI Dashboards,North America,3940,12,Mid-Market
2026-08-26,Cloud Sync,Latin America,1890,7,SMB
2026-09-09,AI Analytics,Asia Pacific,5610,18,Enterprise
2026-09-19,Data Pipelines,North America,4320,13,Mid-Market
2026-09-28,BI Dashboards,Europe,3680,10,Mid-Market
2026-10-06,AI Analytics,North America,6490,21,Enterprise
2026-10-16,Cloud Sync,Asia Pacific,3850,12,Mid-Market
2026-10-25,Data Pipelines,Middle East,2940,9,SMB
2026-11-04,AI Analytics,North America,7820,25,Enterprise
2026-11-15,BI Dashboards,Europe,4490,15,Mid-Market
2026-11-24,Cloud Sync,North America,5180,17,Enterprise
2026-12-01,AI Analytics,Asia Pacific,8150,26,Enterprise`
