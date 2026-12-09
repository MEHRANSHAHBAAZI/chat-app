import { useEffect } from 'react'
import {
  useApolloClient,
  useQuery,
} from '@apollo/client/react'

import { CHAT_MESSAGES_QUERY } from '../graphql/chat-messages.query'
import { MESSAGE_CREATED_SUBSCRIPTION } from '../graphql/message-created.subscription'

export function useMessages(chatId: number) {
  const client = useApolloClient()

  const {
    data,
    loading,
    error,
    refetch,
    subscribeToMore,
  } = useQuery(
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

  useEffect(() => {
    if (!chatId) {
      return
    }

    return subscribeToMore({
      document: MESSAGE_CREATED_SUBSCRIPTION,
      variables: {
        chatId,
      },
      context: {
        service: 'chat',
      },
      updateQuery: (_previousData, { subscriptionData }) => {
        const newMessage = subscriptionData.data?.messageCreated

        if (!newMessage) {
          return
        }

        client.cache.updateQuery(
          {
            query: CHAT_MESSAGES_QUERY,
            variables: {
              chatId,
            },
          },
          (cachedData) => {
            if (!cachedData) {
              return cachedData
            }

            const alreadyExists = cachedData.chatMessages.some(
              (message) => message.id === newMessage.id,
            )

            if (alreadyExists) {
              return cachedData
            }

            return {
              ...cachedData,
              chatMessages: [
                ...cachedData.chatMessages,
                newMessage,
              ].sort(
                (first, second) =>
                  first.sequenceNumber - second.sequenceNumber,
              ),
            }
          },
        )
      },
    })
  }, [chatId, client, subscribeToMore])

  return {
    messages: data?.chatMessages ?? [],
    loading,
    error,
    refetch,
  }
}
