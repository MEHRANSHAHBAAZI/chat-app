import { useState, type FormEvent } from 'react'
import { generatePath, useNavigate } from 'react-router-dom'

import { ROUTES } from '../../constants/routes'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { useUsers } from '../../features/chats/hooks/useUsers'
import { useCreateChat } from '../../features/chats/hooks/useCreateChat'
import {
  CHAT_TYPES,
  CHAT_TYPE_LABELS,
} from '../../features/chats/constants/chat.constants'
import type {
  ChatType,
  NewChatModalProps,
  NewChatName,
  ChatUserId
} from '../../features/chats/types/chat.types'

function NewChatModal({ onClose }: NewChatModalProps) {
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()
  const { users, loading: usersLoading, error: usersError } = useUsers()

  const {
    createChat,
    loading: creating,
    error: createError,
  } = useCreateChat()

  const [chatType, setChatType] = useState<ChatType>(CHAT_TYPES.DIRECT)
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([])
  const [groupName, setGroupName] = useState('')

  const availableUsers = users.filter(
    (user) => String(user.id) !== String(currentUser?.id),
  )

  function handleUserSelection(userId: ChatUserId) {
    if (chatType === CHAT_TYPES.DIRECT) {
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

    const name: NewChatName | undefined =
      chatType === CHAT_TYPES.DIRECT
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
        navigate(
          generatePath(ROUTES.CHAT_ROOM, {
            chatId: String(newChat.id),
          }),
        )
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
              className={chatType === CHAT_TYPES.DIRECT ? 'selected' : ''}
              onClick={() => handleTypeChange(CHAT_TYPES.DIRECT)}
              disabled={creating}
            >
              {CHAT_TYPE_LABELS.DIRECT}
            </button>

            <button
              type="button"
              className={chatType === CHAT_TYPES.GROUP ? 'selected' : ''}
              onClick={() => handleTypeChange(CHAT_TYPES.GROUP)}
              disabled={creating}
            >
              {CHAT_TYPE_LABELS.GROUP}
            </button>
          </div>

          {chatType === CHAT_TYPES.GROUP && (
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
            {chatType === CHAT_TYPES.DIRECT
              ? 'Select a user'
              : 'Select members'}
          </h3>

          {usersLoading && <p role="status">Loading users...</p>}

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
                      type={
                        chatType === CHAT_TYPES.DIRECT ? 'radio' : 'checkbox'
                      }
                      name="selectedUser"
                      checked={selectedUserIds.includes(userId)}
                      onChange={() => handleUserSelection(userId)}
                      disabled={creating}
                    />

                    <span>
                      <strong>{availableUser.displayName}</strong>
                      <small>@{availableUser.username}</small>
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
                (chatType === CHAT_TYPES.GROUP && !groupName.trim())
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
