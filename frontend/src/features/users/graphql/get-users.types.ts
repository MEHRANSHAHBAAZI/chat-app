export interface User {
  id: string
  username: string
  displayName: string
  email: string | null
  createdAt: string
  updatedAt: string
}

export interface GetUsersQueryData {
  getUsers: User[]
}
