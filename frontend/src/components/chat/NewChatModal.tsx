import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'

import { useAuth } from '../../features/auth/hooks/useAuth'
import { useUsers } from '../../features/chats/hooks/useUsers'
import { useCreateChat } from '../../features/chats/hooks/useCreateChat'

interface NewChatModalProps {
  onClose: () => void
}

type ChatType = 'DIRECT' | 'GROUP'

function NewChatModal({ onClose }: NewChatModalProps) {
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()
  const { users, loading: usersLoading, error: usersError } = useUsers()
  const {
    createChat,
    loading: creating,
    error: createError,
  } = useCreateChat()

  const [chatType, setChatType] = useState<ChatType>('DIRECT')
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([])
  const [groupName, setGroupName] = useState('')

  const availableUsers = users.filter(
    (user) => String(user.id) !== String(currentUser?.id),
  )

  function handleUserSelection(userId: string) {
    if (chatType === 'DIRECT') {
      setSelectedUserIds([userId])
      return
    }

    setSelectedUserIds((previous) =>
      previous.includes(userId)
        ? previous.filter((id) => id !== userId)
        : [...previous, userId],
    )
  }

  function handleTypeChange(type: ChatType) {
    setChatType(type)
    setSelectedUserIds([])
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (selectedUserIds.length === 0 || creating) {
      return
    }

    const selectedUsers = availableUsers.filter((candidate) =>
      selectedUserIds.includes(String(candidate.id)),
    )

    const name =
      chatType === 'DIRECT'
        ? selectedUsers[0]?.displayName || selectedUsers[0]?.username
        : groupName.trim()

    if (!name) {
      return
    }

    const userIds = selectedUserIds.map(Number)

    if (!userIds.every(Number.isSafeInteger)) {
      return
    }

    try {
      const result = await createChat({
        variables: {
          input: {
            name,
            type: chatType,
            userIds,
          },
        },
      })

      const newChat = result.data?.createChat

      if (newChat) {
        onClose()
        navigate(`/chats/${newChat.id}`)
      }
    } catch {
      // The mutation error is displayed below.
    }
  }

  return (
    <div className="new-chat-overlay">
      <section
        className="new-chat-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-chat-title"
      >
        <header className="new-chat-modal-header">
          <h2 id="new-chat-title">Create New Chat</h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            disabled={creating}
          >
            ×
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="new-chat-type">
            <button
              type="button"
              className={chatType === 'DIRECT' ? 'selected' : ''}
              onClick={() => handleTypeChange('DIRECT')}
              disabled={creating}
            >
              Direct
            </button>

            <button
              type="button"
              className={chatType === 'GROUP' ? 'selected' : ''}
              onClick={() => handleTypeChange('GROUP')}
              disabled={creating}
            >
              Group
            </button>
          </div>

          {chatType === 'GROUP' && (
            <label className="new-chat-field">
              Group name
              <input
                type="text"
                value={groupName}
                onChange={(event) => setGroupName(event.target.value)}
                placeholder="Enter group name"
                maxLength={100}
                required
                disabled={creating}
              />
            </label>
          )}

          <h3>
            {chatType === 'DIRECT' ? 'Select a user' : 'Select members'}
          </h3>

          {usersLoading && (
            <p role="status">Loading users...</p>
          )}

          {usersError && (
            <p className="error-message" role="alert">
              Failed to load users: {usersError.message}
            </p>
          )}

          {!usersLoading && !usersError && availableUsers.length === 0 && (
            <p>No other users available.</p>
          )}

          {!usersLoading && !usersError && (
            <div className="new-chat-user-list">
              {availableUsers.map((availableUser) => {
                const userId = String(availableUser.id)

                return (
                  <label key={userId} className="new-chat-user">
                    <input
                      type={chatType === 'DIRECT' ? 'radio' : 'checkbox'}
                      name="selectedUser"
                      checked={selectedUserIds.includes(userId)}
                      onChange={() => handleUserSelection(userId)}
                      disabled={creating}
                    />

                    <span>
                      <strong>{availableUser.displayName}</strong>
                      <small>
                        @{availableUser.username}
                      </small>
                    </span>
                  </label>
                )
              })}
            </div>
          )}

          {createError && (
            <p className="error-message" role="alert">
              Failed to create chat: {createError.message}
            </p>
          )}

          <footer className="new-chat-modal-actions">
            <button
              type="button"
              onClick={onClose}
              disabled={creating}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                creating ||
                usersLoading ||
                selectedUserIds.length === 0 ||
                (chatType === 'GROUP' && !groupName.trim())
              }
            >
              {creating ? 'Creating...' : 'Create Chat'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

export default NewChatModal
