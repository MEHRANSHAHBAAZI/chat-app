import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import LoginForm from './LoginForm'

afterEach(cleanup)

describe('LoginForm', () => {
  it('validates required fields', async () => {
    const onSubmit = vi.fn(async () => {})
    const user = userEvent.setup()

    render(<LoginForm onSubmit={onSubmit} loading={false} />)

    await user.click(screen.getByRole('button', { name: 'Login' }))

    expect(await screen.findByText('Username or email is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits valid credentials', async () => {
    const onSubmit = vi.fn(async () => {})
    const user = userEvent.setup()

    render(<LoginForm onSubmit={onSubmit} loading={false} />)

    await user.type(screen.getByLabelText('Username or email'), 'alice')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Login' }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        identifier: 'alice',
        password: 'password123',
      })
    })
  })

  it('displays server errors', () => {
    render(
      <LoginForm
        onSubmit={vi.fn(async () => {})}
        loading={false}
        serverError="Invalid credentials"
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Invalid credentials')
  })

  it('disables submission while loading', () => {
    render(
      <LoginForm
        onSubmit={vi.fn(async () => {})}
        loading
      />,
    )

    expect(screen.getByRole('button', { name: 'Signing in...' })).toBeDisabled()
  })
})
