export interface AuthenticatedUser {
  id: string
  username: string
  displayName: string
  email: string | null
  createdAt: string
  updatedAt: string
}
