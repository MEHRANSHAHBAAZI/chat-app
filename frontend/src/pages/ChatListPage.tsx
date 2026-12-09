import { useQuery } from '@apollo/client/react'

import { CHAT_HEALTH_QUERY } from '../features/chats/graphql/health.query'

function ChatListPage() {
  const { data, loading, error } = useQuery(CHAT_HEALTH_QUERY, {
    context: {
      service: 'chat',
    },
    fetchPolicy: 'network-only',
  })

  return (
    <main className="chat-list-page">
      <div className="empty-chat-state">
        <h1>Welcome to ChatApp</h1>
        <p>Select a conversation from the sidebar to start chatting.</p>

        <div aria-live="polite">
          {loading && (
            <p role="status">Connecting to Chat Service...</p>
          )}

          {error && (
            <p role="alert">
              Chat Service Error: {error.message}
            </p>
          )}

          {!loading && !error && data && (
            <p role="status">
              Chat Service Status: {data.health}
            </p>
          )}
        </div>
      </div>
    </main>
  )
}

export default ChatListPage
