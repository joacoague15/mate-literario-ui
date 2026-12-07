import { Check, ChevronUp } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import type { components } from '@/api/schema'
import { spineLook, votesLabel } from '@/components/proposals/spine-look'
import { ErrorState } from '@/components/states/ErrorState'
import { cn } from '@/lib/utils'

type LibraryEntry = components['schemas']['LibraryEntry']

function Spine({ entry }: { entry: LibraryEntry }) {
  const { proposal, book } = entry
  const look = spineLook(proposal.id)
  const voted = proposal.voted
  const Icon = voted ? Check : ChevronUp
  return (
    <li>
      <Link
        to={`/proposals/${encodeURIComponent(proposal.id)}`}
        className={cn(
          'relative flex items-center justify-center rounded-xs px-12 py-1 text-center text-lg leading-tight wrap-break-word text-spine-ink',
          'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-foreground',
          'active:brightness-92 motion-safe:active:translate-x-1.5',
          look.colorClass,
          voted && 'ring-2 ring-ring ring-offset-3 ring-offset-background',
        )}
        // Spines are tappable, so never shorter than a 44 px touch target.
        style={{ width: `${look.widthPct}%`, marginLeft: `${look.offsetPct}%`, minHeight: `max(${look.heightRem}rem, 2.75rem)` }}
      >
        <span className="min-w-0">{book.title}</span>
        <span className="sr-only">, {votesLabel(proposal.vote_count, voted)}</span>
        <span
          aria-hidden="true"
          className={cn(
            'absolute right-3 inline-flex items-center gap-0.5 text-xs font-bold',
            voted && 'rounded-full bg-spine-ink px-2 text-primary',
          )}
        >
          <Icon className="size-3.5" strokeWidth={2.2} />
          {proposal.vote_count}
        </span>
      </Link>
    </li>
  )
}

interface PileEndProps {
  pageCount: number
  hasNextPage: boolean
  isFetchingNextPage: boolean
  nextPageError: unknown
  onLoadMore: () => void
}

/** Loads the next page as the end of the pile nears the viewport, and says what is happening there. */
export function PileEnd({ pageCount, hasNextPage, isFetchingNextPage, nextPageError, onLoadMore }: PileEndProps) {
  const sentinel = useRef<HTMLDivElement>(null)
  const failed = nextPageError != null

  // Re-observing after each page fires a fresh initial entry, so a page too short to fill the screen still loads the next.
  useEffect(() => {
    const target = sentinel.current
    if (!target || !hasNextPage || isFetchingNextPage || failed) return
    const observer = new IntersectionObserver(
      (observed) => {
        if (observed.some((entry) => entry.isIntersecting)) onLoadMore()
      },
      { rootMargin: '0px 0px 300px 0px' },
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [pageCount, hasNextPage, isFetchingNextPage, failed, onLoadMore])

  return (
    <>
      <div ref={sentinel} />
      {isFetchingNextPage ? (
        <p role="status" className="mt-5 text-center text-xs text-faint">
          Cargando más propuestas…
        </p>
      ) : failed ? (
        <div className="px-6 pt-5">
          <ErrorState error={nextPageError} onRetry={onLoadMore} />
        </div>
      ) : !hasNextPage ? (
        <p className="mt-5 text-center text-xs text-faint">No hay más propuestas.</p>
      ) : null}
    </>
  )
}

export function ProposalPile({ entries }: { entries: LibraryEntry[] }) {
  return (
    <ol aria-label="Libros propuestos" className="mt-6 flex flex-col gap-1 px-2">
      {entries.map((entry) => (
        <Spine key={entry.proposal.id} entry={entry} />
      ))}
    </ol>
  )
}
