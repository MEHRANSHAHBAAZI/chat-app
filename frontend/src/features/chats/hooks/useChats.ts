import { useQuery } from '@apollo/client/react'

import { MY_CHATS_QUERY } from '../graphql/my-chats.query'

export function useChats() {
  const { data, loading, error, refetch } = useQuery(
    MY_CHATS_QUERY,
    {
      context: {
        service: 'chat',
      },
      fetchPolicy: 'cache-and-network',
    },
  )

  return {
    chats: data?.myChats ?? [],
    loading,
    error,
    refetch,
  }
}
