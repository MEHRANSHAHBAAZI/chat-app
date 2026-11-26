import { useState } from 'react'
import {
  generatePath,
  NavLink,
  useNavigate,
} from 'react-router-dom'
import { useApolloClient } from '@apollo/client/react'
import { ROUTES } from '../../constants/routes'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { useChats } from '../../features/chats/hooks/useChats'
import { useUsers } from '../../features/chats/hooks/useUsers'
import NewChatModal from './NewChatModal'
import { CHAT_TYPES } from '../../features/chats/constants/chat.constants'

function Sidebar() {
  const navigate = useNavigate()
  const client = useApolloClient()
  const { user, logout } = useAuth()
  const { chats, loading, error } = useChats()
  const { users } = useUsers()

  const [isNewChatOpen, setIsNewChatOpen] = useState(false)

  function handleLogout() {
    logout()
    void client.clearStore()
    navigate(ROUTES.LOGIN, { replace: true })
  }

  function getChatDisplayName(chat: (typeof chats)[number]) {
    if (chat.type === CHAT_TYPES.GROUP) {
      return chat.name
    }

    const otherMember = chat.members.find(
      (member) => String(member.userId) !== String(user?.id),
    )

    if (!otherMember) {
      return chat.name
    }

    const otherUser = users.find(
      (item) => String(item.id) === String(otherMember.userId),
    )

    return (
      otherUser?.displayName ||
      otherUser?.username ||
      chat.name
    )
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h1>ChatApp</h1>

        <button
          type="button"
          onClick={() => setIsNewChatOpen(true)}
        >
          + New Chat
        </button>
      </div>

      <div className="recent-chats">
        <h2>Recent Chats</h2>

        {loading && (
          <p role="status">Loading conversations...</p>
        )}

        {error && (
          <p className="error-message" role="alert">
            Failed to load conversations: {error.message}
          </p>
        )}

        {!loading && !error && chats.length === 0 && (
          <p className="empty-chat-list">
            No conversations yet.
          </p>
        )}

        {!error && chats.length > 0 && (
          <nav aria-label="Recent conversations">
            {chats.map((chat) => (
              <NavLink
                key={chat.id}
                to={generatePath(ROUTES.CHAT_ROOM, {
                  chatId: chat.id,
                })}
                className={({ isActive }) =>
                  `chat-item${isActive ? ' active' : ''}`
                }
              >
                <div>
                  <h3>{getChatDisplayName(chat)}</h3>
                  <p>{chat.type}</p>
                </div>
              </NavLink>
            ))}
          </nav>
        )}
      </div>

      <div className="sidebar-footer">
        <span>
          {user?.displayName ?? user?.username ?? 'Profile'}
        </span>

        <button type="button">Settings</button>

        <button type="button" onClick={handleLogout}>
          Logout
        </button>
      </div>

      {isNewChatOpen && (
        <NewChatModal
          onClose={() => setIsNewChatOpen(false)}
        />
      )}
    </aside>
  )
}

export default Sidebar
