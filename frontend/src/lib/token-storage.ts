import type { AuthenticatedUser } from '../features/auth/types/auth.types'

const ACCESS_TOKEN_KEY = 'chat_app_access_token'
const AUTH_USER_KEY = 'chat_app_user'

export const AUTH_SESSION_CLEARED_EVENT =
  'chat-app:auth-session-cleared'

export function getAccessToken(): string | null {
  return sessionStorage.getItem(ACCESS_TOKEN_KEY)
}

export function setAccessToken(token: string): void {
  sessionStorage.setItem(ACCESS_TOKEN_KEY, token)
}

export function getStoredUser(): AuthenticatedUser | null {
  const storedUser = sessionStorage.getItem(AUTH_USER_KEY)

  if (!storedUser) return null

  try {
    const parsed: unknown = JSON.parse(storedUser)

    if (typeof parsed !== 'object' || parsed === null) {
      return null
    }
    
    const user = parsed as Record<string, unknown>

    const {
      id,
      username,
      displayName,
      email,
      createdAt,
      updatedAt,
    } = user

    const isValid =
      typeof id === 'string' &&
      typeof username === 'string' &&
      typeof displayName === 'string' &&
      (typeof email === 'string' || email === null) &&
      typeof createdAt === 'string' &&
      typeof updatedAt === 'string'

    return isValid ? (parsed as AuthenticatedUser) : null
  } catch {
    return null
  }
}

export function setStoredUser(user: AuthenticatedUser): void {
  sessionStorage.setItem(AUTH_USER_KEY, JSON.stringify(user))
}

export function clearAuthSession(): void {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY)
  sessionStorage.removeItem(AUTH_USER_KEY)

  window.dispatchEvent(new Event(AUTH_SESSION_CLEARED_EVENT))
}

export const clearAccessToken = clearAuthSession
