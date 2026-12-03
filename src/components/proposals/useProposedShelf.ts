import { useInfiniteQuery } from '@tanstack/react-query'
import { listLibrary, nextLibraryCursor, PROPOSALS_PAGE_SIZE } from '@/api/library'
import { getSession } from '@/lib/session'

/** The open proposals, newest first, one page of `PROPOSALS_PAGE_SIZE` at a time. */
export function useProposedShelf() {
  return useInfiniteQuery({
    queryKey: ['library', 'reading_proposal'],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      listLibrary(
        getSession()?.token,
        { status: 'reading_proposal', cursor: pageParam, limit: PROPOSALS_PAGE_SIZE },
        signal,
      ),
    getNextPageParam: nextLibraryCursor,
  })
}
