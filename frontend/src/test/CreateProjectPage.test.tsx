import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import CreateProjectPage from '@/pages/projects/CreateProjectPage'
import api from '@/lib/api'

vi.mock('@/lib/api', () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
  },
}))

function renderCreateProject() {
  return render(
    <MemoryRouter initialEntries={['/projects/new']}>
      <Routes>
        <Route path="/projects/new" element={<CreateProjectPage />} />
        <Route path="/projects/:id" element={<div>Project Detail Created</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('CreateProjectPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('validates step 1 fields before advancing to step 2', async () => {
    const user = userEvent.setup()
    renderCreateProject()

    await user.click(screen.getByRole('button', { name: /next/i }))

    expect(screen.getByText('Business name is required')).toBeInTheDocument()
    expect(screen.getByText('Business idea is required')).toBeInTheDocument()
    expect(screen.getByText('Please select an industry')).toBeInTheDocument()

    await user.type(screen.getByLabelText(/business name/i), 'FitCoach AI')
    await user.type(screen.getByLabelText(/business idea/i), 'Short')
    await user.click(screen.getByRole('button', { name: /next/i }))

    expect(
      screen.getByText('Please provide a more detailed business idea (minimum 10 characters)'),
    ).toBeInTheDocument()
  })

  it('walks through all 4 steps, validates step 2/3, and submits project', async () => {
    const mockedPost = vi.mocked(api.post)
    mockedPost.mockResolvedValueOnce({ data: { data: { id: 'proj-99' } } })
    mockedPost.mockResolvedValueOnce({ data: { success: true } })

    const user = userEvent.setup()
    renderCreateProject()

    // Step 1: Basic Info
    await user.type(screen.getByLabelText(/business name/i), 'FitCoach AI')
    await user.type(
      screen.getByLabelText(/business idea/i),
      'Personalized AI fitness coaching platform for busy Indian professionals.',
    )
    await user.click(screen.getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: 'Technology' }))
    await user.click(screen.getByRole('button', { name: /next/i }))

    // Step 2: Market (wait for AnimatePresence transition, validate missing state first)
    await screen.findByLabelText(/target audience/i)
    await user.click(screen.getByRole('button', { name: /next/i }))
    expect(screen.getByText('Please select your state')).toBeInTheDocument()

    await user.click(screen.getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: 'Karnataka' }))
    await user.click(screen.getByRole('button', { name: /next/i }))

    // Step 3: Financials (wait for transition, validate missing budget/timeline)
    await screen.findByText('Total startup budget available')
    await user.click(screen.getByRole('button', { name: /next/i }))
    expect(screen.getByText('Please enter a valid budget')).toBeInTheDocument()
    expect(screen.getByText('Please select a timeline')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '₹5,00,000' }))
    await user.click(screen.getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: '12 Months (1 Year)' }))
    await user.click(screen.getByRole('button', { name: /next/i }))

    // Step 4: Strategy summary & submit
    await screen.findByText('Project Summary')
    expect(screen.getByText('FitCoach AI')).toBeInTheDocument()
    expect(screen.getByText('Karnataka, India')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /create & analyze/i }))

    await waitFor(() => {
      expect(mockedPost).toHaveBeenCalledWith(
        '/projects',
        expect.objectContaining({
          business_name: 'FitCoach AI',
          industry: 'Technology',
          state: 'Karnataka',
          budget: 500000,
          timeline: '12 Months',
        }),
      )
      expect(mockedPost).toHaveBeenCalledWith('/projects/proj-99/run')
    })

    expect(await screen.findByText('Project Detail Created')).toBeInTheDocument()
  })

  it('displays formatted API validation error if project creation fails', async () => {
    const mockedPost = vi.mocked(api.post)
    mockedPost.mockRejectedValueOnce({
      response: {
        data: {
          error: 'Validation error',
          details: [{ field: 'body.budget', message: 'Input should be greater than 0' }],
        },
      },
    })

    const user = userEvent.setup()
    renderCreateProject()

    // Step 1
    await user.type(screen.getByLabelText(/business name/i), 'FitCoach AI')
    await user.type(
      screen.getByLabelText(/business idea/i),
      'Personalized AI fitness coaching platform for busy Indian professionals.',
    )
    await user.click(screen.getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: 'Technology' }))
    await user.click(screen.getByRole('button', { name: /next/i }))

    // Step 2
    await screen.findByLabelText(/target audience/i)
    await user.click(screen.getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: 'Karnataka' }))
    await user.click(screen.getByRole('button', { name: /next/i }))

    // Step 3
    await screen.findByText('Total startup budget available')
    await user.click(screen.getByRole('button', { name: '₹1,00,000' }))
    await user.click(screen.getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: '6 Months' }))
    await user.click(screen.getByRole('button', { name: /next/i }))

    // Step 4
    await screen.findByText('Project Summary')
    await user.click(screen.getByRole('button', { name: /create & analyze/i }))

    expect(
      await screen.findByText('body.budget: Input should be greater than 0'),
    ).toBeInTheDocument()
  })
})
