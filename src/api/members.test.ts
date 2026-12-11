import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from './client'
import { listAllMembers, listMembers, type Member } from './members'

const fetchMock = vi.fn<typeof fetch>()

const ana: Member = { id: '1', email: 'ana@example.com', display_name: 'Ana', is_admin: true, created_at: '2026-11-25T20:00:00Z' }
const bruno: Member = { ...ana, id: '2', email: 'bruno@example.com', display_name: 'Bruno', is_admin: false }

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function lastRequest(): { url: string; init: RequestInit; headers: Headers } {
  const [url, init = {}] = fetchMock.mock.calls.at(-1) ?? []
  return { url: String(url), init, headers: new Headers(init.headers) }
}

beforeEach(() => {
  vi.stubEnv('VITE_API_URL', 'http://api.test')
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('listMembers', () => {
  it('gets the first page with the token and no query', async () => {
    fetchMock.mockResolvedValue(json(200, { users: [ana], next_cursor: null }))

    await expect(listMembers('t')).resolves.toEqual({ users: [ana], next_cursor: null })

    const { url, init, headers } = lastRequest()
    expect(url).toBe('http://api.test/v1/users')
    expect(init.method).toBe('GET')
    expect(headers.get('Authorization')).toBe('Bearer t')
  })

  it('sends the limit and cursor', async () => {
    fetchMock.mockResolvedValue(json(200, { users: [], next_cursor: null }))

    await listMembers('t', { limit: 100, cursor: '57' })

    expect(lastRequest().url).toBe('http://api.test/v1/users?limit=100&cursor=57')
  })

  it('rejects with ApiError when the caller is not an admin', async () => {
    fetchMock.mockResolvedValue(json(403, { error: { code: 'forbidden', message: 'admins only' } }))

    const error = await listMembers('t').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 403, code: 'forbidden' })
  })
})

describe('listAllMembers', () => {
  it('makes one request of 100 when the first page is the last', async () => {
    fetchMock.mockResolvedValue(json(200, { users: [ana], next_cursor: null }))

    await expect(listAllMembers('t')).resolves.toEqual([ana])

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(lastRequest().url).toBe('http://api.test/v1/users?limit=100')
  })

  it('follows the cursor and joins the pages in order', async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, { users: [ana], next_cursor: '1' }))
      .mockResolvedValueOnce(json(200, { users: [bruno], next_cursor: null }))

    await expect(listAllMembers('t')).resolves.toEqual([ana, bruno])

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(lastRequest().url).toBe('http://api.test/v1/users?limit=100&cursor=1')
  })

  it('rejects with the ApiError of a failed later page', async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, { users: [ana], next_cursor: '1' }))
      .mockResolvedValueOnce(json(500, { error: { code: 'internal', message: 'boom' } }))

    const error = await listAllMembers('t').catch((e: unknown) => e)

    expect(error).toMatchObject({ status: 500, code: 'internal' })
  })
})
