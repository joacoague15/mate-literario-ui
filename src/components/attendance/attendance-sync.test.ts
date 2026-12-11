import { describe, expect, it } from 'vitest'
import {
  countChecked,
  initialSync,
  isSettled,
  nextRequest,
  requestFailed,
  requestStarted,
  requestSucceeded,
  shownChecked,
  tap,
  type MemberSync,
} from './attendance-sync'

/** Sends whatever `nextRequest` asks for, as the hook does, and returns the request. */
function send(sync: MemberSync): [MemberSync, ReturnType<typeof nextRequest>] {
  const request = nextRequest(sync)
  return [request ? requestStarted(sync) : sync, request]
}

describe('attendance sync', () => {
  it('starts settled, matching the attendance list', () => {
    expect(initialSync(true)).toEqual({ server: true, wanted: true, inFlight: false })
    expect(isSettled(initialSync(false))).toBe(true)
    expect(nextRequest(initialSync(false))).toBeNull()
  })

  it('sends one confirm for one tap, and nothing more after it lands', () => {
    let [sync, request] = send(tap(initialSync(false), true))
    expect(request).toBe('confirm')
    expect(nextRequest(sync)).toBeNull()

    sync = requestSucceeded(sync, 'confirm')
    expect(sync).toEqual({ server: true, wanted: true, inFlight: false })
    expect(nextRequest(sync)).toBeNull()
    expect(isSettled(sync)).toBe(true)
  })

  it('sends an unconfirm for unchecking a confirmed member', () => {
    const [, request] = send(tap(initialSync(true), false))
    expect(request).toBe('unconfirm')
  })

  it('sends no follow-up for on, off, on while the first confirm is out', () => {
    let [sync] = send(tap(initialSync(false), true))
    sync = tap(sync, false)
    sync = tap(sync, true)
    expect(nextRequest(sync)).toBeNull() // still in flight

    sync = requestSucceeded(sync, 'confirm')
    expect(nextRequest(sync)).toBeNull()
    expect(isSettled(sync)).toBe(true)
  })

  it('sends exactly one follow-up for on, off while the confirm is out', () => {
    let [sync] = send(tap(initialSync(false), true))
    sync = tap(sync, false)
    expect(nextRequest(sync)).toBeNull()

    sync = requestSucceeded(sync, 'confirm')
    let request
    ;[sync, request] = send(sync)
    expect(request).toBe('unconfirm')
    expect(nextRequest(sync)).toBeNull()

    sync = requestSucceeded(sync, 'unconfirm')
    expect(sync).toEqual({ server: false, wanted: false, inFlight: false })
  })

  it('puts the member back to the server state on failure, even after later taps', () => {
    let [sync] = send(tap(initialSync(false), true))
    sync = tap(sync, false)
    sync = tap(sync, true)

    sync = requestFailed(sync)
    expect(sync).toEqual({ server: false, wanted: false, inFlight: false })
    expect(nextRequest(sync)).toBeNull()
    expect(shownChecked(sync, true)).toBe(false)
  })

  it('keeps members independent', () => {
    let [ana] = send(tap(initialSync(false), true))
    let [bruno] = send(tap(initialSync(true), false))

    ana = requestFailed(ana)
    bruno = requestSucceeded(bruno, 'unconfirm')

    expect(ana).toEqual({ server: false, wanted: false, inFlight: false })
    expect(bruno).toEqual({ server: false, wanted: false, inFlight: false })
  })

  it('shows the tapped state over the attendance list, and the list for untouched members', () => {
    expect(shownChecked(undefined, true)).toBe(true)
    expect(shownChecked(tap(initialSync(true), false), true)).toBe(false)
  })

  it('counts the listed members shown as checked, following taps', () => {
    const syncs = new Map<string, MemberSync>([
      ['2', tap(initialSync(false), true)],
      ['3', tap(initialSync(true), false)],
    ])
    const attended = new Set(['1', '3', '99']) // 99 is a removed member, not listed

    expect(countChecked(['1', '2', '3', '4'], syncs, attended)).toBe(2)
    expect(countChecked(['1', '2', '3', '4'], new Map(), attended)).toBe(2)
    expect(countChecked([], syncs, attended)).toBe(0)
  })
})
