import { useMutation } from '@apollo/client/react'
import { Link, useNavigate } from 'react-router-dom'

import LoginForm from '../features/auth/components/LoginForm'
import { LOGIN_MUTATION } from '../features/auth/graphql/login.mutation'
import type { LoginFormValues } from '../features/auth/validation/auth.schemas'

import { useAuth } from '../features/auth/hooks/useAuth'

function LoginPage() {
  const navigate = useNavigate()
  const { login: establishSession } = useAuth()

  const [executeLogin, { loading, error }] =
    useMutation(LOGIN_MUTATION)

  async function handleLogin(values: LoginFormValues): Promise<void> {
    const identifier = values.identifier.trim()

    try {
      const { data } = await executeLogin({
        variables: {
          input: {
            username: identifier,
            email: identifier,
            password: values.password,
          },
        },
      })

      if (!data?.login.accessToken || !data.login.user) {
        return
      }

      establishSession(data.login.accessToken, data.login.user)

      navigate('/chats', { replace: true })
    } catch {
      // Apollo exposes the mutation error to the form.
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1>Welcome Back</h1>
        <p>Sign in to your ChatApp account.</p>

        <LoginForm
          onSubmit={handleLogin}
          loading={loading}
          serverError={error?.message}
        />

        <p>
          Don't have an account? <Link to="/register">Register</Link>
        </p>
      </div>
    </main>
  )
}

export default LoginPage
