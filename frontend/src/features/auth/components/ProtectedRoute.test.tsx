import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import ProtectedRoute from './ProtectedRoute'
import { AuthProvider } from '../context/AuthContext'
import type { AuthenticatedUser } from '../types/auth.types'
import { ROUTES } from '../../../routes/routes.constants'

import {
  setAccessToken,
  setStoredUser,
} from '../../../lib/token-storage'

afterEach(cleanup)

const testUser: AuthenticatedUser = {
  id: '1',
  username: 'alice',
  displayName: 'Alice Smith',
  email: 'alice@example.com',
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
}

const testChatRoomPath = ROUTES.ChatRoom.replace(
  ':chatId',
  'chat-123',
)

function renderRoutes(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <Routes>
          <Route
            path={ROUTES.Login}
            element={<h1>Login page</h1>}
          />

          <Route element={<ProtectedRoute />}>
            <Route
              path={ROUTES.Chats}
              element={<h1>Chat list page</h1>}
            />

            <Route
              path={ROUTES.ChatRoom}
              element={<h1>Chat room page</h1>}
            />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it.each([ROUTES.Chats, testChatRoomPath])(
    'redirects unauthenticated users from %s to login',
    (path) => {
      renderRoutes(path)

      expect(
        screen.getByRole('heading', { name: 'Login page' }),
      ).toBeInTheDocument()
    },
  )

  it('allows an authenticated user to access the chat list', () => {
    setAccessToken('test-token')
    setStoredUser(testUser)

    renderRoutes(ROUTES.Chats)

    expect(
      screen.getByRole('heading', { name: 'Chat list page' }),
    ).toBeInTheDocument()
  })

  it('allows an authenticated user to access a chat room', () => {
    setAccessToken('test-token')
    setStoredUser(testUser)

    renderRoutes(testChatRoomPath)

    expect(
      screen.getByRole('heading', { name: 'Chat room page' }),
    ).toBeInTheDocument()
  })
})
