function Sidebar() {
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
        <span>Profile</span>
        <button type="button">Settings</button>
      </div>
    </aside>
  )
}

export default Sidebar
