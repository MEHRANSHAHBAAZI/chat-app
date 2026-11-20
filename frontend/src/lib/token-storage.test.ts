import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AuthenticatedUser } from '../features/auth/types/auth.types'
import {
  AUTH_SESSION_CLEARED_EVENT,
  clearAuthSession,
  getAccessToken,
  getStoredUser,
  setAccessToken,
  setStoredUser,
} from './token-storage'

const testUser: AuthenticatedUser = {
  id: '1',
  username: 'alice',
  displayName: 'Alice Smith',
  email: 'alice@example.com',
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
}

describe('Token storage', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  afterEach(() => {
    sessionStorage.clear()
  })

  it('stores and retrieves the access token', () => {
    setAccessToken('test-token')

    expect(getAccessToken()).toBe('test-token')
  })

  it('stores and retrieves the user', () => {
    setStoredUser(testUser)

    expect(getStoredUser()).toEqual(testUser)
  })

  it('returns null for invalid stored JSON', () => {
    sessionStorage.setItem('chat_app_user', '{invalid-json')

    expect(getStoredUser()).toBeNull()
  })

  it('clears token and user and emits the session-cleared event', () => {
    setAccessToken('test-token')
    setStoredUser(testUser)

    const handler = vi.fn()
    window.addEventListener(AUTH_SESSION_CLEARED_EVENT, handler)

    clearAuthSession()

    expect(getAccessToken()).toBeNull()
    expect(getStoredUser()).toBeNull()
    expect(handler).toHaveBeenCalledOnce()

    window.removeEventListener(AUTH_SESSION_CLEARED_EVENT, handler)
  })
})
