import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from './client'
import { listLibrary, listWholeShelf, nextLibraryCursor, type LibraryPage } from './library'

const fetchMock = vi.fn<typeof fetch>()

const page: LibraryPage = {
  entries: [
    {
      book: { id: '12', title: 'Rayuela', author: 'Julio Cortázar', cover_url: null, created_by: '3', created_at: '2026-11-26T18:00:00Z' },
      proposal: {
        id: '5',
        book_id: '12',
        proposed_by: '3',
        proposed_by_display_name: 'Ana',
        status: 'reading_proposal',
        pitch: null,
        created_at: '2026-11-26T18:00:00Z',
        vote_count: 2,
        voted: true,
        picked_by: null,
        picked_at: null,
        starts_on: null,
        ends_on: null,
      },
    },
  ],
  next_cursor: '5',
}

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

describe('listLibrary', () => {
  it('requests the first page with the token and no cursor', async () => {
    fetchMock.mockResolvedValue(json(200, page))

    await expect(listLibrary('t', { status: 'reading_proposal', limit: 20 })).resolves.toEqual(page)

    const { url, init, headers } = lastRequest()
    expect(url).toBe('http://api.test/v1/library?status=reading_proposal&limit=20')
    expect(init.method).toBe('GET')
    expect(headers.get('Authorization')).toBe('Bearer t')
  })

  it('sends the cursor for a later page', async () => {
    fetchMock.mockResolvedValue(json(200, { entries: [], next_cursor: null }))

    await listLibrary('t', { status: 'reading_proposal', limit: 20, cursor: '5' })

    expect(lastRequest().url).toBe('http://api.test/v1/library?status=reading_proposal&limit=20&cursor=5')
  })

  it('sends only the status when limit and cursor are absent', async () => {
    fetchMock.mockResolvedValue(json(200, { entries: [], next_cursor: null }))

    await listLibrary('t', { status: 'already_read' })

    expect(lastRequest().url).toBe('http://api.test/v1/library?status=already_read')
  })

  it('rejects with ApiError on an error body', async () => {
    fetchMock.mockResolvedValue(json(401, { error: { code: 'unauthenticated', message: 'no' } }))

    const error = await listLibrary('t', { status: 'reading_proposal' }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 401, code: 'unauthenticated' })
  })
})

describe('listWholeShelf', () => {
  const [entry] = page.entries
  const second = { ...entry, proposal: { ...entry.proposal, id: '4' } }

  it('makes one request of 100 when the first page is the last', async () => {
    fetchMock.mockResolvedValue(json(200, { entries: [entry], next_cursor: null }))

    await expect(listWholeShelf('t', 'already_read')).resolves.toEqual([entry])

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(lastRequest().url).toBe('http://api.test/v1/library?status=already_read&limit=100')
    expect(lastRequest().headers.get('Authorization')).toBe('Bearer t')
  })

  it('follows the cursor and joins the pages in order', async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, { entries: [entry], next_cursor: '5' }))
      .mockResolvedValueOnce(json(200, { entries: [second], next_cursor: null }))

    await expect(listWholeShelf('t', 'already_read')).resolves.toEqual([entry, second])

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(lastRequest().url).toBe('http://api.test/v1/library?status=already_read&limit=100&cursor=5')
  })

  it('rejects with the ApiError of a failed later page', async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, { entries: [entry], next_cursor: '5' }))
      .mockResolvedValueOnce(json(500, { error: { code: 'internal', message: 'boom' } }))

    const error = await listWholeShelf('t', 'already_read').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 500, code: 'internal' })
  })
})

describe('nextLibraryCursor', () => {
  it('returns the cursor while there are more pages', () => {
    expect(nextLibraryCursor(page)).toBe('5')
  })

  it('returns undefined on the last page', () => {
    expect(nextLibraryCursor({ entries: [], next_cursor: null })).toBeUndefined()
  })
})
