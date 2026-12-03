import { useCallback } from 'react'
import { Link } from 'react-router'
import { EmptyPile, PileSkeleton } from '@/components/proposals/PileStates'
import { PileEnd, ProposalPile } from '@/components/proposals/ProposalPile'
import { useProposedShelf } from '@/components/proposals/useProposedShelf'
import { ErrorState } from '@/components/states/ErrorState'

function ProposalsHeader() {
  return (
    <header className="grid grid-cols-[2.75rem_1fr_2.75rem] items-center px-4 pt-4 pb-2">
      <p className="col-start-2 text-center text-sm font-medium">Mate Literario</p>
      <Link
        to="/profile"
        aria-label="Mi perfil"
        className="grid size-11 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring"
      >
        {/* The mate icon PNG goes here. */}
        <span aria-hidden="true" className="size-6 rounded-full border-[1.5px] border-dashed border-faint" />
      </Link>
    </header>
  )
}

export function ProposalsPage() {
  const shelf = useProposedShelf()
  const { fetchNextPage } = shelf
  const loadMore = useCallback(() => void fetchNextPage(), [fetchNextPage])
  const entries = shelf.data?.pages.flatMap((page) => page.entries)

  let content
  if (entries) {
    content =
      entries.length > 0 ? (
        <>
          <ProposalPile entries={entries} />
          <PileEnd
            pageCount={shelf.data?.pages.length ?? 0}
            hasNextPage={shelf.hasNextPage}
            isFetchingNextPage={shelf.isFetchingNextPage}
            nextPageError={shelf.isFetchNextPageError ? shelf.error : null}
            onLoadMore={loadMore}
          />
        </>
      ) : (
        <EmptyPile />
      )
  } else if (shelf.isPending || shelf.isFetching) {
    content = <PileSkeleton />
  } else {
    content = (
      <div className="px-6 pt-8">
        <ErrorState error={shelf.error} onRetry={() => void shelf.refetch()} />
      </div>
    )
  }

  return (
    <main className="flex flex-col">
      <ProposalsHeader />
      <h1 className="sr-only">Propuestas</h1>
      {content}
    </main>
  )
}
