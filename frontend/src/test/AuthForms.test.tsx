import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import LoginPage from '@/pages/auth/LoginPage'
import RegisterPage from '@/pages/auth/RegisterPage'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'

const mockUseAuth = vi.fn()

vi.mock('@/providers/auth-provider', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/providers/auth-provider')>()
  return {
    ...actual,
    useAuth: () => mockUseAuth(),
  }
})

function renderWithRoutes(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <div>Protected Dashboard Content</div>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUseAuth.mockReturnValue({
      user: null,
      isLoading: false,
      isAuthenticated: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      forgotPassword: vi.fn(),
      refreshUser: vi.fn(),
    })
  })

  it('validates missing email and password on submit', async () => {
    renderWithRoutes('/login')

    const form = screen.getByRole('button', { name: /sign in/i }).closest('form')!
    fireEvent.submit(form)
    expect(await screen.findByRole('alert')).toHaveTextContent('Please enter your email address.')

    const user = userEvent.setup()
    await user.type(screen.getByLabelText(/email address/i), 'founder@example.com')
    fireEvent.submit(form)
    expect(await screen.findByRole('alert')).toHaveTextContent('Please enter your password.')
  })

  it('toggles password visibility and submits credentials to login', async () => {
    const loginMock = vi.fn().mockResolvedValue(undefined)
    mockUseAuth.mockReturnValue({
      user: null,
      isLoading: false,
      isAuthenticated: false,
      login: loginMock,
      register: vi.fn(),
      logout: vi.fn(),
      forgotPassword: vi.fn(),
      refreshUser: vi.fn(),
    })

    const user = userEvent.setup()
    renderWithRoutes('/login')

    const passwordInput = screen.getByLabelText(/^password$/i) as HTMLInputElement
    expect(passwordInput.type).toBe('password')

    await user.click(screen.getByRole('button', { name: /show password/i }))
    expect(passwordInput.type).toBe('text')

    await user.type(screen.getByLabelText(/email address/i), 'founder@example.com')
    await user.type(passwordInput, 'StrongPass1')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith('founder@example.com', 'StrongPass1')
    })
  })

  it('displays server error alert when login fails', async () => {
    const loginMock = vi.fn().mockRejectedValue({
      response: { status: 401, data: { detail: 'Incorrect email or password.' } },
    })
    mockUseAuth.mockReturnValue({
      user: null,
      isLoading: false,
      isAuthenticated: false,
      login: loginMock,
      register: vi.fn(),
      logout: vi.fn(),
      forgotPassword: vi.fn(),
      refreshUser: vi.fn(),
    })

    const user = userEvent.setup()
    renderWithRoutes('/login')

    await user.type(screen.getByLabelText(/email address/i), 'founder@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'WrongPass1')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password.')
  })
})

describe('RegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUseAuth.mockReturnValue({
      user: null,
      isLoading: false,
      isAuthenticated: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      forgotPassword: vi.fn(),
      refreshUser: vi.fn(),
    })
  })

  it('validates full name, email, password strength, and password confirmation', async () => {
    const user = userEvent.setup()
    renderWithRoutes('/register')
    const form = screen.getByRole('button', { name: /create free account/i }).closest('form')!

    // Short full name
    await user.type(screen.getByLabelText(/full name/i), 'A')
    fireEvent.submit(form)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Please enter your full name (at least 2 characters).',
    )

    // Invalid email
    await user.clear(screen.getByLabelText(/full name/i))
    await user.type(screen.getByLabelText(/full name/i), 'Alex Founder')
    await user.type(screen.getByLabelText(/email address/i), 'invalid-email')
    fireEvent.submit(form)
    expect(await screen.findByRole('alert')).toHaveTextContent('Please enter a valid email address.')

    // Weak password (no uppercase)
    await user.clear(screen.getByLabelText(/email address/i))
    await user.type(screen.getByLabelText(/email address/i), 'alex@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'lowercase1')
    fireEvent.submit(form)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Password must contain at least one uppercase letter.',
    )

    // Mismatched confirm password
    await user.clear(screen.getByLabelText(/^password$/i))
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass1')
    await user.type(screen.getByLabelText(/^confirm password$/i), 'DifferentPass1')
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument()
    fireEvent.submit(form)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Passwords do not match. Please check and try again.',
    )
  })

  it('submits valid registration and shows email confirmation screen when required', async () => {
    const registerMock = vi.fn().mockResolvedValue({
      emailConfirmationRequired: true,
      message: 'Please confirm your email address.',
    })
    mockUseAuth.mockReturnValue({
      user: null,
      isLoading: false,
      isAuthenticated: false,
      login: vi.fn(),
      register: registerMock,
      logout: vi.fn(),
      forgotPassword: vi.fn(),
      refreshUser: vi.fn(),
    })

    const user = userEvent.setup()
    renderWithRoutes('/register')

    await user.type(screen.getByLabelText(/full name/i), 'Alex Founder')
    await user.type(screen.getByLabelText(/email address/i), 'alex@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass1')
    await user.type(screen.getByLabelText(/^confirm password$/i), 'StrongPass1')
    await user.click(screen.getByRole('button', { name: /create free account/i }))

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith('alex@example.com', 'StrongPass1', 'Alex Founder')
    })
    expect(await screen.findByText('Check your email')).toBeInTheDocument()
    expect(screen.getByText('Please confirm your email address.')).toBeInTheDocument()
  })
})

describe('ProtectedRoute', () => {
  it('renders loading indicator while auth state is restoring', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      isLoading: true,
      isAuthenticated: false,
    })

    renderWithRoutes('/dashboard')
    expect(screen.getByText('Loading StartupPilot AI...')).toBeInTheDocument()
  })

  it('redirects unauthenticated users to /login', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      isLoading: false,
      isAuthenticated: false,
    })

    renderWithRoutes('/dashboard')
    expect(screen.getByText('Welcome back')).toBeInTheDocument()
    expect(screen.queryByText('Protected Dashboard Content')).not.toBeInTheDocument()
  })

  it('renders children when authenticated', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 'u1', email: 'alex@example.com', full_name: 'Alex', role: 'user' },
      isLoading: false,
      isAuthenticated: true,
    })

    renderWithRoutes('/dashboard')
    expect(screen.getByText('Protected Dashboard Content')).toBeInTheDocument()
  })
})
