import type {
  LoginFormValues,
  RegisterFormValues,
} from '../validation/auth.schemas'

export interface LoginFormProps {
  onSubmit: (values: LoginFormValues) => Promise<void>
  loading: boolean
  serverError?: string
}

export interface RegisterFormProps {
  onSubmit: (values: RegisterFormValues) => Promise<void>
  loading: boolean
  serverError?: string
}
