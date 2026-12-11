/**
 * One member's attendance while an admin taps their checkbox.
 *
 * `server` is what the API last confirmed, `wanted` is what the checkbox shows, and
 * `inFlight` says a request for this member is out. At most one request per member is
 * in flight, so a later tap can never be overtaken by an earlier request: when it
 * returns, the next request (if any) is decided from the latest `wanted`. Last tap wins.
 */
export interface MemberSync {
  server: boolean
  wanted: boolean
  inFlight: boolean
}

export type SyncRequest = 'confirm' | 'unconfirm'

/** A member nobody has tapped yet, as the attendance list shows them. */
export function initialSync(attended: boolean): MemberSync {
  return { server: attended, wanted: attended, inFlight: false }
}

/** The admin set the checkbox; nothing is sent yet. */
export function tap(sync: MemberSync, checked: boolean): MemberSync {
  return { ...sync, wanted: checked }
}

/** The request to send now, or `null` while one is out or the server already matches. */
export function nextRequest(sync: MemberSync): SyncRequest | null {
  if (sync.inFlight || sync.wanted === sync.server) return null
  return sync.wanted ? 'confirm' : 'unconfirm'
}

export function requestStarted(sync: MemberSync): MemberSync {
  return { ...sync, inFlight: true }
}

/** The request landed: the server now holds what it set. Taps made meanwhile stay wanted. */
export function requestSucceeded(sync: MemberSync, request: SyncRequest): MemberSync {
  return { server: request === 'confirm', wanted: sync.wanted, inFlight: false }
}

/** The request was refused: put this member back to what the server holds. */
export function requestFailed(sync: MemberSync): MemberSync {
  return { server: sync.server, wanted: sync.server, inFlight: false }
}

/** Nothing out and nothing left to send. */
export function isSettled(sync: MemberSync): boolean {
  return !sync.inFlight && sync.wanted === sync.server
}

/** What a member's checkbox shows: their tapped state when touched, otherwise the attendance list. */
export function shownChecked(sync: MemberSync | undefined, attended: boolean): boolean {
  return sync ? sync.wanted : attended
}

/** How many of the listed members show as checked. */
export function countChecked(
  memberIds: readonly string[],
  syncs: ReadonlyMap<string, MemberSync>,
  attendedIds: ReadonlySet<string>,
): number {
  return memberIds.filter((id) => shownChecked(syncs.get(id), attendedIds.has(id))).length
}
