import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import Input from '../../../components/common/Input'
import Button from '../../../components/common/Button'
import ErrorMessage from '../../../components/common/ErrorMessage'

import {
  loginSchema,
  type LoginFormValues,
} from '../validation/auth.schemas'

interface LoginFormProps {
  onSubmit: (values: LoginFormValues) => Promise<void>
  loading: boolean
  serverError?: string
}

function LoginForm({
  onSubmit,
  loading,
  serverError,
}: LoginFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: '',
      password: '',
    },
  })

  return (
    <form onSubmit={handleSubmit((values) => onSubmit(values))} noValidate>
      <Input
        type="text"
        placeholder="Username or email"
        aria-label="Username or email"
        autoComplete="username"
        aria-invalid={Boolean(errors.identifier)}
        {...register('identifier')}
      />

      {errors.identifier && (
        <span className="auth-field-error" role="alert">
          {errors.identifier.message}
        </span>
      )}

      <Input
        type="password"
        placeholder="Password"
        aria-label="Password"
        autoComplete="current-password"
        aria-invalid={Boolean(errors.password)}
        {...register('password')}
      />

      {errors.password && (
        <span className="auth-field-error" role="alert">
          {errors.password.message}
        </span>
      )}

      {serverError && <ErrorMessage message={serverError} />}

      <Button type="submit" disabled={loading}>
        {loading ? 'Signing in...' : 'Login'}
      </Button>
    </form>
  )
}

export default LoginForm
