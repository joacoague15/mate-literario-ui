import { logIn } from '@/api/accounts'
import { AuthField } from '@/components/auth/AuthField'
import { FormErrorAlert, SubmitButton, SwitchLink } from '@/components/auth/AuthFormParts'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { useAuthForm } from '@/components/auth/useAuthForm'

const FIELDS = ['email', 'password'] as const

export function LoginPage() {
  const form = useAuthForm('login', FIELDS, logIn)

  return (
    <AuthLayout title="Bienvenido a Mate Literario">
      <form noValidate onSubmit={form.onSubmit} className="mt-12 flex flex-col gap-4">
        <FormErrorAlert message={form.formError} />
        <AuthField
          id="email"
          label="Mail"
          type="email"
          autoComplete="email"
          value={form.values.email}
          onChange={(event) => form.setValue('email', event.target.value)}
          error={form.errors.email}
          ref={form.inputRef('email')}
        />
        <AuthField
          id="password"
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          value={form.values.password}
          onChange={(event) => form.setValue('password', event.target.value)}
          error={form.errors.password}
          ref={form.inputRef('password')}
        />
        <SubmitButton pending={form.pending}>{form.pending ? 'Ingresando' : 'Ingresar'}</SubmitButton>
        <SwitchLink to="/signup">No tengo cuenta</SwitchLink>
      </form>
    </AuthLayout>
  )
}
