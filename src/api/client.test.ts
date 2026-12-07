import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiFetch, apiFetchWithStatus } from './client'

const fetchMock = vi.fn<typeof fetch>()

function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })
}

function lastRequest(): { url: string; init: RequestInit; headers: Headers } {
  const [url, init = {}] = fetchMock.mock.calls.at(-1) ?? []
  return { url: String(url), init, headers: new Headers(init.headers) }
}

async function rejection(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise
  } catch (error) {
    return error
  }
  throw new Error('expected the promise to reject')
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

describe('apiFetch requests', () => {
  it('sends a plain GET to the base URL plus the path', async () => {
    fetchMock.mockResolvedValue(json(200, { status: 'ok' }))

    await expect(apiFetch('/healthz')).resolves.toEqual({ status: 'ok' })

    const { url, init, headers } = lastRequest()
    expect(url).toBe('http://api.test/healthz')
    expect(init.method).toBe('GET')
    expect(init.credentials).toBeUndefined()
    expect(headers.has('Authorization')).toBe(false)
    expect(headers.has('Content-Type')).toBe(false)
  })

  it('sends the token as a bearer Authorization header', async () => {
    fetchMock.mockResolvedValue(json(200, {}))

    await apiFetch('/v1/users/me', { token: 'abc' })

    expect(lastRequest().headers.get('Authorization')).toBe('Bearer abc')
  })

  it('sends a JSON body with its Content-Type', async () => {
    fetchMock.mockResolvedValue(json(201, { id: '1' }))

    await apiFetch('/v1/books', { method: 'POST', body: { title: 'X' } })

    const { init, headers } = lastRequest()
    expect(init.method).toBe('POST')
    expect(headers.get('Content-Type')).toBe('application/json')
    expect(init.body).toBe('{"title":"X"}')
  })

  it('resolves a 204 to undefined', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await expect(apiFetch('/v1/sessions/current', { method: 'DELETE' })).resolves.toBeUndefined()
  })
})

describe('apiFetch errors', () => {
  it('turns the API error shape into an ApiError with the request id', async () => {
    fetchMock.mockResolvedValue(
      json(401, { error: { code: 'unauthenticated', message: 'missing or invalid token' } }, { 'X-Request-Id': 'req-1' }),
    )

    const error = await rejection(apiFetch('/v1/users/me'))

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      name: 'ApiError',
      status: 401,
      code: 'unauthenticated',
      message: 'missing or invalid token',
      requestId: 'req-1',
    })
  })

  it('uses a null request id when the header is absent', async () => {
    fetchMock.mockResolvedValue(json(404, { error: { code: 'not_found', message: 'book not found' } }))

    await expect(apiFetch('/v1/books/9')).rejects.toMatchObject({ code: 'not_found', requestId: null })
  })

  it('reports a non-JSON error body as invalid_response', async () => {
    fetchMock.mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 }))

    await expect(apiFetch('/healthz')).rejects.toMatchObject({ status: 502, code: 'invalid_response' })
  })

  it('reports an error body of the wrong shape as invalid_response', async () => {
    fetchMock.mockResolvedValue(json(500, { oops: true }))

    await expect(apiFetch('/healthz')).rejects.toMatchObject({ status: 500, code: 'invalid_response' })
  })

  it('reports a non-JSON success body as invalid_response', async () => {
    fetchMock.mockResolvedValue(new Response('not json', { status: 200 }))

    await expect(apiFetch('/healthz')).rejects.toMatchObject({ status: 200, code: 'invalid_response' })
  })

  it('reports a rejected fetch as network_error with status 0', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const error = await rejection(apiFetch('/healthz'))

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 0, code: 'network_error', message: 'Failed to fetch', requestId: null })
  })

  it('rethrows an abort unchanged', async () => {
    const abort = new DOMException('The operation was aborted.', 'AbortError')
    fetchMock.mockRejectedValue(abort)

    const error = await rejection(apiFetch('/healthz'))

    expect(error).toBe(abort)
    expect(error).not.toBeInstanceOf(ApiError)
  })

  it('lets a missing base URL fail as a config error, not an ApiError', async () => {
    vi.stubEnv('VITE_API_URL', '')

    const error = await rejection(apiFetch('/healthz'))

    expect(error).not.toBeInstanceOf(ApiError)
    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toMatch(/VITE_API_URL/)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('apiFetchWithStatus', () => {
  it('returns the body with a 201 status', async () => {
    fetchMock.mockResolvedValue(json(201, { id: '1' }))

    await expect(apiFetchWithStatus('/v1/things', { method: 'POST' })).resolves.toEqual({ status: 201, data: { id: '1' } })
  })

  it('returns the body with a 200 status', async () => {
    fetchMock.mockResolvedValue(json(200, { id: '1' }))

    await expect(apiFetchWithStatus('/v1/things', { method: 'POST' })).resolves.toEqual({ status: 200, data: { id: '1' } })
  })

  it('throws the same ApiError as apiFetch on an error body', async () => {
    fetchMock.mockResolvedValue(json(404, { error: { code: 'not_found', message: 'book not found' } }, { 'X-Request-Id': 'r1' }))

    const error = await rejection(apiFetchWithStatus('/v1/books/9/proposals', { method: 'POST' }))

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404, code: 'not_found', requestId: 'r1' })
  })
})
