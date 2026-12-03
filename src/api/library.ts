import { apiFetch } from '@/api/client'
import type { components, operations } from '@/api/schema'

export type LibraryPage = components['schemas']['LibraryPage']
export type LibraryQuery = operations['listLibrary']['parameters']['query']

export const PROPOSALS_PAGE_SIZE = 20

export function listLibrary(token: string | undefined, query: LibraryQuery, signal?: AbortSignal): Promise<LibraryPage> {
  const params = new URLSearchParams({ status: query.status })
  if (query.limit !== undefined) params.set('limit', String(query.limit))
  if (query.cursor !== undefined) params.set('cursor', query.cursor)
  return apiFetch<LibraryPage>(`/v1/library?${params}`, { token, signal })
}

/** `getNextPageParam` for library pages: `undefined` tells TanStack Query there is no next page. */
export function nextLibraryCursor(page: LibraryPage): string | undefined {
  return page.next_cursor ?? undefined
}
