import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, act } from '@testing-library/react'

import { AuthProvider } from './AuthContext'
import { useAuth } from '../hooks/useAuth'
import type { AuthenticatedUser } from '../types/auth.types'
import {
  clearAuthSession,
  getAccessToken,
  getStoredUser,
  setAccessToken,
  setStoredUser,
} from '../../../lib/token-storage'

afterEach(cleanup)

const testUser: AuthenticatedUser = {
  id: '1',
  username: 'alice',
  displayName: 'Alice Smith',
  email: 'alice@example.com',
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
}

function AuthConsumer() {
  const { user, isAuthenticated, login, logout } = useAuth()

  return (
    <div>
      <span data-testid="auth-state">
        {isAuthenticated ? 'authenticated' : 'unauthenticated'}
      </span>
      <span data-testid="username">{user?.username ?? 'no-user'}</span>
      <button onClick={() => login('test-token', testUser)}>Sign in</button>
      <button onClick={logout}>Sign out</button>
    </div>
  )
}

function renderAuthConsumer() {
  return render(
    <AuthProvider>
      <AuthConsumer />
    </AuthProvider>,
  )
}

describe('AuthContext', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it('starts unauthenticated without a stored session', () => {
    renderAuthConsumer()

    expect(screen.getByTestId('auth-state')).toHaveTextContent('unauthenticated')
    expect(screen.getByTestId('username')).toHaveTextContent('no-user')
  })

  it('stores the token and user after login', () => {
    renderAuthConsumer()

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(screen.getByTestId('auth-state')).toHaveTextContent('authenticated')
    expect(screen.getByTestId('username')).toHaveTextContent('alice')
    expect(getAccessToken()).toBe('test-token')
    expect(getStoredUser()).toEqual(testUser)
  })

  it('restores the session from sessionStorage', () => {
    setAccessToken('test-token')
    setStoredUser(testUser)

    renderAuthConsumer()

    expect(screen.getByTestId('auth-state')).toHaveTextContent('authenticated')
    expect(screen.getByTestId('username')).toHaveTextContent('alice')
  })

  it('clears the session on logout', () => {
    setAccessToken('test-token')
    setStoredUser(testUser)

    renderAuthConsumer()
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(screen.getByTestId('auth-state')).toHaveTextContent('unauthenticated')
    expect(getAccessToken()).toBeNull()
    expect(getStoredUser()).toBeNull()
  })

  it('clears context state when the session is cleared externally', () => {
    renderAuthConsumer()
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    act(() => {
      clearAuthSession()
    })

    expect(screen.getByTestId('auth-state')).toHaveTextContent('unauthenticated')
    expect(screen.getByTestId('username')).toHaveTextContent('no-user')
  })
})
