import { useNavigate } from 'react-router-dom'
import { useApolloClient } from '@apollo/client/react'

import { useAuth } from '../../features/auth/hooks/useAuth'

function Sidebar() {
  const navigate = useNavigate()
  const client = useApolloClient()
  const { user, logout } = useAuth()

  function handleLogout() {
    logout()
    void client.clearStore()
    navigate('/login', { replace: true })
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h1>ChatApp</h1>
        <button
          type="button"
          disabled
          title="Chat creation requires backend integration"
        >
          + New Chat
        </button>
      </div>

      <div className="recent-chats">
        <h2>Recent Chats</h2>
        <p className="empty-chat-list">No conversations yet.</p>
      </div>

      <div className="sidebar-footer">
        <span>{user?.displayName ?? user?.username ?? 'Profile'}</span>
        <button type="button">Settings</button>
        <button type="button" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
