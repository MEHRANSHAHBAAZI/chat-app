import type { AuthenticatedUser } from '../types/auth.types'

export type { AuthenticatedUser } from '../types/auth.types'

export interface LoginInput {
  username: string
  email?: string | null
  password: string
}
export interface LoginMutationData {
  login: {
    accessToken: string
    user: AuthenticatedUser
  }
}

export interface LoginMutationVariables {
  input: LoginInput
}
