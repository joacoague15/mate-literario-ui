import { createComment, rateBook, type Proposal, type RatingSummary } from '@/api/books'
import { ApiError } from '@/api/client'
import { updateComment } from '@/api/comments'
import { apiErrorMessage, errorReference } from '@/lib/error-messages'

/** My entry in a book's reviews: my 1-10 score (or null) and my comment's id and text (or null and ''). */
export interface MyReview {
  score: number | null
  commentId: string | null
  body: string
}

export function myReview(summary: Pick<RatingSummary, 'reviews'>, userId: string | undefined): MyReview | null {
  const entry = summary.reviews.find((review) => review.user_id === userId)
  if (!entry) return null
  return { score: entry.score, commentId: entry.comment?.id ?? null, body: entry.comment?.body ?? '' }
}

/**
 * The server takes ratings and reviews only once the club is reading or has read the book
 * (`409 book_not_read` otherwise). Judged by this proposal's status.
 */
export function canReview(status: Proposal['status']): boolean {
  return status === 'currently_reading' || status === 'already_read'
}

export interface ReviewValues {
  score: number | null
  text: string
}

export type ReviewField = keyof ReviewValues
export type ReviewErrors = Partial<Record<ReviewField, string>>

/** Checks before any request. An existing comment can't be emptied here (there's no delete on this screen). */
export function reviewFormErrors(values: ReviewValues, { hasComment }: { hasComment: boolean }): ReviewErrors {
  const errors: ReviewErrors = {}
  if (values.score === null) errors.score = 'Elegí cuántas estrellas le das'
  if (hasComment && values.text.trim() === '') errors.text = 'Tu review no puede quedar vacía'
  return errors
}

const VALIDATION_MESSAGE = 'Revisá los datos: la review puede tener hasta 5000 caracteres.'

/** The shared messages, except a 422, which names this form's own rule. */
export function reviewErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.code === 'validation_failed') return VALIDATION_MESSAGE
  const reference = errorReference(error)
  return reference ? `${apiErrorMessage(error)} ${reference}` : apiErrorMessage(error)
}

export function reviewSuccessMessage(firstReview: boolean): string {
  return firstReview ? 'Guardamos tu review.' : 'Actualizamos tu review.'
}

interface SaveReviewInput {
  bookId: string
  score: number
  text: string
  existing: MyReview | null
}

/**
 * Saves my score (always; retry-safe), then my text: creates a comment, updates
 * a changed one, or skips. An unchanged comment is skipped because the server
 * marks every update as edited. `firstReview` is true when I had no review before.
 */
export async function saveReview(
  token: string | undefined,
  { bookId, score, text, existing }: SaveReviewInput,
): Promise<{ firstReview: boolean }> {
  await rateBook(token, bookId, { score })
  const body = text.trim()
  const commentId = existing?.commentId ?? null
  if (commentId === null) {
    if (body !== '') await createComment(token, bookId, { body })
  } else if (body !== existing?.body.trim()) {
    await updateComment(token, commentId, { body })
  }
  return { firstReview: existing === null }
}
