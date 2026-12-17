import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('./features/auth/hooks/useAuth', () => ({
  useAuth: () => ({ isAuthenticated: true }),
}))

vi.mock('./pages/ChatListPage', () => ({
  default: () => <h1>Chats page</h1>,
}))

vi.mock('./components/chat/Sidebar', () => ({
  default: () => null,
}))

import App from './App'

describe('App', () => {
  it('redirects the root URL to the chats page', async () => {
    window.history.pushState({}, '', '/')

    render(<App />)

    expect(await screen.findByRole('heading', { name: 'Chats page' }))
      .toBeInTheDocument()
    expect(window.location.pathname).toBe('/chats')
  })

  it('renders the Not Found page for an unknown route', () => {
    window.history.pushState({}, '', '/unknown-route')

    render(<App />)

    expect(
      screen.getByRole('heading', { name: /page not found/i }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('link', { name: /go to login/i }),
    ).toHaveAttribute('href', '/login')
  })
})
