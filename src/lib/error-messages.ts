import { ApiError } from '@/api/client'

/** Shown for `409 book_not_read` and wherever reviewing is unavailable for that reason. */
export const BOOK_NOT_READ_MESSAGE = 'Vas a poder dejar tu review cuando el club lea este libro.'

const MESSAGES: Record<string, string> = {
  network_error: 'No pudimos conectar con el servidor. Revisá tu conexión y probá de nuevo.',
  unauthenticated: 'Tu sesión se cerró. Ingresá de nuevo.',
  invalid_credentials: 'El mail o la contraseña no coinciden. Revisalos y probá de nuevo.',
  forbidden: 'No tenés permiso para hacer esto.',
  not_found: 'No encontramos lo que buscabas. Puede que ya no exista.',
  email_taken: 'Ya hay una cuenta con ese mail. Probá ingresar.',
  validation_failed: 'Revisá los datos y probá de nuevo.',
  last_admin: 'El club no puede quedarse sin admins. Nombrá a otra persona admin primero.',
  proposal_not_open: 'Esa propuesta ya se leyó.',
  reading_in_progress: 'El club ya está leyendo otro libro. Terminalo antes de empezar uno nuevo.',
  reading_finished: 'Esa lectura ya terminó y sus juntadas no se pueden cambiar.',
  voting_closed: 'La votación de esa propuesta ya cerró.',
  file_too_large: 'El archivo pesa más de 50 MB.',
  storage_unavailable: 'No pudimos guardar o leer el archivo. Probá de nuevo en un rato.',
  already_commented: 'Ya dejaste una review de este libro. Recargá la pantalla para editarla.',
  book_not_read: BOOK_NOT_READ_MESSAGE,
}

const GENERIC_MESSAGE = 'Algo salió mal. Probá de nuevo en un rato.'

function knownMessage(error: unknown): string | undefined {
  return error instanceof ApiError && Object.hasOwn(MESSAGES, error.code) ? MESSAGES[error.code] : undefined
}

/** A friendly Spanish message for any failure; branches on the API code, never its English message. */
export function apiErrorMessage(error: unknown): string {
  return knownMessage(error) ?? GENERIC_MESSAGE
}

/** "Referencia: <id>" for unexpected API failures, so a member can quote it in a bug report. */
export function errorReference(error: unknown): string | null {
  if (error instanceof ApiError && knownMessage(error) === undefined && error.requestId) {
    return `Referencia: ${error.requestId}`
  }
  return null
}
