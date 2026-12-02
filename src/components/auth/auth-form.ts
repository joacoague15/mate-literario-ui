import { ApiError } from '@/api/client'

export type FieldName = 'display_name' | 'email' | 'password'
export type FieldErrors = Partial<Record<FieldName, string>>
export type AuthFormKind = 'login' | 'signup'

const EMPTY_FIELD_MESSAGES: Record<FieldName, string> = {
  display_name: 'Escribí tu nombre',
  email: 'Escribí tu mail',
  password: 'Escribí tu contraseña',
}

/** Name and email count as empty when only spaces (the server trims them); the password is never trimmed. */
export function emptyFieldErrors(values: Partial<Record<FieldName, string>>, fields: readonly FieldName[]): FieldErrors {
  const errors: FieldErrors = {}
  for (const field of fields) {
    const value = values[field] ?? ''
    const empty = field === 'password' ? value === '' : value.trim() === ''
    if (empty) errors[field] = EMPTY_FIELD_MESSAGES[field]
  }
  return errors
}

const VALIDATION_MESSAGES: Record<AuthFormKind, string> = {
  login: 'Completá el mail y la contraseña.',
  signup: 'Revisá los datos: el mail tiene que ser válido, el nombre puede tener hasta 60 caracteres y la contraseña hasta 72.',
}

export function authErrorMessage(error: unknown, form: AuthFormKind): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'invalid_credentials':
        return 'El mail o la contraseña no coinciden. Revisalos y probá de nuevo.'
      case 'email_taken':
        return 'Ya hay una cuenta con ese mail. Probá ingresar.'
      case 'validation_failed':
        return VALIDATION_MESSAGES[form]
      case 'network_error':
        return 'No pudimos conectar con el servidor. Revisá tu conexión y probá de nuevo.'
    }
    if (error.requestId) {
      return `Algo salió mal. Probá de nuevo en un rato. Referencia: ${error.requestId}`
    }
  }
  return 'Algo salió mal. Probá de nuevo en un rato.'
}

/** Where to go after log in: the remembered in-app path, never another origin. */
export function returnPath(state: unknown): string {
  if (typeof state === 'object' && state !== null && 'from' in state) {
    const from = state.from
    if (typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') && !from.startsWith('/\\')) {
      return from
    }
  }
  return '/'
}
