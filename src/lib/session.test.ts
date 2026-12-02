import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseStoredSession, SESSION_STORAGE_KEY, type StoredSession } from './session'

const ana: StoredSession = { token: 'tok-1', user: { id: '1', display_name: 'Ana', is_admin: false } }

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const items = new Map(Object.entries(initial))
  return {
    get length() {
      return items.size
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => {
      items.delete(key)
    },
    setItem: (key, value) => {
      items.set(key, String(value))
    },
  }
}

function throwingStorage(): Storage {
  const fail = () => {
    throw new Error('storage blocked')
  }
  return { length: 0, clear: fail, getItem: fail, key: fail, removeItem: fail, setItem: fail }
}

async function loadModule(storage: Storage) {
  vi.stubGlobal('localStorage', storage)
  vi.resetModules()
  return import('./session')
}

describe('parseStoredSession', () => {
  it('accepts a valid session and keeps only the stored fields', () => {
    const raw = JSON.stringify({ ...ana, user: { ...ana.user, email: 'ana@example.com' }, extra: 1 })
    expect(parseStoredSession(raw)).toEqual(ana)
  })

  it.each([
    ['nothing stored', null],
    ['non-JSON', '{not json'],
    ['a JSON non-object', '"tok-1"'],
    ['JSON null', 'null'],
    ['a missing user', JSON.stringify({ token: 'tok-1' })],
    ['an empty token', JSON.stringify({ ...ana, token: '' })],
    ['a numeric token', JSON.stringify({ ...ana, token: 5 })],
    ['a numeric id', JSON.stringify({ ...ana, user: { ...ana.user, id: 1 } })],
    ['a missing display name', JSON.stringify({ ...ana, user: { id: '1', is_admin: false } })],
    ['a string admin flag', JSON.stringify({ ...ana, user: { ...ana.user, is_admin: 'false' } })],
  ])('rejects %s', (_label, raw) => {
    expect(parseStoredSession(raw)).toBeNull()
  })
})

describe('session store', () => {
  let storage: Storage

  beforeEach(() => {
    storage = memoryStorage()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('loads a stored session on start', async () => {
    storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(ana))
    const session = await loadModule(storage)

    expect(session.getSession()).toEqual(ana)
  })

  it('loads a malformed stored value as no session and removes it', async () => {
    storage.setItem(SESSION_STORAGE_KEY, '{broken')
    const session = await loadModule(storage)

    expect(session.getSession()).toBeNull()
    expect(storage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('saves the session to storage and notifies subscribers', async () => {
    const session = await loadModule(storage)
    const listener = vi.fn()
    session.subscribeSession(listener)

    session.saveSession(ana)

    expect(session.getSession()).toEqual(ana)
    expect(JSON.parse(storage.getItem(SESSION_STORAGE_KEY) ?? 'null')).toEqual(ana)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('clears the session from storage and notifies subscribers', async () => {
    storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(ana))
    const session = await loadModule(storage)
    const listener = vi.fn()
    session.subscribeSession(listener)

    session.clearSession()

    expect(session.getSession()).toBeNull()
    expect(storage.getItem(SESSION_STORAGE_KEY)).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('stops notifying after unsubscribe', async () => {
    const session = await loadModule(storage)
    const listener = vi.fn()
    const unsubscribe = session.subscribeSession(listener)

    unsubscribe()
    session.saveSession(ana)

    expect(listener).not.toHaveBeenCalled()
  })

  it('keeps the session in memory when storage throws', async () => {
    const session = await loadModule(throwingStorage())

    expect(session.getSession()).toBeNull()
    expect(() => session.saveSession(ana)).not.toThrow()
    expect(session.getSession()).toEqual(ana)
    expect(() => session.clearSession()).not.toThrow()
    expect(session.getSession()).toBeNull()
  })
})
