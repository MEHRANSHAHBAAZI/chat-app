import { ApolloClient, ApolloLink, InMemoryCache } from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { renderHook, waitFor, act } from '@testing-library/react'
import { Observable } from 'rxjs'
import { createElement, type ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { OPERATION_NAMES } from '../graphql/operation-names'
import { useMessages } from './useMessages'
import type { ChatMessage } from '../graphql/chat-messages.types'

function createTestClient(initialMessages: ChatMessage[] = []) {
  const subscriptionHandlers: {
    chatId: number
    emit: (message: ChatMessage) => void
    active: boolean
  }[] = []

  const testLink = new ApolloLink((operation) => {
    if (operation.operationName === OPERATION_NAMES.CHAT_MESSAGES) {
      const chatId = operation.variables.chatId

      return new Observable((observer) => {
        observer.next({
          data: {
            chatMessages: initialMessages.filter(
              (message) => message.chatId === chatId,
            ),
          },
        })
        observer.complete()
      })
    }

    if (operation.operationName === OPERATION_NAMES.MESSAGE_CREATED) {
      const chatId = operation.variables.chatId

      return new Observable((observer) => {
        const handler = {
          chatId,
          active: true,
          emit: (message: ChatMessage) => {
            observer.next({
              data: {
                messageCreated: message,
              },
            })
          },
        }

        subscriptionHandlers.push(handler)

        return () => {
          handler.active = false
        }
      })
    }

    return new Observable((observer) => {
      observer.error(
        new Error(`Unexpected operation: ${operation.operationName}`),
      )
    })
  })

  const client = new ApolloClient({
    link: testLink,
    cache: new InMemoryCache(),
  })

  return {
    client,
    subscriptionHandlers,
  }
}

function createWrapper(client: ApolloClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(
      ApolloProvider,
      { client, children },
    )
  }
}

function createMessage(
  id: string,
  sequenceNumber: number,
  chatId = 123,
): ChatMessage {
  return {
    id,
    chatId,
    senderId: 456,
    content: `Message ${id}`,
    sequenceNumber,
    createdAt: '2026-11-26T12:00:00.000Z',
  }
}

describe('useMessages', () => {
  it('adds a newly received message to the cache', async () => {
    const { client, subscriptionHandlers } = createTestClient([
      createMessage('1', 1),
    ])

    const { result, unmount } = renderHook(
      () => useMessages(123),
      {
        wrapper: createWrapper(client),
      },
    )

    await waitFor(() => {
      expect(result.current.messages).toHaveLength(1)
      expect(subscriptionHandlers).toHaveLength(1)
    })

    act(() => {
      subscriptionHandlers[0].emit(createMessage('2', 2))
    })

    await waitFor(() => {
      expect(result.current.messages).toHaveLength(2)
      expect(
        result.current.messages.map((message) => message.id),
      ).toEqual(['1', '2'])
    })

    unmount()
    client.stop()
  })

  it('does not add duplicate messages', async () => {
    const existingMessage = createMessage('1', 1)

    const { client, subscriptionHandlers } = createTestClient([
      existingMessage,
    ])

    const { result, unmount } = renderHook(
      () => useMessages(123),
      {
        wrapper: createWrapper(client),
      },
    )

    await waitFor(() => {
      expect(result.current.messages).toHaveLength(1)
      expect(subscriptionHandlers).toHaveLength(1)
    })

    act(() => {
      subscriptionHandlers[0].emit(existingMessage)
    })

    await waitFor(() => {
      expect(result.current.messages).toHaveLength(1)
    })

    unmount()
    client.stop()
  })

  it('preserves message ordering by sequence number', async () => {
    const { client, subscriptionHandlers } = createTestClient([
      createMessage('1', 1),
      createMessage('3', 3),
    ])

    const { result, unmount } = renderHook(
      () => useMessages(123),
      {
        wrapper: createWrapper(client),
      },
    )

    await waitFor(() => {
      expect(result.current.messages).toHaveLength(2)
      expect(subscriptionHandlers).toHaveLength(1)
    })

    act(() => {
      subscriptionHandlers[0].emit(createMessage('2', 2))
    })

    await waitFor(() => {
      expect(
        result.current.messages.map(
          (message) => message.sequenceNumber,
        ),
      ).toEqual([1, 2, 3])
    })

    unmount()
    client.stop()
  })

  it('cleans up the previous subscription when chat changes', async () => {
    const { client, subscriptionHandlers } = createTestClient([
      createMessage('1', 1, 123),
      createMessage('2', 1, 456),
    ])

    const { rerender, unmount } = renderHook(
      ({ chatId }: { chatId: number }) => useMessages(chatId),
      {
        initialProps: { chatId: 123 },
        wrapper: createWrapper(client),
      },
    )

    await waitFor(() => {
      expect(
        subscriptionHandlers.some(
          (handler) => handler.chatId === 123 && handler.active,
        ),
      ).toBe(true)
    })

    rerender({ chatId: 456 })

    await waitFor(() => {
      expect(
        subscriptionHandlers.some(
          (handler) => handler.chatId === 123 && !handler.active,
        ),
      ).toBe(true)

      expect(
        subscriptionHandlers.some(
          (handler) => handler.chatId === 456 && handler.active,
        ),
      ).toBe(true)
    })

    unmount()
    client.stop()
  })
})
