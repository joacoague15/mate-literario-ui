import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { useMemo, useRef } from 'react'
import { listAttendances } from '@/api/attendances'
import type { LibraryEntry } from '@/api/library'
import { listAllMembers } from '@/api/members'
import { countChecked, shownChecked } from '@/components/attendance/attendance-sync'
import { attendancesQueryKey, useAttendanceToggles } from '@/components/attendance/useAttendanceToggles'
import { MemberChecklist } from '@/components/members/MemberChecklist'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Skeleton } from '@/components/states/Skeleton'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { getSession } from '@/lib/session'

interface AttendanceSheetProps {
  /** The book whose attendance is shown; kept while the sheet closes so its title stays put. */
  entry: LibraryEntry | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Admins: every active member with a checkbox for whether they attended this book. */
export function AttendanceSheet({ entry, open, onOpenChange }: AttendanceSheetProps) {
  // Radix returns focus only to its own Trigger; each spine has its own button, so remember the opener.
  const opener = useRef<HTMLElement | null>(null)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        onOpenAutoFocus={() => {
          opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
        }}
        onCloseAutoFocus={(event) => {
          if (opener.current?.isConnected) {
            event.preventDefault()
            opener.current.focus()
          }
          opener.current = null
        }}
        className="mx-auto max-h-[85svh] w-full max-w-app gap-0 rounded-t-2xl border-t-0 px-6 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
      >
        {/* Mounted only while open, so every opening starts from the server's list. */}
        {entry ? <AttendanceBody key={entry.proposal.id} entry={entry} /> : null}
      </SheetContent>
    </Sheet>
  )
}

/** Literal class names so Tailwind generates them. */
const SKELETON_NAME_WIDTHS = ['w-[44%]', 'w-[32%]', 'w-[52%]', 'w-[38%]', 'w-[46%]', 'w-[30%]'] as const

function AttendanceBody({ entry }: { entry: LibraryEntry }) {
  const proposalId = entry.proposal.id
  const members = useQuery({
    queryKey: ['members'],
    queryFn: ({ signal }) => listAllMembers(getSession()?.token, signal),
  })
  const attendances = useQuery({
    queryKey: attendancesQueryKey(proposalId),
    queryFn: ({ signal }) => listAttendances(getSession()?.token, proposalId, signal),
  })
  const { syncs, toggle, failure } = useAttendanceToggles(proposalId)

  const attendedIds = useMemo(
    () => new Set(attendances.data?.attendances.map((attendance) => attendance.user_id)),
    [attendances.data],
  )
  const memberList = attendances.data === undefined ? undefined : members.data
  const loaded = memberList !== undefined
  const memberIds = useMemo(() => memberList?.map((member) => member.id) ?? [], [memberList])

  return (
    <>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1 pt-1">
          <SheetTitle className="text-xl font-medium">Asistencia</SheetTitle>
          <SheetDescription className="mt-1 text-base wrap-break-word text-foreground">{entry.book.title}</SheetDescription>
          <p aria-live="polite" className="mt-1 text-sm text-muted-foreground">
            {loaded && memberIds.length > 0
              ? `${countChecked(memberIds, syncs, attendedIds)} de ${memberIds.length} asistieron`
              : null}
          </p>
          {!loaded && !members.isError && !attendances.isError ? <Skeleton className="mt-1 h-4 w-32" /> : null}
        </div>
        <SheetClose asChild>
          <button
            type="button"
            aria-label="Cerrar"
            className="-mr-3 grid size-11 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            <X aria-hidden="true" className="size-5.5" strokeWidth={1.6} />
          </button>
        </SheetClose>
      </div>

      <div className="mt-3 min-h-0 overflow-x-hidden overflow-y-auto">
        {failure ? (
          <p role="alert" className="mb-2 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {failure}
          </p>
        ) : null}

        {memberList ? (
          memberList.length > 0 ? (
            <MemberChecklist
              label="Miembros"
              members={memberList}
              isChecked={(id) => shownChecked(syncs.get(id), attendedIds.has(id))}
              isSaving={(id) => syncs.get(id)?.inFlight ?? false}
              // Each tap flips the member's latest wanted state; see `toggle` for why the reported value is ignored.
              onCheckedChange={(id) => {
                const member = memberList.find((candidate) => candidate.id === id)
                if (member) toggle(member, attendedIds.has(id))
              }}
            />
          ) : (
            <EmptyState
              headingLevel="h3"
              title="Todavía no hay miembros"
              description="Cuando alguien se sume al club, va a aparecer acá para marcar su asistencia."
            />
          )
        ) : members.isError || attendances.isError ? (
          <div className="py-4">
            <ErrorState
              error={members.error ?? attendances.error}
              onRetry={() => {
                if (members.isError) void members.refetch()
                if (attendances.isError) void attendances.refetch()
              }}
            />
          </div>
        ) : (
          <div role="status">
            <span className="sr-only">Cargando miembros</span>
            {SKELETON_NAME_WIDTHS.map((width) => (
              <div key={width} className="flex min-h-13 items-center justify-between border-surface-raised not-first-of-type:border-t">
                <Skeleton className={`h-4 ${width}`} />
                <Skeleton className="size-6 rounded-[6px]" />
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
