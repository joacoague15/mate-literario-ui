import { useSyncExternalStore } from 'react'
import type { components } from '@/api/schema'

type User = components['schemas']['User']

export interface StoredSession {
  token: string
  user: Pick<User, 'id' | 'display_name' | 'is_admin'>
}

export const SESSION_STORAGE_KEY = 'mate-literario:session'

/** Returns the stored session, or null for anything missing or malformed. */
export function parseStoredSession(raw: string | null): StoredSession | null {
  if (raw === null) return null
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return null
  }
  if (typeof value !== 'object' || value === null) return null
  if (!('token' in value) || typeof value.token !== 'string' || value.token === '') return null
  if (!('user' in value) || typeof value.user !== 'object' || value.user === null) return null
  const user = value.user
  if (
    !('id' in user) ||
    typeof user.id !== 'string' ||
    !('display_name' in user) ||
    typeof user.display_name !== 'string' ||
    !('is_admin' in user) ||
    typeof user.is_admin !== 'boolean'
  ) {
    return null
  }
  return { token: value.token, user: { id: user.id, display_name: user.display_name, is_admin: user.is_admin } }
}

const listeners = new Set<() => void>()
let current: StoredSession | null = loadSession()

// Storage can be missing or throw (blocked storage); the session then lives in memory only.
function loadSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY)
    const session = parseStoredSession(raw)
    if (raw !== null && session === null) {
      localStorage.removeItem(SESSION_STORAGE_KEY)
    }
    return session
  } catch {
    return null
  }
}

function writeStorage(session: StoredSession | null): void {
  try {
    if (session === null) {
      localStorage.removeItem(SESSION_STORAGE_KEY)
    } else {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
    }
  } catch {
    // Kept in memory only.
  }
}

function setSession(session: StoredSession | null): void {
  current = session
  writeStorage(session)
  for (const listener of listeners) listener()
}

export function getSession(): StoredSession | null {
  return current
}

export function saveSession(session: StoredSession): void {
  setSession(session)
}

export function clearSession(): void {
  setSession(null)
}

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useSession(): StoredSession | null {
  return useSyncExternalStore(subscribeSession, getSession)
}
