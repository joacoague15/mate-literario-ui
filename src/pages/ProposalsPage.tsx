import { useCallback, useState } from 'react'
import { EmptyPile, PileSkeleton } from '@/components/proposals/PileStates'
import { PileEnd, ProposalPile } from '@/components/proposals/ProposalPile'
import { ProposeButton, ProposeSheet } from '@/components/proposals/ProposeSheet'
import { useProposedShelf } from '@/components/proposals/useProposedShelf'
import { BrandHeader } from '@/components/shell/BrandHeader'
import { ErrorState } from '@/components/states/ErrorState'

export function ProposalsPage() {
  const shelf = useProposedShelf()
  const [proposing, setProposing] = useState(false)
  const [proposedMessage, setProposedMessage] = useState<string | null>(null)
  const openPropose = useCallback(() => setProposing(true), [])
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
        <EmptyPile onPropose={openPropose} />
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

  // The floating button goes with the pile and its skeleton; the empty pile has its own, and an error has none.
  const showProposeButton = entries ? entries.length > 0 : shelf.isPending || shelf.isFetching

  return (
    <main className="flex flex-col pb-12">
      <BrandHeader />
      <h1 className="sr-only">Propuestas</h1>
      {/* Always mounted, so screen readers announce the message when it appears. */}
      <div role="status" className="px-6">
        {proposedMessage ? (
          <p className="mt-2 rounded-lg bg-success/15 px-4 py-3 text-sm text-foreground">{proposedMessage}</p>
        ) : null}
      </div>
      {content}
      {showProposeButton ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom)+1rem)] z-10 mx-auto flex w-full max-w-app justify-end px-5">
          <ProposeButton onClick={openPropose} className="pointer-events-auto shadow-float" />
        </div>
      ) : null}
      <ProposeSheet open={proposing} onOpenChange={setProposing} onProposed={setProposedMessage} />
    </main>
  )
}
