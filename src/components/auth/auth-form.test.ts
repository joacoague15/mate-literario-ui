import { describe, expect, it } from 'vitest'
import { ApiError } from '@/api/client'
import { authErrorMessage, emptyFieldErrors, returnPath } from './auth-form'

const apiError = (status: number, code: string, requestId: string | null = null) =>
  new ApiError(status, code, 'message', requestId)

describe('emptyFieldErrors', () => {
  it('returns no errors when every field has a value', () => {
    expect(
      emptyFieldErrors({ display_name: 'Ana', email: 'ana@example.com', password: 'pw' }, [
        'display_name',
        'email',
        'password',
      ]),
    ).toEqual({})
  })

  it('reports each empty field with its message', () => {
    expect(emptyFieldErrors({ display_name: '', email: '', password: '' }, ['display_name', 'email', 'password'])).toEqual({
      display_name: 'Escribí tu nombre',
      email: 'Escribí tu mail',
      password: 'Escribí tu contraseña',
    })
  })

  it('treats a name or email of only spaces as empty, but not a password', () => {
    expect(emptyFieldErrors({ display_name: '  ', email: ' \t', password: '   ' }, ['display_name', 'email', 'password'])).toEqual({
      display_name: 'Escribí tu nombre',
      email: 'Escribí tu mail',
    })
  })

  it('checks only the listed fields and treats a missing value as empty', () => {
    expect(emptyFieldErrors({ email: 'ana@example.com' }, ['email', 'password'])).toEqual({
      password: 'Escribí tu contraseña',
    })
  })
})

describe('authErrorMessage', () => {
  it.each([
    ['login', apiError(401, 'invalid_credentials'), 'El mail o la contraseña no coinciden. Revisalos y probá de nuevo.'],
    ['signup', apiError(409, 'email_taken'), 'Ya hay una cuenta con ese mail. Probá ingresar.'],
    ['login', apiError(422, 'validation_failed'), 'Completá el mail y la contraseña.'],
    [
      'signup',
      apiError(422, 'validation_failed'),
      'Revisá los datos: el mail tiene que ser válido, el nombre puede tener hasta 60 caracteres y la contraseña hasta 72.',
    ],
    ['login', apiError(0, 'network_error'), 'No pudimos conectar con el servidor. Revisá tu conexión y probá de nuevo.'],
    ['signup', apiError(0, 'network_error'), 'No pudimos conectar con el servidor. Revisá tu conexión y probá de nuevo.'],
  ] as const)('maps a %s error %o', (form, error, message) => {
    expect(authErrorMessage(error, form)).toBe(message)
  })

  it('adds the request id to an unexpected API error', () => {
    expect(authErrorMessage(apiError(500, 'internal', 'req-1'), 'login')).toBe(
      'Algo salió mal. Probá de nuevo en un rato. Referencia: req-1',
    )
  })

  it('omits the reference when there is no request id', () => {
    expect(authErrorMessage(apiError(502, 'invalid_response'), 'signup')).toBe('Algo salió mal. Probá de nuevo en un rato.')
  })

  it('uses the generic message for a non-API error', () => {
    expect(authErrorMessage(new Error('VITE_API_URL is not set'), 'login')).toBe('Algo salió mal. Probá de nuevo en un rato.')
  })
})

describe('returnPath', () => {
  it('returns a remembered in-app path with its query', () => {
    expect(returnPath({ from: '/libros/3?tab=comentarios' })).toBe('/libros/3?tab=comentarios')
  })

  it.each([
    ['missing state', undefined],
    ['null state', null],
    ['state without from', {}],
    ['a non-string from', { from: 42 }],
    ['a protocol-relative URL', { from: '//evil.example' }],
    ['a backslash URL', { from: '/\\evil.example' }],
    ['a full URL', { from: 'https://evil.example/' }],
    ['a relative path', { from: 'libros' }],
  ])('falls back to / for %s', (_label, state) => {
    expect(returnPath(state)).toBe('/')
  })
})
