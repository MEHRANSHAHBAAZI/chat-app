import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import RegisterForm from './RegisterForm'

afterEach(cleanup)

describe('RegisterForm', () => {
  async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText('Username'), 'alice')
    await user.type(screen.getByLabelText('Display name'), 'Alice Smith')
    await user.type(screen.getByLabelText('Email address'), 'alice@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.type(screen.getByLabelText('Confirm password'), 'password123')
  }

  it('requires an email address', async () => {
    const onSubmit = vi.fn(async () => {})
    const user = userEvent.setup()

    render(<RegisterForm onSubmit={onSubmit} loading={false} />)

    await user.type(screen.getByLabelText('Username'), 'alice')
    await user.type(screen.getByLabelText('Display name'), 'Alice Smith')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.type(screen.getByLabelText('Confirm password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Register' }))

    expect(await screen.findByText('Email is required')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('rejects an invalid email address', async () => {
    const onSubmit = vi.fn(async () => {})
    const user = userEvent.setup()

    render(<RegisterForm onSubmit={onSubmit} loading={false} />)

    await user.type(screen.getByLabelText('Username'), 'alice')
    await user.type(screen.getByLabelText('Display name'), 'Alice Smith')
    await user.type(screen.getByLabelText('Email address'), 'invalid-email')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.type(screen.getByLabelText('Confirm password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Register' }))

    expect(await screen.findByText('Please enter a valid email address')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('rejects passwords that do not match', async () => {
    const onSubmit = vi.fn(async () => {})
    const user = userEvent.setup()

    render(<RegisterForm onSubmit={onSubmit} loading={false} />)

    await user.type(screen.getByLabelText('Username'), 'alice')
    await user.type(screen.getByLabelText('Display name'), 'Alice Smith')
    await user.type(screen.getByLabelText('Email address'), 'alice@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.type(screen.getByLabelText('Confirm password'), 'different123')
    await user.click(screen.getByRole('button', { name: 'Register' }))

    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits valid registration data', async () => {
    const onSubmit = vi.fn(async () => {})
    const user = userEvent.setup()

    render(<RegisterForm onSubmit={onSubmit} loading={false} />)

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: 'Register' }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        username: 'alice',
        displayName: 'Alice Smith',
        email: 'alice@example.com',
        password: 'password123',
        confirmPassword: 'password123',
      })
    })
  })

  it('displays server errors', () => {
    render(
      <RegisterForm
        onSubmit={vi.fn(async () => {})}
        loading={false}
        serverError="Email already exists"
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Email already exists')
  })
})
