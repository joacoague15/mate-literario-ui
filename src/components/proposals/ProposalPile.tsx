import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import type { components } from '@/api/schema'
import { spineLook } from '@/components/proposals/spine-look'
import { ErrorState } from '@/components/states/ErrorState'
import { cn } from '@/lib/utils'

type LibraryEntry = components['schemas']['LibraryEntry']

function Spine({ entry }: { entry: LibraryEntry }) {
  const { proposal, book } = entry
  const look = spineLook(proposal.id)
  return (
    <li>
      <Link
        to={`/proposals/${encodeURIComponent(proposal.id)}`}
        className={cn(
          'flex items-center justify-center rounded-xs px-4 py-1 text-center text-lg leading-tight wrap-break-word text-spine-ink',
          'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-foreground',
          'active:brightness-92 motion-safe:active:translate-x-1.5',
          look.colorClass,
        )}
        // Spines are tappable, so never shorter than a 44 px touch target.
        style={{ width: `${look.widthPct}%`, marginLeft: `${look.offsetPct}%`, minHeight: `max(${look.heightRem}rem, 2.75rem)` }}
      >
        <span className="min-w-0">{book.title}</span>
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

export function ProposalPile({ entries, label = 'Libros propuestos' }: { entries: LibraryEntry[]; label?: string }) {
  return (
    <ol aria-label={label} className="mt-6 flex flex-col gap-1 px-2">
      {entries.map((entry) => (
        <Spine key={entry.proposal.id} entry={entry} />
      ))}
    </ol>
  )
}
