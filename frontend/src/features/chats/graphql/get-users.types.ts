export interface ChatUser {
  id: string
  username: string
  displayName: string
  email: string
}

export interface GetUsersQueryData {
  getUsers: ChatUser[]
}
