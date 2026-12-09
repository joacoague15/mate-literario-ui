import { apiFetch } from '@/api/client'
import type { components, operations } from '@/api/schema'

export type LibraryPage = components['schemas']['LibraryPage']
export type LibraryEntry = components['schemas']['LibraryEntry']
export type LibraryQuery = operations['listLibrary']['parameters']['query']

export const PROPOSALS_PAGE_SIZE = 20

export function listLibrary(token: string | undefined, query: LibraryQuery, signal?: AbortSignal): Promise<LibraryPage> {
  const params = new URLSearchParams({ status: query.status })
  if (query.limit !== undefined) params.set('limit', String(query.limit))
  if (query.cursor !== undefined) params.set('cursor', query.cursor)
  return apiFetch<LibraryPage>(`/v1/library?${params}`, { token, signal })
}

/** Every entry on one shelf, in API order, following `next_cursor` 100 at a time (the API maximum). */
export async function listWholeShelf(
  token: string | undefined,
  status: LibraryQuery['status'],
  signal?: AbortSignal,
): Promise<LibraryEntry[]> {
  const entries: LibraryEntry[] = []
  let cursor: string | undefined
  do {
    const page = await listLibrary(token, { status, limit: 100, cursor }, signal)
    entries.push(...page.entries)
    cursor = nextLibraryCursor(page)
  } while (cursor !== undefined)
  return entries
}

/** `getNextPageParam` for library pages: `undefined` tells TanStack Query there is no next page. */
export function nextLibraryCursor(page: LibraryPage): string | undefined {
  return page.next_cursor ?? undefined
}
