import { useRef, useState, type FormEvent } from 'react'
import { useMutation } from '@apollo/client/react'
import type { MessageInputProps } from '../../features/chats/types/chat.types'
import { SEND_MESSAGE_MUTATION } from '../../features/chats/graphql/send-message.mutation'
import { CHAT_MESSAGES_QUERY } from '../../features/chats/graphql/chat-messages.query'


function MessageInput({ chatId }: MessageInputProps) {
  const [content, setContent] = useState('')
  const pendingClientMessageId = useRef<string | null>(null)

  const [sendMessage, { loading, error }] = useMutation(
    SEND_MESSAGE_MUTATION,
    {
      context: {
        service: 'chat',
      },
      refetchQueries: [
        {
          query: CHAT_MESSAGES_QUERY,
          variables: { chatId },
          context: { service: 'chat' },
        },
      ],
      awaitRefetchQueries: true,
    },
  )

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const normalizedContent = content.trim()

    if (!normalizedContent || loading) {
      return
    }

    pendingClientMessageId.current ??= crypto.randomUUID()

    try {
      await sendMessage({
        variables: {
          input: {
            chatId,
            content: normalizedContent,
            clientMessageId: pendingClientMessageId.current,
          },
        },
      })

      setContent('')
      pendingClientMessageId.current = null
    } catch {
      // Preserve the message and clientMessageId for a retry.
    }
  }

  return (
    <form className="message-input" onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder="Type a message..."
        aria-label="Message input"
        value={content}
        onChange={(event) => setContent(event.target.value)}
        maxLength={4000}
        disabled={loading}
      />

      <button
        type="submit"
        disabled={loading || !content.trim()}
      >
        {loading ? 'Sending...' : 'Send'}
      </button>

      {error && (
        <p className="error-message" role="alert">
          Failed to send message: {error.message}
        </p>
      )}
    </form>
  )
}

export default MessageInput
