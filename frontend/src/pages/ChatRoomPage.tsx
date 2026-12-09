import { useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation } from '@apollo/client/react'
import type { WebSocketStatus } from '../types/websocket.types'
import ConversationView from '../components/chat/ConversationView'
import MessageInput from '../components/chat/MessageInput'
import { useAuth } from '../features/auth/hooks/useAuth'
import { MY_CHATS_QUERY } from '../features/chats/graphql/my-chats.query'
import { MARK_CHAT_READ_MUTATION } from '../features/chats/graphql/mark-chat-read.mutation'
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
  const [markChatRead, { error: markReadError }] = useMutation(
    MARK_CHAT_READ_MUTATION,
    {
      context: { service: 'chat' },
      refetchQueries: [
        {
          query: MY_CHATS_QUERY,
          context: { service: 'chat' },
        },
      ],
      awaitRefetchQueries: true,
    },
  )
  const lastMarkedSequences = useRef(new Map<number, number>())
  const pendingReadSequences = useRef(new Map<number, number>())

  useEffect(() => {
    if (!isValidChatId || loading) {
      return;
    }

    const throughSequenceNumber = messages.reduce(
      (latestSequence, message) =>
        message.chatId === parsedChatId
          ? Math.max(latestSequence, message.sequenceNumber)
          : latestSequence,
      0,
    )
    const lastMarkedSequence =
      lastMarkedSequences.current.get(parsedChatId) ?? 0
    const pendingReadSequence =
      pendingReadSequences.current.get(parsedChatId) ?? 0

    if (
      throughSequenceNumber <= lastMarkedSequence ||
      throughSequenceNumber <= pendingReadSequence
    ) {
      return
    }

    pendingReadSequences.current.set(parsedChatId, throughSequenceNumber)
    void markChatRead({
      variables: {
        chatId: parsedChatId,
        throughSequenceNumber,
      },
    })
      .then(() => {
        lastMarkedSequences.current.set(
          parsedChatId,
          Math.max(
            lastMarkedSequences.current.get(parsedChatId) ?? 0,
            throughSequenceNumber,
          ),
        )
      })
      .catch((markError: unknown) => {
        console.error('[Chat] Failed to update read status', markError)
      })
      .finally(() => {
        if (
          pendingReadSequences.current.get(parsedChatId) ===
          throughSequenceNumber
        ) {
          pendingReadSequences.current.delete(parsedChatId)
        }
      })
  }, [isValidChatId, loading, markChatRead, messages, parsedChatId])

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

          {markReadError && (
            <p className="error-message" role="alert">
              Failed to update read status: {markReadError.message}
            </p>
          )}

          <MessageInput chatId={parsedChatId} />
        </>
      )}
    </main>
  )
}

export default ChatRoomPage
