import { useMutation } from '@apollo/client/react'
import { Link, useNavigate } from 'react-router-dom'

import RegisterForm from '../features/auth/components/RegisterForm'
import { REGISTER_MUTATION } from '../features/auth/graphql/register.mutation'
import type { RegisterFormValues } from '../features/auth/validation/auth.schemas'

function RegisterPage() {
  const navigate = useNavigate()

  const [registerUser, { loading, error }] = useMutation(
    REGISTER_MUTATION,
  )

  async function handleRegister(
    values: RegisterFormValues,
  ): Promise<void> {
    try {
      const { data } = await registerUser({
        variables: {
          input: {
            username: values.username.trim(),
            displayName: values.displayName.trim(),
            email: values.email.trim(),
            password: values.password,
          },
        },
      })

      if (!data?.createUser) {
        return
      }
      
      navigate('/login', {
        replace: true,
        state: { registered: true },
      })
    } catch {
      // The Apollo mutation error is displayed by RegisterForm.
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1>Create Account</h1>
        <p>Join ChatApp and start chatting.</p>

        <RegisterForm
          onSubmit={handleRegister}
          loading={loading}
          serverError={error?.message}
        />

        <p>
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </main>
  )
}

export default RegisterPage
