
import ConversationView from '../components/chat/ConversationView'
import MessageInput from '../components/chat/MessageInput'

function ChatRoomPage() {
  return (
    <main className="chat-room">
      <ConversationView />
      <MessageInput />
    </main>
  )
}

export default ChatRoomPage
