import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getCurrentMember, logIn, logOut, signUp } from './accounts'

const fetchMock = vi.fn<typeof fetch>()

const user = { id: '1', email: 'ana@example.com', display_name: 'Ana', is_admin: false, created_at: '2026-11-25T20:00:00Z' }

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

describe('account calls', () => {
  it('signs up with a JSON body and no token', async () => {
    fetchMock.mockResolvedValue(json(201, { token: 't', user }))
    const body = { email: 'ana@example.com', password: 'pw', display_name: 'Ana' }

    await expect(signUp(body)).resolves.toEqual({ token: 't', user })

    const { url, init, headers } = lastRequest()
    expect(url).toBe('http://api.test/v1/users')
    expect(init.method).toBe('POST')
    expect(init.body).toBe(JSON.stringify(body))
    expect(headers.has('Authorization')).toBe(false)
  })

  it('logs in with a JSON body and no token', async () => {
    fetchMock.mockResolvedValue(json(201, { token: 't', user }))
    const body = { email: 'ana@example.com', password: 'pw' }

    await expect(logIn(body)).resolves.toEqual({ token: 't', user })

    const { url, init, headers } = lastRequest()
    expect(url).toBe('http://api.test/v1/sessions')
    expect(init.method).toBe('POST')
    expect(init.body).toBe(JSON.stringify(body))
    expect(headers.has('Authorization')).toBe(false)
  })

  it('logs out the current session with its token', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await expect(logOut('tok-1')).resolves.toBeUndefined()

    const { url, init, headers } = lastRequest()
    expect(url).toBe('http://api.test/v1/sessions/current')
    expect(init.method).toBe('DELETE')
    expect(init.body).toBeUndefined()
    expect(headers.get('Authorization')).toBe('Bearer tok-1')
  })

  it('reads the current member with its token', async () => {
    fetchMock.mockResolvedValue(json(200, user))

    await expect(getCurrentMember('tok-1')).resolves.toEqual(user)

    const { url, init, headers } = lastRequest()
    expect(url).toBe('http://api.test/v1/users/me')
    expect(init.method).toBe('GET')
    expect(headers.get('Authorization')).toBe('Bearer tok-1')
  })
})
