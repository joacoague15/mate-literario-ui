import { useSyncExternalStore } from 'react'

export const TOAST_DURATION_MS = 4000

export interface Toast {
  id: number
  message: string
}

const listeners = new Set<() => void>()
let current: Toast | null = null
let nextId = 1
let timer: ReturnType<typeof setTimeout> | undefined

function setToast(toast: Toast | null): void {
  current = toast
  for (const listener of listeners) listener()
}

/** Shows one short message, replacing any current one, and hides it after 4 s. */
export function showToast(message: string): void {
  clearTimeout(timer)
  setToast({ id: nextId++, message })
  timer = setTimeout(() => setToast(null), TOAST_DURATION_MS)
}

export function getToast(): Toast | null {
  return current
}

export function subscribeToast(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useToast(): Toast | null {
  return useSyncExternalStore(subscribeToast, getToast)
}
