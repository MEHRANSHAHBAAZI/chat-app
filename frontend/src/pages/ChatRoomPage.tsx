import { useParams } from 'react-router-dom'

import ConversationView from '../components/chat/ConversationView'
import MessageInput from '../components/chat/MessageInput'
import { useAuth } from '../features/auth/hooks/useAuth'
import { useMessages } from '../features/chats/hooks/useMessages'

function ChatRoomPage() {
  const { chatId: chatIdParam } = useParams()
  const { user } = useAuth()

  const parsedChatId = Number(chatIdParam)

  const isValidChatId =
    chatIdParam !== undefined &&
    /^\d+$/.test(chatIdParam) &&
    Number.isSafeInteger(parsedChatId) &&
    parsedChatId > 0

  const { messages, loading, error } = useMessages(
    isValidChatId ? parsedChatId : 0,
  )

  return (
    <main className="chat-room">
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
