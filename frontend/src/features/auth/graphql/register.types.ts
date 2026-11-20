import type { AuthenticatedUser } from '../types/auth.types'

export interface RegisterInput {
  username: string
  displayName: string
  email?: string | null
  password: string
}

export interface RegisterMutationData {
  createUser: AuthenticatedUser
}

export interface RegisterMutationVariables {
  input: RegisterInput
}
