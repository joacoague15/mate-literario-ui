import { describe, expect, it } from 'vitest'
import { ApiError } from '@/api/client'
import { apiErrorMessage, errorReference } from './error-messages'

const apiError = (code: string, requestId: string | null = null, status = 400) =>
  new ApiError(status, code, 'english message', requestId)

const GENERIC = 'Algo salió mal. Probá de nuevo en un rato.'

describe('apiErrorMessage', () => {
  it.each([
    ['network_error', 'No pudimos conectar con el servidor. Revisá tu conexión y probá de nuevo.'],
    ['unauthenticated', 'Tu sesión se cerró. Ingresá de nuevo.'],
    ['invalid_credentials', 'El mail o la contraseña no coinciden. Revisalos y probá de nuevo.'],
    ['forbidden', 'No tenés permiso para hacer esto.'],
    ['not_found', 'No encontramos lo que buscabas. Puede que ya no exista.'],
    ['email_taken', 'Ya hay una cuenta con ese mail. Probá ingresar.'],
    ['validation_failed', 'Revisá los datos y probá de nuevo.'],
    ['last_admin', 'El club no puede quedarse sin admins. Nombrá a otra persona admin primero.'],
    ['proposal_not_open', 'Esa propuesta ya se leyó.'],
    ['reading_in_progress', 'El club ya está leyendo otro libro. Terminalo antes de empezar uno nuevo.'],
    ['reading_finished', 'Esa lectura ya terminó y sus juntadas no se pueden cambiar.'],
    ['voting_closed', 'La votación de esa propuesta ya cerró.'],
    ['file_too_large', 'El archivo pesa más de 50 MB.'],
    ['storage_unavailable', 'No pudimos guardar o leer el archivo. Probá de nuevo en un rato.'],
    ['already_commented', 'Ya dejaste una review de este libro. Recargá la pantalla para editarla.'],
    ['book_not_read', 'Vas a poder dejar tu review cuando el club lea este libro.'],
  ])('maps %s', (code, message) => {
    expect(apiErrorMessage(apiError(code))).toBe(message)
  })

  it.each(['internal', 'not_ready', 'invalid_json', 'invalid_body', 'length_required', 'invalid_response', 'brand_new_code'])(
    'uses the generic message for %s',
    (code) => {
      expect(apiErrorMessage(apiError(code))).toBe(GENERIC)
    },
  )

  it('uses the generic message for a non-API error', () => {
    expect(apiErrorMessage(new Error('boom'))).toBe(GENERIC)
    expect(apiErrorMessage(undefined)).toBe(GENERIC)
  })

  it('does not treat inherited object keys as codes', () => {
    expect(apiErrorMessage(apiError('toString'))).toBe(GENERIC)
  })
})

describe('errorReference', () => {
  it('returns the reference for an unexpected API error with a request id', () => {
    expect(errorReference(apiError('internal', 'req-9', 500))).toBe('Referencia: req-9')
  })

  it('returns null for an unexpected API error without a request id', () => {
    expect(errorReference(apiError('invalid_response', null, 502))).toBeNull()
  })

  it('returns null for a mapped code even with a request id', () => {
    expect(errorReference(apiError('not_found', 'req-9', 404))).toBeNull()
  })

  it('returns null for a non-API error', () => {
    expect(errorReference(new Error('boom'))).toBeNull()
  })
})
