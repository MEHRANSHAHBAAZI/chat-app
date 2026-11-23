import { useEffect, useRef } from 'react'

import type { ChatMessage } from '../../features/chats/graphql/chat-messages.types'
import { useUsers } from '../../features/chats/hooks/useUsers'

interface ConversationViewProps {
  messages: ChatMessage[]
  loading: boolean
  error?: { message: string }
  currentUserId: string | null
}

function ConversationView({
  messages,
  loading,
  error,
  currentUserId,
}: ConversationViewProps) {
  const { users } = useUsers()
  const messagesContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = messagesContainerRef.current

    if (container) {
      container.scrollTop = container.scrollHeight
    }
  }, [messages])

  return (
    <section className="conversation-view">
      <header className="conversation-header">
        <h2>Conversation</h2>
      </header>

      <div
        ref={messagesContainerRef}
        className="messages"
        role="log"
        aria-label="Messages"
        aria-live="polite"
      >
        {loading && (
          <p role="status">Loading messages...</p>
        )}

        {error && (
          <p className="error-message" role="alert">
            Failed to load messages: {error.message}
          </p>
        )}

        {!loading && !error && messages.length === 0 && (
          <p className="empty-messages">No messages yet.</p>
        )}

        {!error &&
          messages.map((message) => {
            const isOwnMessage =
              currentUserId !== null &&
              String(message.senderId) === currentUserId

            const sender = users.find(
              (user) =>
                String(user.id) === String(message.senderId),
            )

            const senderName =
              sender?.displayName ||
              sender?.username ||
              `User ${message.senderId}`

            return (
              <div
                key={message.id}
                className={`message ${
                  isOwnMessage ? 'message-me' : 'message-other'
                }`}
              >
                <strong>
                  {isOwnMessage ? 'You' : senderName}
                </strong>

                <p>{message.content}</p>

                <span>
                  {new Date(message.createdAt).toLocaleString()}
                </span>
              </div>
            )
          })}
      </div>
    </section>
  )
}

export default ConversationView
