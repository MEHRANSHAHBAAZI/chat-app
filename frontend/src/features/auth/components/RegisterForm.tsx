import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import Input from '../../../components/common/Input'
import Button from '../../../components/common/Button'
import ErrorMessage from '../../../components/common/ErrorMessage'

import {
  registerSchema,
  type RegisterFormValues,
} from '../validation/auth.schemas'

interface RegisterFormProps {
  onSubmit: (values: RegisterFormValues) => Promise<void>
  loading: boolean
  serverError?: string
}

function RegisterForm({
  onSubmit,
  loading,
  serverError,
}: RegisterFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: '',
      displayName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  })

  return (
    <form onSubmit={handleSubmit((values) => onSubmit(values))} noValidate>
      <Input
        type="text"
        placeholder="Username"
        aria-label="Username"
        autoComplete="username"
        aria-invalid={Boolean(errors.username)}
        {...register('username')}
      />

      {errors.username && (
        <span className="auth-field-error" role="alert">
          {errors.username.message}
        </span>
      )}

      <Input
        type="text"
        placeholder="Display name"
        aria-label="Display name"
        autoComplete="name"
        aria-invalid={Boolean(errors.displayName)}
        {...register('displayName')}
      />

      {errors.displayName && (
        <span className="auth-field-error" role="alert">
          {errors.displayName.message}
        </span>
      )}

      <Input
        type="email"
        placeholder="Email address"
        aria-label="Email address"
        autoComplete="email"
        required
        aria-invalid={Boolean(errors.email)}
        {...register('email')}
      />

      {errors.email && (
        <span className="auth-field-error" role="alert">
          {errors.email.message}
        </span>
      )}

      <Input
        type="password"
        placeholder="Password"
        aria-label="Password"
        autoComplete="new-password"
        aria-invalid={Boolean(errors.password)}
        {...register('password')}
      />

      {errors.password && (
        <span className="auth-field-error" role="alert">
          {errors.password.message}
        </span>
      )}

      <Input
        type="password"
        placeholder="Confirm password"
        aria-label="Confirm password"
        autoComplete="new-password"
        aria-invalid={Boolean(errors.confirmPassword)}
        {...register('confirmPassword')}
      />

      {errors.confirmPassword && (
        <span className="auth-field-error" role="alert">
          {errors.confirmPassword.message}
        </span>
      )}

      {serverError && <ErrorMessage message={serverError} />}

      <Button type="submit" disabled={loading}>
        {loading ? 'Creating account...' : 'Register'}
      </Button>
    </form>
  )
}

export default RegisterForm
