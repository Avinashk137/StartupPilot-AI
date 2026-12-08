import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import DashboardPage from '@/pages/dashboard/DashboardPage'
import { DashboardInsightsModal } from '@/pages/dashboard/DashboardInsightsModal'
import ProjectDetailPage from '@/pages/projects/ProjectDetailPage'
import api from '@/lib/api'

vi.mock('@/lib/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}))

describe('DashboardPage status and KPI components', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders KPI counts and project status badges from API responses', async () => {
    const mockedGet = vi.mocked(api.get)
    mockedGet.mockImplementation((url: string) => {
      if (url.startsWith('/dashboard/stats')) {
        return Promise.resolve({
          data: {
            data: {
              total_projects: 4,
              completed_projects: 1,
              partial_projects: 1,
              processing_projects: 1,
              failed_projects: 1,
              unread_notifications: 2,
            },
          },
        })
      }
      if (url.startsWith('/dashboard/activity')) {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 'act-1',
                action: 'Project Created',
                project_name: 'FitCoach AI',
                created_at: new Date().toISOString(),
              },
            ],
          },
        })
      }
      if (url.startsWith('/dashboard/notifications')) {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 'n1',
                title: 'Analysis Complete',
                message: 'All 5 reports ready.',
                is_read: false,
              },
            ],
          },
        })
      }
      if (url.startsWith('/projects')) {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 'p1',
                business_name: 'Alpha Tech',
                industry: 'Technology',
                country: 'India',
                status: 'completed',
                progress_percent: 100,
              },
              {
                id: 'p2',
                business_name: 'Beta Health',
                industry: 'Healthcare',
                country: 'India',
                status: 'processing',
                progress_percent: 40,
              },
              {
                id: 'p3',
                business_name: 'Gamma Fin',
                industry: 'Finance',
                country: 'India',
                status: 'partial',
                progress_percent: 60,
              },
            ],
          },
        })
      }
      return Promise.resolve({ data: { data: [] } })
    })

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('CEO Dashboard')).toBeInTheDocument()
    expect(screen.getByText('Total Projects')).toBeInTheDocument()
    expect(screen.getByText('4')).toBeInTheDocument()
    expect(screen.getByText('Alpha Tech')).toBeInTheDocument()
    expect(screen.getByText('Beta Health')).toBeInTheDocument()
    expect(screen.getByText('Gamma Fin')).toBeInTheDocument()

    expect(screen.getByText('Completed', { selector: 'span' })).toBeInTheDocument()
    expect(screen.getByText('Processing', { selector: 'span' })).toBeInTheDocument()
    expect(screen.getByText('Partial', { selector: 'span' })).toBeInTheDocument()
    expect(screen.getByText('Analysis Complete')).toBeInTheDocument()
  })

  it('renders empty-state CTA when user has zero projects', async () => {
    const mockedGet = vi.mocked(api.get)
    mockedGet.mockImplementation((url: string) => {
      if (url.startsWith('/dashboard/stats')) {
        return Promise.resolve({
          data: {
            data: {
              total_projects: 0,
              completed_projects: 0,
              partial_projects: 0,
              unread_notifications: 0,
            },
          },
        })
      }
      return Promise.resolve({ data: { data: [] } })
    })

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Ready to launch?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /create first project/i })).toBeInTheDocument()
    expect(screen.getByText('No projects yet')).toBeInTheDocument()
  })
})

