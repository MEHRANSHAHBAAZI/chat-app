import { useMutation } from '@apollo/client/react'

import { CREATE_CHAT_MUTATION } from '../graphql/create-chat.mutation'
import { MY_CHATS_QUERY } from '../graphql/my-chats.query'

export function useCreateChat() {
  const [createChat, { loading, error }] = useMutation(
    CREATE_CHAT_MUTATION,
    {
      context: {
        service: 'chat',
      },
      refetchQueries: [
        {
          query: MY_CHATS_QUERY,
          context: {
            service: 'chat',
          },
        },
      ],
      awaitRefetchQueries: true,
    },
  )

  return {
    createChat,
    loading,
    error,
  }
}
