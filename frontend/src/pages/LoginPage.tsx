
import { useState, type FormEvent } from 'react'
import { useMutation } from '@apollo/client/react'
import { Link, useNavigate } from 'react-router-dom'

import { LOGIN_MUTATION } from '../features/auth/graphql/login.mutation'
import { setAccessToken } from '../lib/token-storage'

function LoginPage() {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')

  const navigate = useNavigate()

  const [login, { loading, error }] = useMutation(LOGIN_MUTATION)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      const value = identifier.trim()

      const { data } = await login({
        variables: {
          input: {
            username: value,
            email: value,
            password,
          },
        },
      })

      if (!data?.login.accessToken) {
        return
      }

      setAccessToken(data.login.accessToken)
      navigate('/chats')
    } catch {
      // Apollo handles and exposes the error.
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1>Welcome Back</h1>
        <p>Sign in to your ChatApp account.</p>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Username or email"
            aria-label="Username or email"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            aria-label="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          {error && (
            <div className="error-message" role="alert">
              {error.message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !identifier.trim() || !password}
          >
            {loading ? 'Signing in...' : 'Login'}
          </button>
        </form>

        <p>
          Don't have an account? <Link to="/register">Register</Link>
        </p>
      </div>
    </main>
  )
}

export default LoginPage