describe('ProjectDetailPage status cards and resume action', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('displays live 5-agent status cards when project is processing', async () => {
    const mockedGet = vi.mocked(api.get)
    mockedGet.mockImplementation((url: string) => {
      if (url === '/projects/proj-1') {
        return Promise.resolve({
          data: {
            data: {
              id: 'proj-1',
              business_name: 'FitCoach AI',
              industry: 'Fitness',
              country: 'India',
              budget: 500000,
              budget_currency: 'INR',
              status: 'processing',
              progress_percent: 40,
              current_agent: 'business_plan',
              business_idea: 'AI coaching platform',
              created_at: new Date().toISOString(),
            },
          },
        })
      }
      if (url === '/projects/proj-1/agent-logs') {
        return Promise.resolve({
          data: {
            data: [
              { agent_name: 'research', status: 'completed' },
              { agent_name: 'finance', status: 'failed' },
            ],
          },
        })
      }
      if (url === '/projects/proj-1/status') {
        return Promise.resolve({
          data: {
            data: {
              status: 'processing',
              progress_percent: 40,
              current_agent: 'business_plan',
              is_modified: false,
            },
          },
        })
      }
      if (url === '/projects/proj-1/reports') {
        return Promise.resolve({
          data: {
            data: {
              research: { status: 'completed', available: true },
              competitor: { status: 'pending', available: false },
              business_plan: { status: 'running', available: false },
              finance: { status: 'failed', available: false },
              marketing: { status: 'pending', available: false },
            },
          },
        })
      }
      return Promise.resolve({ data: { data: {} } })
    })

    render(
      <MemoryRouter initialEntries={['/projects/proj-1']}>
        <Routes>
          <Route path="/projects/:id" element={<ProjectDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('AI Analysis in Progress')).toBeInTheDocument()
    expect(screen.getByText('40%')).toBeInTheDocument()
    expect(screen.getByText('Research Agent')).toBeInTheDocument()
    expect(screen.getByText('Business Plan Agent')).toBeInTheDocument()
    expect(screen.getByText('Finance Agent')).toBeInTheDocument()
    expect(screen.getByText('Running')).toBeInTheDocument()
    expect(screen.getByText('Failed')).toBeInTheDocument()
    expect(screen.getAllByText('Queued').length).toBeGreaterThanOrEqual(2)
  })

  it('triggers resume_mode when clicking Resume & Retry Failed on partial project', async () => {
    const mockedGet = vi.mocked(api.get)
    const mockedPost = vi.mocked(api.post)
    mockedPost.mockResolvedValueOnce({ data: { success: true } })

    mockedGet.mockImplementation((url: string) => {
      if (url === '/projects/proj-1') {
        return Promise.resolve({
          data: {
            data: {
              id: 'proj-1',
              business_name: 'FitCoach AI',
              industry: 'Fitness',
              country: 'India',
              status: 'partial',
              progress_percent: 60,
              business_idea: 'AI coaching platform',
              created_at: new Date().toISOString(),
            },
          },
        })
      }
      if (url === '/projects/proj-1/agent-logs') return Promise.resolve({ data: { data: [] } })
      if (url === '/projects/proj-1/status') {
        return Promise.resolve({ data: { data: { status: 'partial', progress_percent: 60 } } })
      }
      if (url === '/projects/proj-1/reports') {
        return Promise.resolve({ data: { data: {} } })
      }
      return Promise.resolve({ data: { data: {} } })
    })

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/projects/proj-1']}>
        <Routes>
          <Route path="/projects/:id" element={<ProjectDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    const resumeBtn = await screen.findByRole('button', { name: /resume & retry failed/i })
    await user.click(resumeBtn)

    await waitFor(() => {
      expect(mockedPost).toHaveBeenCalledWith('/projects/proj-1/run', { resume_mode: true })
    })
  })
})

describe('DashboardInsightsModal status filters and actions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders partial project diagnostics and triggers resume_mode or retry_mode', async () => {
    const mockedGet = vi.mocked(api.get)
    const mockedPost = vi.mocked(api.post)
    mockedPost.mockResolvedValue({ data: { success: true } })

    mockedGet.mockResolvedValue({
      data: {
        data: [
          {
            id: 'p-partial',
            business_name: 'Delta Cloud',
            industry: 'Technology',
            country: 'India',
            state: 'Maharashtra',
            business_idea: 'Cloud cost optimizer',
            status: 'partial',
            progress_percent: 60,
            ai_diagnostics: {
              research: { status: 'success' },
              competitor: { status: 'success' },
              business_plan: { status: 'success' },
              finance: { status: 'failed' },
              marketing: { status: 'failed' },
            },
            created_at: new Date().toISOString(),
          },
        ],
      },
    })

    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <DashboardInsightsModal open={true} onOpenChange={vi.fn()} initialFilter="partial" />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Delta Cloud')).toBeInTheDocument()
    expect(screen.getByText('60%')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^resume$/i }))
    await waitFor(() => {
      expect(mockedPost).toHaveBeenCalledWith('/projects/p-partial/run', { resume_mode: true })
    })

    await user.click(screen.getByRole('button', { name: /^retry$/i }))
    await waitFor(() => {
      expect(mockedPost).toHaveBeenCalledWith('/projects/p-partial/run', { retry_mode: true })
    })
  })
})
