import { useEffect, useState } from 'react'
import {
  generatePath,
  matchPath,
  NavLink,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { useApolloClient } from '@apollo/client/react'

import { ROUTES } from '../../constants/routes'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { useChats } from '../../features/chats/hooks/useChats'
import { useUsers } from '../../features/chats/hooks/useUsers'
import { CHAT_CREATED_SUBSCRIPTION } from '../../features/chats/graphql/chat-created.subscription'
import type { ChatCreatedSubscriptionData } from '../../features/chats/graphql/chat-created.subscription.types'
import { USER_MESSAGE_CREATED_SUBSCRIPTION } from '../../features/chats/graphql/user-message-created.subscription'
import type { UserMessageCreatedSubscriptionData } from '../../features/chats/graphql/user-message-created.subscription.types'
import NewChatModal from './NewChatModal'
import { CHAT_TYPES } from '../../features/chats/constants/chat.constants'

function Sidebar() {
  const navigate = useNavigate()
  const location = useLocation()
  const client = useApolloClient()
  const { user, logout } = useAuth()
  const { chats, loading, error, refetch } = useChats()
  const { users } = useUsers()

  const [isNewChatOpen, setIsNewChatOpen] = useState(false)

  const activeChatId = matchPath(
    ROUTES.CHAT_ROOM,
    location.pathname,
  )?.params.chatId

  useEffect(() => {
    if (!user?.id) {
      return
    }

    const chatCreatedSubscription = client
      .subscribe<ChatCreatedSubscriptionData>({
        query: CHAT_CREATED_SUBSCRIPTION,
        context: { service: 'chat' },
      })
      .subscribe({
        next: () => {
          void refetch().catch((subscriptionError: unknown) => {
            console.error(
              '[WS] Failed to refresh chats after chat creation',
              subscriptionError,
            )
          })
        },
        error: (subscriptionError) => {
          console.error(
            '[WS] Chat-created subscription failed',
            subscriptionError,
          )
        },
      })

    const messageCreatedSubscription = client
      .subscribe<UserMessageCreatedSubscriptionData>({
        query: USER_MESSAGE_CREATED_SUBSCRIPTION,
        context: { service: 'chat' },
      })
      .subscribe({
        next: ({ data }) => {
          const message = data?.userMessageCreated

          if (!message || String(message.senderId) === String(user.id)) {
            return
          }

          void refetch().catch((subscriptionError: unknown) => {
            console.error(
              '[WS] Failed to refresh chats after a message',
              subscriptionError,
            )
          })
        },
        error: (subscriptionError) => {
          console.error(
            '[WS] Message notification subscription failed',
            subscriptionError,
          )
        },
      })

    return () => {
      chatCreatedSubscription.unsubscribe()
      messageCreatedSubscription.unsubscribe()
    }
  }, [client, refetch, user?.id])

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
            {chats.map((chat) => {
              const unreadCount =
                activeChatId === chat.id ? 0 : chat.unreadCount

              return (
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

                  {unreadCount > 0 && (
                    <span
                      className="unread-badge"
                      aria-label={`${unreadCount} unread messages`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minWidth: '20px',
                        height: '20px',
                        padding: '0 6px',
                        borderRadius: '10px',
                        backgroundColor: '#dc2626',
                        color: '#ffffff',
                        fontSize: '12px',
                        fontWeight: 600,
                      }}
                    >
                      {unreadCount}
                    </span>
                  )}
                </NavLink>
              )
            })}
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
