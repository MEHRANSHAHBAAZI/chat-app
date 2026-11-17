import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import type { AuthenticatedUser } from '../types/auth.types'

import {
  AUTH_SESSION_CLEARED_EVENT,
  clearAuthSession,
  getAccessToken,
  getStoredUser,
  setAccessToken,
  setStoredUser,
} from '../../../lib/token-storage'

interface AuthSession {
  accessToken: string
  user: AuthenticatedUser
}

interface AuthContextType {
  user: AuthenticatedUser | null
  isAuthenticated: boolean
  login: (accessToken: string, user: AuthenticatedUser) => void
  logout: () => void
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
)

function getInitialSession(): AuthSession | null {
  const accessToken = getAccessToken()
  const user = getStoredUser()

  if (accessToken && user) {
    return { accessToken, user }
  }

  if (accessToken || user) {
    clearAuthSession()
  }

  return null
}

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [session, setSession] = useState<AuthSession | null>(
    getInitialSession,
  )

  const login = useCallback(
    (accessToken: string, user: AuthenticatedUser) => {
      setAccessToken(accessToken)
      setStoredUser(user)

      setSession({ accessToken, user })
    },
    [],
  )

  const logout = useCallback(() => {
    clearAuthSession()
    setSession(null)
  }, [])

  useEffect(() => {
    function handleSessionCleared() {
      setSession(null)
    }

    window.addEventListener(
      AUTH_SESSION_CLEARED_EVENT,
      handleSessionCleared,
    )

    return () => {
      window.removeEventListener(
        AUTH_SESSION_CLEARED_EVENT,
        handleSessionCleared,
      )
    }
  }, [])

  const value = useMemo<AuthContextType>(
    () => ({
      user: session?.user ?? null,
      isAuthenticated: Boolean(session?.accessToken),
      login,
      logout,
    }),
    [session, login, logout],
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
