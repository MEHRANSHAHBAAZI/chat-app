import { useQuery } from '@apollo/client/react'

import { CHAT_MESSAGES_QUERY } from '../graphql/chat-messages.query'

export function useMessages(chatId: number) {
  const { data, loading, error, refetch } = useQuery(
    CHAT_MESSAGES_QUERY,
    {
      variables: {
        chatId,
      },
      context: {
        service: 'chat',
      },
      skip: !chatId,
      fetchPolicy: 'cache-and-network',
    },
  )

  return {
    messages: data?.chatMessages ?? [],
    loading,
    error,
    refetch,
  }
}
