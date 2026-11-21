import type { ChatMessage } from '../../features/chats/graphql/chat-messages.types'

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
  return (
    <section className="conversation-view">
      <header className="conversation-header">
        <h2>Conversation</h2>
      </header>

      <div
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

            return (
              <div
                key={message.id}
                className={`message ${
                  isOwnMessage ? 'message-me' : 'message-other'
                }`}
              >
                <strong>
                  {isOwnMessage ? 'You' : `User ${message.senderId}`}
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
