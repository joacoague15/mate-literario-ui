import { apiFetch, apiFetchWithStatus } from '@/api/client'
import type { components } from '@/api/schema'

type Schemas = components['schemas']
export type Book = Schemas['Book']
export type Proposal = Schemas['Proposal']
export type RatingSummary = Schemas['RatingSummary']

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
export function getBookRating(token: string | undefined, bookId: string, signal?: AbortSignal): Promise<RatingSummary> {
  return apiFetch<RatingSummary>(`/v1/books/${encodeURIComponent(bookId)}/rating`, { token, signal })
}
