# InsightPulse AI — Smart Data Analytics & Insights Platform

> **"Turn Your Data Into Powerful Insights."**

Built for an 8-hour hackathon under the theme **Data Analytics & Insights**, InsightPulse AI is an interactive, browser-first SaaS data analytics platform for students, businesses, and organizations.

## Features
- **Landing Page**: Hero showcase with live interactive chart preview, Features, How It Works, About, and Footer.
- **Main Dashboard**:
  - 4 Dynamic KPI Cards (`Total Records`, `Total Revenue`, `Average Value`, `Growth Percentage`)
  - Interactive Date Range Filters (`All Time`, `Last 30D`, `Last 90D`, `Last 6M`, `Custom Range`) plus Category & Region filters
  - Recharts Visualizations: Revenue Trend + Moving Average Line Chart, Category Distribution Donut Chart, Regional Performance Bar Chart
  - Data Overview & Sortable/Searchable/Paginated Dataset Table
- **CSV Data Upload & Profiling**:
  - Drag-and-drop CSV upload powered by PapaParse
  - File validation, automatic column type inference (`date`, `currency`, `numeric`, `categorical`, `text`), and total rows/columns summary
  - Missing value handling (Auto-fill mean/unknown or drop incomplete rows) & column role mapper
  - LocalStorage persistence
- **AI Insights & Anomaly Explorer**:
  - Automated trend, category, region, data quality, and strategic insights
  - Z-score statistical anomaly scanner
  - Natural-language "Ask InsightPulse AI" query bar & Markdown report export

## Tech Stack
- React 19 + TypeScript + Vite
- Tailwind CSS v4
- Recharts
- Lucide React
- PapaParse
- LocalStorage

## Run Locally
```bash
npm install
npm run dev
```
