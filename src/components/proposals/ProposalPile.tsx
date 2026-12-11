import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { components } from '@/api/schema'
import { PILE_MOTION } from '@/components/proposals/pile-motion'
import { spineLook, spineMotion } from '@/components/proposals/spine-look'
import { usePileMotion } from '@/components/proposals/usePileMotion'
import { ErrorState } from '@/components/states/ErrorState'
import { cn } from '@/lib/utils'

type LibraryEntry = components['schemas']['LibraryEntry']

/** Something rendered to the right of a spine, such as an admin control. */
export type SpineAction = (entry: LibraryEntry) => ReactNode

function Spine({ entry, action }: { entry: LibraryEntry; action?: SpineAction }) {
  const link = <SpineLink entry={entry} />
  if (!action) return <li>{link}</li>
  // The spine keeps its width and offset inside the space left by the action's column.
  return (
    <li className="flex items-center gap-1">
      <div className="min-w-0 flex-1">{link}</div>
      {action(entry)}
    </li>
  )
}

function SpineLink({ entry }: { entry: LibraryEntry }) {
  const { proposal, book } = entry
  const look = spineLook(proposal.id)
  const motion = spineMotion(proposal.id)
  return (
    <Link
      data-pile-spine
      to={`/proposals/${encodeURIComponent(proposal.id)}`}
      className={cn(
        'flex items-center justify-center rounded-xs px-4 py-1 text-center text-lg leading-tight wrap-break-word text-spine-ink',
        'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-foreground',
        'active:brightness-92 motion-safe:active:translate-x-1.5',
        look.colorClass,
      )}
      // Spines are tappable, so never shorter than a 44 px touch target.
      style={
        {
          width: `${look.widthPct}%`,
          marginLeft: `${look.offsetPct}%`,
          minHeight: `max(${look.heightRem}rem, 2.75rem)`,
          // Slide-in values for index.css: start offset as a share of the spine's own width, and its speeds.
          '--pile-from': `${(motion.side === 'left' ? -1 : 1) * PILE_MOTION.distancePct}%`,
          '--pile-intro-duration': `${motion.introDurationMs}ms`,
          '--pile-timed-duration': `${motion.timedDurationMs}ms`,
        } as CSSProperties
      }
    >
      <span className="min-w-0">{book.title}</span>
    </Link>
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

interface ProposalPileProps {
  entries: LibraryEntry[]
  label?: string
  /** Rendered to the right of each spine; without it the pile is spines only. */
  action?: SpineAction
}

/** Shared slide-in values for index.css, from PILE_MOTION. */
const PILE_MOTION_STYLE = {
  '--pile-from-opacity': PILE_MOTION.fromOpacity,
  '--pile-easing': PILE_MOTION.easing,
  '--pile-timed-delay': `${PILE_MOTION.timed.delayMs}ms`,
} as CSSProperties

export function ProposalPile({ entries, label = 'Libros propuestos', action }: ProposalPileProps) {
  const pileRef = usePileMotion(entries)
  // Clipping sideways keeps parked and sliding spines from adding a horizontal scrollbar.
  return (
    <ol ref={pileRef} aria-label={label} className="mt-6 flex flex-col gap-1 overflow-x-clip px-2" style={PILE_MOTION_STYLE}>
      {entries.map((entry) => (
        <Spine key={entry.proposal.id} entry={entry} action={action} />
      ))}
    </ol>
  )
}
