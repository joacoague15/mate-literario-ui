import { useSyncExternalStore } from 'react'

const listeners = new Set<() => void>()
let updateReady = false
let apply: () => void = () => {}

/** A new version is installed and waiting; the prompt shows from now on. */
export function markUpdateReady(): void {
  updateReady = true
  for (const listener of listeners) listener()
}

export function isUpdateReady(): boolean {
  return updateReady
}

export function subscribeToUpdate(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useUpdateReady(): boolean {
  return useSyncExternalStore(subscribeToUpdate, isUpdateReady)
}

/** The service worker registration provides how to switch to the waiting version and reload. */
export function setApplyUpdate(fn: () => void): void {
  apply = fn
}

export function applyUpdate(): void {
  apply()
}

/**
 * Checks for a new version each time the app comes back to the foreground. An installed app resumed from
 * the background does not reload, so without this it would only find updates after being fully closed.
 */
export function checkForUpdatesWhenVisible(
  registration: { update: () => Promise<unknown> },
  target: EventTarget & Pick<Document, 'visibilityState'> = document,
): () => void {
  const onChange = () => {
    if (target.visibilityState !== 'visible') return
    // Offline or unreachable: the next return to the foreground tries again.
    registration.update().catch(() => {})
  }
  target.addEventListener('visibilitychange', onChange)
  return () => target.removeEventListener('visibilitychange', onChange)
}
