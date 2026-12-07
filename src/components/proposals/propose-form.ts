import { createBook, createProposal, setBookCover } from '@/api/books'
import { ApiError } from '@/api/client'
import { apiErrorMessage, errorReference } from '@/lib/error-messages'

export interface ProposeValues {
  title: string
  author: string
  coverUrl: string
}

export type ProposeField = keyof ProposeValues
export type ProposeErrors = Partial<Record<ProposeField, string>>

/** True for an absolute `https:` address with a host, ignoring surrounding spaces. */
export function isHttpsUrl(text: string): boolean {
  try {
    const url = new URL(text.trim())
    return url.protocol === 'https:' && url.hostname !== ''
  } catch {
    return false
  }
}

/** Checks before any request. The cover is optional and only checked for admins (`withCover`). */
export function proposeFormErrors(values: ProposeValues, { withCover }: { withCover: boolean }): ProposeErrors {
  const errors: ProposeErrors = {}
  if (values.title.trim() === '') errors.title = 'Escribí el nombre del libro'
  if (values.author.trim() === '') errors.author = 'Escribí el autor o la autora'
  if (withCover && values.coverUrl.trim() !== '' && !isHttpsUrl(values.coverUrl)) {
    errors.coverUrl = 'La tapa tiene que ser una dirección que empiece con https://'
  }
  return errors
}

const VALIDATION_MESSAGE =
  'Revisá los datos: el nombre y el autor/a pueden tener hasta 200 caracteres, y la tapa tiene que ser una dirección https.'

/** The shared messages, except a 422, which names this form's own rules. */
export function proposeErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.code === 'validation_failed') return VALIDATION_MESSAGE
  const reference = errorReference(error)
  return reference ? `${apiErrorMessage(error)} ${reference}` : apiErrorMessage(error)
}

export interface ProposeResult {
  title: string
  created: boolean
}

export function proposeSuccessMessage({ title, created }: ProposeResult): string {
  return created ? `Propusiste «${title}». Sumaste 2 pt.` : `«${title}» ya estaba propuesto. Sumamos tu voto.`
}

/** Finds or adds the book, sets an admin's cover, then proposes it. Each call is retry-safe on the server. */
export async function proposeBook(
  token: string | undefined,
  values: ProposeValues,
  { withCover }: { withCover: boolean },
): Promise<ProposeResult> {
  const book = await createBook(token, { title: values.title, author: values.author })
  const cover = values.coverUrl.trim()
  if (withCover && cover !== '') {
    await setBookCover(token, book.id, { cover_url: cover })
  }
  const { created } = await createProposal(token, book.id, {})
  return { title: book.title, created }
}
