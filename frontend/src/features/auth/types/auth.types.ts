export interface AuthenticatedUser {
  id: string
  username: string
  displayName: string
  email: string | null
  createdAt: string
  updatedAt: string
}

export interface AuthenticatedUser {
  id: string
  username: string
  displayName: string
  email: string | null
  createdAt: string
  updatedAt: string
}

export interface AuthSession {
  accessToken: string
  user: AuthenticatedUser
}

export interface AuthContextType {
  user: AuthenticatedUser | null
  isAuthenticated: boolean
  login: (accessToken: string, user: AuthenticatedUser) => void
  logout: () => void
}
