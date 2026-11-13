import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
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
