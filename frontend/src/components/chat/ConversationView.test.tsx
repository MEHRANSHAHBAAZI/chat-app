import { render, screen } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'

import ConversationView from './ConversationView'
import type { ChatMessage } from '../../features/chats/graphql/chat-messages.types'
import { useUsers } from '../../features/chats/hooks/useUsers'

vi.mock('../../features/chats/hooks/useUsers', () => ({
  useUsers: vi.fn(),
}))

const mockUseUsers = vi.mocked(useUsers)

const messages: ChatMessage[] = [
  {
    id: '1',
    chatId: 10,
    senderId: 1,
    content: 'Hello from me',
    sequenceNumber: 1,
    createdAt: '2026-11-23T10:00:00.000Z',
  },
  {
    id: '2',
    chatId: 10,
    senderId: 2,
    content: 'Hello from another user',
    sequenceNumber: 2,
    createdAt: '2026-11-23T10:01:00.000Z',
  },
]

describe('ConversationView', () => {
  beforeEach(() => {
    mockUseUsers.mockReturnValue({
      users: [
        {
          id: '2',
          username: 'john',
          displayName: 'John Smith',
          email: 'john@example.com',
        },
      ],
      loading: false,
      error: undefined,
      refetch: vi.fn(),
    })
  })

  it('should render the conversation heading', () => {
    render(
      <ConversationView
        messages={[]}
        loading={false}
        currentUserId="1"
      />,
    )

    expect(
      screen.getByRole('heading', { name: 'Conversation' }),
    ).toBeInTheDocument()
  })

  it('should show loading state', () => {
    render(
      <ConversationView
        messages={[]}
        loading={true}
        currentUserId="1"
      />,
    )

    expect(screen.getByRole('status')).toHaveTextContent(
      'Loading messages...',
    )
  })

  it('should show error state', () => {
    render(
      <ConversationView
        messages={[]}
        loading={false}
        error={{ message: 'Network error' }}
        currentUserId="1"
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Failed to load messages: Network error',
    )
  })

  it('should show empty state when there are no messages', () => {
    render(
      <ConversationView
        messages={[]}
        loading={false}
        currentUserId="1"
      />,
    )

    expect(screen.getByText('No messages yet.')).toBeInTheDocument()
  })

  it('should render own messages with You label', () => {
    render(
      <ConversationView
        messages={[messages[0]]}
        loading={false}
        currentUserId="1"
      />,
    )

    expect(screen.getByText('You')).toBeInTheDocument()
    expect(screen.getByText('Hello from me')).toBeInTheDocument()
    expect(document.querySelector('.message-me')).toBeInTheDocument()
  })

  it('should render other users messages with their display name', () => {
    render(
      <ConversationView
        messages={[messages[1]]}
        loading={false}
        currentUserId="1"
      />,
    )

    expect(screen.getByText('John Smith')).toBeInTheDocument()
    expect(
      screen.getByText('Hello from another user'),
    ).toBeInTheDocument()
    expect(document.querySelector('.message-other')).toBeInTheDocument()
  })

  it('should use username when display name is unavailable', () => {
    mockUseUsers.mockReturnValue({
      users: [
        {
          id: '2',
          username: 'john',
          displayName: '',
          email: 'john@example.com',
        },
      ],
      loading: false,
      error: undefined,
      refetch: vi.fn(),
    })

    render(
      <ConversationView
        messages={[messages[1]]}
        loading={false}
        currentUserId="1"
      />,
    )

    expect(screen.getByText('john')).toBeInTheDocument()
  })

  it('should use fallback sender label when user is not found', () => {
    mockUseUsers.mockReturnValue({
      users: [],
      loading: false,
      error: undefined,
      refetch: vi.fn(),
    })

    render(
      <ConversationView
        messages={[messages[1]]}
        loading={false}
        currentUserId="1"
      />,
    )

    expect(screen.getByText('User 2')).toBeInTheDocument()
  })

  it('should render multiple messages', () => {
    render(
      <ConversationView
        messages={messages}
        loading={false}
        currentUserId="1"
      />,
    )

    expect(screen.getByText('Hello from me')).toBeInTheDocument()
    expect(
      screen.getByText('Hello from another user'),
    ).toBeInTheDocument()
  })
})
