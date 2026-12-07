import { useParams } from 'react-router-dom'
import type { WebSocketStatus } from '../types/websocket.types'
import ConversationView from '../components/chat/ConversationView'
import MessageInput from '../components/chat/MessageInput'
import { useAuth } from '../features/auth/hooks/useAuth'
import { useMessages } from '../features/chats/hooks/useMessages'
import { useWebSocketStatus } from '../lib/websocket-status'

function ChatRoomPage() {
  const { chatId: chatIdParam } = useParams()
  const { user } = useAuth()
  const connectionStatus = useWebSocketStatus()

  const parsedChatId = Number(chatIdParam)

  const isValidChatId =
    chatIdParam !== undefined &&
    /^\d+$/.test(chatIdParam) &&
    Number.isSafeInteger(parsedChatId) &&
    parsedChatId > 0

  const { messages, loading, error } = useMessages(
    isValidChatId ? parsedChatId : 0,
  )

  const statusLabels: Record<WebSocketStatus, string> = {
    connecting: 'Connecting...',
    connected: 'Connected',
    reconnecting: 'Reconnecting...',
    disconnected: 'Disconnected',
  }

  return (
    <main className="chat-room">
      <p role="status" aria-live="polite">
        WebSocket: {statusLabels[connectionStatus]}
      </p>

      {!isValidChatId ? (
        <p role="alert">Invalid chat ID.</p>
      ) : (
        <>
          <ConversationView
            messages={messages}
            loading={loading}
            error={error}
            currentUserId={user?.id ?? null}
          />

          <MessageInput chatId={parsedChatId} />
        </>
      )}
    </main>
  )
}

export default ChatRoomPage
