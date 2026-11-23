import { useQuery } from '@apollo/client/react'

import { GET_USERS_QUERY } from '../graphql/get-users.query'

export function useUsers() {
  const { data, loading, error, refetch } = useQuery(
    GET_USERS_QUERY,
    {
      fetchPolicy: 'cache-and-network',
    },
  )

  return {
    users: data?.getUsers ?? [],
    loading,
    error,
    refetch,
  }
}
