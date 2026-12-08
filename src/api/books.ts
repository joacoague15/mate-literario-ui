import { apiFetch, apiFetchWithStatus } from '@/api/client'
import type { components } from '@/api/schema'

type Schemas = components['schemas']
export type Book = Schemas['Book']
export type Proposal = Schemas['Proposal']
export type RatingSummary = Schemas['RatingSummary']
export type Comment = Schemas['Comment']

/** Finds or adds a book by title + author; `200` (existing) and `201` (new) both return it. */
export function createBook(token: string | undefined, body: Schemas['CreateBookRequest']): Promise<Book> {
  return apiFetch<Book>('/v1/books', { method: 'POST', body, token })
}

/** Admins only. Replaces any existing cover. */
export function setBookCover(token: string | undefined, bookId: string, body: Schemas['SetBookCoverRequest']): Promise<Book> {
  return apiFetch<Book>(`/v1/books/${encodeURIComponent(bookId)}/cover`, { method: 'PUT', body, token })
}

/** `created` is false when the book already had an open proposal, which now counts the caller's vote. */
export async function createProposal(
  token: string | undefined,
  bookId: string,
  body: Schemas['CreateProposalRequest'],
): Promise<{ proposal: Proposal; created: boolean }> {
  const { status, data } = await apiFetchWithStatus<Proposal>(`/v1/books/${encodeURIComponent(bookId)}/proposals`, {
    method: 'POST',
    body,
    token,
  })
  return { proposal: data, created: status === 201 }
}

export function getBook(token: string | undefined, bookId: string, signal?: AbortSignal): Promise<Book> {
  return apiFetch<Book>(`/v1/books/${encodeURIComponent(bookId)}`, { token, signal })
}

/** Average, count, my score, and every active member's review (score and comment). */
export async function getBookRating(token: string | undefined, bookId: string, signal?: AbortSignal): Promise<RatingSummary> {
  const summary = await apiFetch<RatingSummary>(`/v1/books/${encodeURIComponent(bookId)}/rating`, { token, signal })
  // API servers older than the reviews change omit `reviews`; treat that as nobody reviewed.
  return { ...summary, reviews: summary.reviews ?? [] }
}

/** Sets or replaces the caller's 1-10 score; retry-safe. A rating can't be removed. */
export function rateBook(token: string | undefined, bookId: string, body: Schemas['RatingRequest']): Promise<RatingSummary> {
  return apiFetch<RatingSummary>(`/v1/books/${encodeURIComponent(bookId)}/rating`, { method: 'PUT', body, token })
}

/** The caller's one live comment on the book; `409 already_commented` when they have one. */
export function createComment(token: string | undefined, bookId: string, body: Schemas['CommentRequest']): Promise<Comment> {
  return apiFetch<Comment>(`/v1/books/${encodeURIComponent(bookId)}/comments`, { method: 'POST', body, token })
}
