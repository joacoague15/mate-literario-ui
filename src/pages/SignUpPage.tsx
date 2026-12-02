import { signUp } from '@/api/accounts'
import { AuthField } from '@/components/auth/AuthField'
import { FormErrorAlert, SubmitButton, SwitchLink } from '@/components/auth/AuthFormParts'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { useAuthForm } from '@/components/auth/useAuthForm'

const FIELDS = ['display_name', 'email', 'password'] as const

export function SignUpPage() {
  const form = useAuthForm('signup', FIELDS, signUp)

  return (
    <AuthLayout title="Sumate al club">
      <form noValidate onSubmit={form.onSubmit} className="mt-12 flex flex-col gap-4">
        <FormErrorAlert message={form.formError} />
        <AuthField
          id="display_name"
          label="Tu nombre en el club"
          hint="Así te van a ver los demás. Hasta 60 caracteres."
          type="text"
          autoComplete="nickname"
          maxLength={60}
          value={form.values.display_name}
          onChange={(event) => form.setValue('display_name', event.target.value)}
          error={form.errors.display_name}
          ref={form.inputRef('display_name')}
        />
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
          autoComplete="new-password"
          value={form.values.password}
          onChange={(event) => form.setValue('password', event.target.value)}
          error={form.errors.password}
          ref={form.inputRef('password')}
        />
        <SubmitButton pending={form.pending}>{form.pending ? 'Creando cuenta' : 'Crear cuenta'}</SubmitButton>
        <SwitchLink to="/login">Ya tengo cuenta</SwitchLink>
      </form>
    </AuthLayout>
  )
}
