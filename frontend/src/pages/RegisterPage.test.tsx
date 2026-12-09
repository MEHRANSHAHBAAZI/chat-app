import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { useMutation } from '@apollo/client/react'

import RegisterPage from './RegisterPage'

vi.mock('@apollo/client/react', () => ({
  useMutation: vi.fn(),
}))

const mockRegister = vi.fn()

const testUser = {
  id: '1',
  username: 'alice',
  displayName: 'Alice Smith',
  email: 'alice@example.com',
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
}

function renderRegisterPage() {
  return render(
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<h1>Login page</h1>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('RegisterPage', () => {
  beforeEach(() => {
    mockRegister.mockReset()

    vi.mocked(useMutation).mockReturnValue([
      mockRegister,
      { loading: false, error: undefined },
    ] as never)
  })

  it('sends the correct registration input and redirects to login', async () => {
    const user = userEvent.setup()

    mockRegister.mockResolvedValue({
      data: {
        createUser: testUser,
      },
    })

    renderRegisterPage()

    await user.type(screen.getByLabelText('Username'), 'alice')
    await user.type(screen.getByLabelText('Display name'), 'Alice Smith')
    await user.type(
      screen.getByLabelText('Email address'),
      'alice@example.com',
    )
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.type(
      screen.getByLabelText('Confirm password'),
      'password123',
    )

    await user.click(screen.getByRole('button', { name: 'Register' }))

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        variables: {
          input: {
            username: 'alice',
            displayName: 'Alice Smith',
            email: 'alice@example.com',
            password: 'password123',
          },
        },
      })
    })

    expect(
      await screen.findByRole('heading', { name: 'Login page' }),
    ).toBeInTheDocument()
  })

  it('displays registration errors returned by Apollo', async () => {
    const user = userEvent.setup()

    mockRegister.mockRejectedValue(
      new Error('A user with this email already exists.'),
    )

    vi.mocked(useMutation).mockReturnValue([
      mockRegister,
      {
        loading: false,
        error: new Error('A user with this email already exists.'),
      },
    ] as never)

    renderRegisterPage()

    await user.type(screen.getByLabelText('Username'), 'alice')
    await user.type(screen.getByLabelText('Display name'), 'Alice Smith')
    await user.type(
      screen.getByLabelText('Email address'),
      'alice@example.com',
    )
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.type(
      screen.getByLabelText('Confirm password'),
      'password123',
    )

    await user.click(screen.getByRole('button', { name: 'Register' }))

    expect(
      await screen.findByText('A user with this email already exists.'),
    ).toBeInTheDocument()
  })
})
