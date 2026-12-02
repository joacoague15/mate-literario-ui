import { useMutation } from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'
import type { components } from '@/api/schema'
import { authErrorMessage, emptyFieldErrors, type AuthFormKind, type FieldErrors, type FieldName } from '@/components/auth/auth-form'
import { saveSession } from '@/lib/session'

type Session = components['schemas']['Session']

/**
 * Shared state for the log in and sign up forms. On success it only saves the
 * session; `RedirectIfSignedIn` then leaves the page for the remembered path.
 */
export function useAuthForm<F extends FieldName>(
  kind: AuthFormKind,
  fields: readonly F[],
  submit: (values: Record<F, string>) => Promise<Session>,
) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((field) => [field, ''])) as Record<F, string>)
  const [errors, setErrors] = useState<FieldErrors>({})
  const inputs = useRef<Partial<Record<F, HTMLInputElement | null>>>({})

  const mutation = useMutation({
    mutationFn: submit,
    onSuccess: ({ token, user }) => {
      saveSession({ token, user: { id: user.id, display_name: user.display_name, is_admin: user.is_admin } })
    },
  })

  function setValue(field: F, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current))
  }

  function inputRef(field: F) {
    return (element: HTMLInputElement | null) => {
      inputs.current[field] = element
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mutation.isPending) return
    mutation.reset()
    const found = emptyFieldErrors(values, fields)
    setErrors(found)
    const firstInvalid = fields.find((field) => found[field])
    if (firstInvalid) {
      inputs.current[firstInvalid]?.focus()
      return
    }
    mutation.mutate(values)
  }

  return {
    values,
    errors,
    setValue,
    inputRef,
    onSubmit,
    pending: mutation.isPending,
    formError: mutation.isError ? authErrorMessage(mutation.error, kind) : null,
  }
}
