import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { confirmAttendance, unconfirmAttendance } from '@/api/attendances'
import { ApiError } from '@/api/client'
import {
  initialSync,
  isSettled,
  nextRequest,
  requestFailed,
  requestStarted,
  requestSucceeded,
  tap,
  type MemberSync,
  type SyncRequest,
} from '@/components/attendance/attendance-sync'
import { apiErrorMessage } from '@/lib/error-messages'
import { getSession } from '@/lib/session'

export function attendancesQueryKey(proposalId: string) {
  return ['attendances', proposalId] as const
}

interface ToggleRequest {
  userId: string
  request: SyncRequest
}

interface TappedMember {
  id: string
  display_name: string
}

/**
 * Saves attendance taps for one proposal: at most one request per member in flight, the
 * last tap wins, members in parallel. `attendance-sync.ts` decides every request; this
 * hook only sends them and refreshes once everything has settled.
 */
export function useAttendanceToggles(proposalId: string) {
  const queryClient = useQueryClient()
  // The ref is what request callbacks read, so they always see the latest state;
  // `shown` is a copy for rendering, replaced on every change.
  const syncs = useRef(new Map<string, MemberSync>())
  const [shown, setShown] = useState<ReadonlyMap<string, MemberSync>>(() => new Map())
  const [failure, setFailure] = useState<string | null>(null)

  // One mutation, many concurrent calls: `mutateAsync` gives each call its own promise
  // (per-call `mutate` callbacks fire only for the latest), and the MutationCache still
  // ends the session on a 401.
  const mutation = useMutation({
    mutationFn: ({ userId, request }: ToggleRequest) => {
      const token = getSession()?.token
      return request === 'confirm'
        ? confirmAttendance(token, proposalId, userId).then(() => undefined)
        : unconfirmAttendance(token, proposalId, userId)
    },
  })

  function update(userId: string, sync: MemberSync) {
    syncs.current.set(userId, sync)
    setShown(new Map(syncs.current))
  }

  function allSettled(): boolean {
    return [...syncs.current.values()].every(isSettled)
  }

  async function refreshWhenSettled() {
    if (!allSettled()) return
    const attendancesKey = attendancesQueryKey(proposalId)
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: attendancesKey }),
      queryClient.invalidateQueries({ queryKey: ['profile'] }),
    ])
    // Hand the checkboxes back to the attendance list only once it is fresh and nobody tapped meanwhile.
    if (allSettled() && queryClient.getQueryState(attendancesKey)?.status === 'success') {
      syncs.current.clear()
      setShown(new Map())
    }
  }

  function send(member: TappedMember) {
    const sync = syncs.current.get(member.id)
    if (!sync) return
    const request = nextRequest(sync)
    if (request === null) {
      void refreshWhenSettled()
      return
    }
    update(member.id, requestStarted(sync))
    mutation.mutateAsync({ userId: member.id, request }).then(
      () => {
        update(member.id, requestSucceeded(syncs.current.get(member.id) ?? sync, request))
        send(member)
      },
      (error: unknown) => {
        update(member.id, requestFailed(syncs.current.get(member.id) ?? sync))
        setFailure(`No pudimos guardar la asistencia de ${member.display_name}. ${apiErrorMessage(error)}`)
        // A member removed since the list loaded: drop them from it.
        if (error instanceof ApiError && error.code === 'not_found') {
          void queryClient.invalidateQueries({ queryKey: ['members'] })
        }
        void refreshWhenSettled()
      },
    )
  }

  /**
   * Flips a member's checkbox from their latest wanted state. It deliberately ignores the
   * value the checkbox reports: Radix computes it from the `checked` prop it last rendered,
   * so taps faster than a re-render would repeat the same value and lose a tap.
   */
  function toggle(member: TappedMember, attended: boolean) {
    // A refetch started before this burst would bring back the list as it was; drop it.
    if (allSettled()) void queryClient.cancelQueries({ queryKey: attendancesQueryKey(proposalId) })
    const current = syncs.current.get(member.id) ?? initialSync(attended)
    update(member.id, tap(current, !current.wanted))
    send(member)
  }

  return { syncs: shown, toggle, failure }
}
