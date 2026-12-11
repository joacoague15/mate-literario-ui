import { UserCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { LibraryEntry } from '@/api/library'
import { AttendanceSheet } from '@/components/attendance/AttendanceSheet'
import { useReadingPile } from '@/components/home/useReadingPile'
import { PileSkeleton } from '@/components/proposals/PileStates'
import { ProposalPile } from '@/components/proposals/ProposalPile'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { useSession } from '@/lib/session'

/** The club's books, reading now first, as the proposals' spine pile. */
export function ReadingPile() {
  const pile = useReadingPile()
  const isAdmin = useSession()?.user.is_admin ?? false
  const [attendanceFor, setAttendanceFor] = useState<LibraryEntry | null>(null)
  const [attendanceOpen, setAttendanceOpen] = useState(false)

  if (pile.data) {
    return pile.data.length > 0 ? (
      <>
        <ProposalPile
          entries={pile.data}
          label="Lecturas del club"
          action={
            isAdmin
              ? (entry) => (
                  <AttendanceButton
                    title={entry.book.title}
                    onClick={() => {
                      setAttendanceFor(entry)
                      setAttendanceOpen(true)
                    }}
                  />
                )
              : undefined
          }
        />
        {isAdmin ? <AttendanceSheet entry={attendanceFor} open={attendanceOpen} onOpenChange={setAttendanceOpen} /> : null}
      </>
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

function AttendanceButton({ title, onClick }: { title: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={`Asistencia de ${title}`}
      onClick={onClick}
      className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:bg-surface-raised hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring active:bg-surface-raised active:text-primary"
    >
      <UserCheck aria-hidden="true" className="size-5.5" strokeWidth={1.6} />
    </button>
  )
}
