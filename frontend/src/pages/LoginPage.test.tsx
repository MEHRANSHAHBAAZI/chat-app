import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { useMutation } from '@apollo/client/react'

import LoginPage from './LoginPage'
import { AuthProvider } from '../features/auth/context/AuthContext'
import { getAccessToken, getStoredUser } from '../lib/token-storage'

vi.mock('@apollo/client/react', () => ({
  useMutation: vi.fn(),
}))

const mockLogin = vi.fn()

const testUser = {
  id: '1',
  username: 'alice',
  displayName: 'Alice Smith',
  email: 'alice@example.com',
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
}

function renderLoginPage() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/chats" element={<h1>Chats page</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('LoginPage', () => {
  beforeEach(() => {
    sessionStorage.clear()
    mockLogin.mockReset()

    vi.mocked(useMutation).mockReturnValue([
      mockLogin,
      { loading: false, error: undefined },
    ] as never)
  })

  it('sends the correct variables and stores the authentication session', async () => {
    const user = userEvent.setup()

    mockLogin.mockResolvedValue({
      data: {
        login: {
          accessToken: 'test-jwt-token',
          user: testUser,
        },
      },
    })

    renderLoginPage()

    await user.type(
      screen.getByLabelText('Username or email'),
      'alice@example.com',
    )
    await user.type(
      screen.getByLabelText('Password'),
      'password123',
    )
    await user.click(screen.getByRole('button', { name: 'Login' }))

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        variables: {
          input: {
            username: 'alice@example.com',
            email: 'alice@example.com',
            password: 'password123',
          },
        },
      })
    })

    expect(await screen.findByRole('heading', { name: 'Chats page' }))
      .toBeInTheDocument()

    expect(getAccessToken()).toBe('test-jwt-token')
    expect(getStoredUser()).toEqual(testUser)
  })

  it('displays invalid credential errors returned by Apollo', async () => {
    const user = userEvent.setup()

    mockLogin.mockRejectedValue(
      new Error('Invalid username/email or password.'),
    )

    vi.mocked(useMutation).mockReturnValue([
      mockLogin,
      {
        loading: false,
        error: new Error('Invalid username/email or password.'),
      },
    ] as never)

    renderLoginPage()

    await user.type(screen.getByLabelText('Username or email'), 'alice')
    await user.type(screen.getByLabelText('Password'), 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Login' }))

    expect(
      await screen.findByText('Invalid username/email or password.'),
    ).toBeInTheDocument()

    expect(getAccessToken()).toBeNull()
  })
})
