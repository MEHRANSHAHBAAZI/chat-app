export interface LoginInput {
  username: string
  email?: string | null
  password: string
}

export interface AuthenticatedUser {
  id: string
  username: string
  displayName: string
  email: string | null
  createdAt: string
  updatedAt: string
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
