import { Link } from 'react-router'
import { useReadingPile } from '@/components/home/useReadingPile'
import { PileSkeleton } from '@/components/proposals/PileStates'
import { ProposalPile } from '@/components/proposals/ProposalPile'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'

/** The club's books, reading now first, as the proposals' spine pile. */
export function ReadingPile() {
  const pile = useReadingPile()

  if (pile.data) {
    return pile.data.length > 0 ? (
      <ProposalPile entries={pile.data} label="Lecturas del club" />
    ) : (
      <EmptyState
        title="Todavía no leímos ningún libro"
        description="Cuando el club empiece a leer, los libros van a aparecer acá. Mientras, mirá las propuestas."
        action={
          <Link
            to="/proposals"
            className="inline-flex h-13 items-center justify-center gap-2 rounded-full bg-primary px-6 text-base font-medium text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            Ver propuestas
          </Link>
        }
      />
    )
  }
  if (pile.isPending || pile.isFetching) return <PileSkeleton label="Cargando lecturas" />
  return (
    <div className="px-6 pt-8">
      <ErrorState error={pile.error} onRetry={() => void pile.refetch()} />
    </div>
  )
}
