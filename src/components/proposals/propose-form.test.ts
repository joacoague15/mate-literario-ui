import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/client'
import { isHttpsUrl, proposeBook, proposeErrorMessage, proposeFormErrors, proposeSuccessMessage } from './propose-form'

const filled = { title: 'Rayuela', author: 'Julio Cortázar', coverUrl: '' }

describe('proposeFormErrors', () => {
  it('accepts a name and an author', () => {
    expect(proposeFormErrors(filled, { withCover: false })).toEqual({})
  })

  it('asks for an empty or whitespace-only name and author', () => {
    expect(proposeFormErrors({ title: '', author: '   ', coverUrl: '' }, { withCover: false })).toEqual({
      title: 'Escribí el nombre del libro',
      author: 'Escribí el autor o la autora',
    })
  })

  it('ignores the cover without withCover', () => {
    expect(proposeFormErrors({ ...filled, coverUrl: 'not a url' }, { withCover: false })).toEqual({})
  })

  it('accepts a blank cover', () => {
    expect(proposeFormErrors({ ...filled, coverUrl: '  ' }, { withCover: true })).toEqual({})
  })

  it.each(['not a url', 'http://covers.example.com/r.jpg', '/covers/r.jpg'])('rejects the cover %j', (coverUrl) => {
    expect(proposeFormErrors({ ...filled, coverUrl }, { withCover: true })).toEqual({
      coverUrl: 'La tapa tiene que ser una dirección que empiece con https://',
    })
  })

  it('accepts an https cover', () => {
    expect(proposeFormErrors({ ...filled, coverUrl: 'https://covers.example.com/r.jpg' }, { withCover: true })).toEqual({})
  })
})

describe('isHttpsUrl', () => {
  it('ignores surrounding spaces', () => {
    expect(isHttpsUrl('  https://covers.example.com/r.jpg  ')).toBe(true)
  })

  it.each(['https://', 'covers/r.jpg', 'ftp://covers.example.com/r.jpg', ''])('rejects %j', (text) => {
    expect(isHttpsUrl(text)).toBe(false)
  })
})

describe('proposeErrorMessage', () => {
  it('names the form rules on a 422', () => {
    expect(proposeErrorMessage(new ApiError(422, 'validation_failed', 'title too long', null))).toBe(
      'Revisá los datos: el nombre y el autor/a pueden tener hasta 200 caracteres, y la tapa tiene que ser una dirección https.',
    )
  })

  it('uses the shared message for a network failure', () => {
    expect(proposeErrorMessage(new ApiError(0, 'network_error', 'offline', null))).toBe(
      'No pudimos conectar con el servidor. Revisá tu conexión y probá de nuevo.',
    )
  })

  it('adds the request id to an unexpected failure', () => {
    expect(proposeErrorMessage(new ApiError(500, 'internal', 'boom', 'r1'))).toBe(
      'Algo salió mal. Probá de nuevo en un rato. Referencia: r1',
    )
  })
})

describe('proposeSuccessMessage', () => {
  it('celebrates a new proposal', () => {
    expect(proposeSuccessMessage({ title: 'Rayuela', created: true })).toBe('Propusiste «Rayuela». Sumaste 2 pt.')
  })

  it('explains an existing proposal', () => {
    expect(proposeSuccessMessage({ title: 'Rayuela', created: false })).toBe('«Rayuela» ya estaba propuesto. Sumamos tu voto.')
  })
})

describe('proposeBook', () => {
  const fetchMock = vi.fn<typeof fetch>()
  const book = { id: '12', title: 'Rayuela', author: 'Julio Cortázar', cover_url: null, created_by: '3', created_at: '2026-11-26T18:00:00Z' }
  const proposal = {
    id: '5',
    book_id: '12',
    proposed_by: '3',
    proposed_by_display_name: 'Ana',
    status: 'reading_proposal',
    pitch: null,
    created_at: '2026-11-26T18:00:00Z',
    vote_count: 1,
    voted: true,
  }

  function json(status: number, body: unknown): Response {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
  }

  function requests(): string[] {
    return fetchMock.mock.calls.map(([url, init]) => `${init?.method ?? 'GET'} ${String(url)}`)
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

  it('adds the book, sets the trimmed cover, then proposes it', async () => {
    fetchMock
      .mockResolvedValueOnce(json(201, book))
      .mockResolvedValueOnce(json(200, { ...book, cover_url: 'https://c.example.com/r.jpg' }))
      .mockResolvedValueOnce(json(201, proposal))

    await expect(
      proposeBook('t', { ...filled, coverUrl: '  https://c.example.com/r.jpg ' }, { withCover: true }),
    ).resolves.toEqual({ title: 'Rayuela', created: true })

    expect(requests()).toEqual([
      'POST http://api.test/v1/books',
      'PUT http://api.test/v1/books/12/cover',
      'POST http://api.test/v1/books/12/proposals',
    ])
    expect(fetchMock.mock.calls[1][1]?.body).toBe(JSON.stringify({ cover_url: 'https://c.example.com/r.jpg' }))
  })

  it('skips the cover for a member', async () => {
    fetchMock.mockResolvedValueOnce(json(200, book)).mockResolvedValueOnce(json(200, proposal))

    await expect(
      proposeBook('t', { ...filled, coverUrl: 'https://c.example.com/r.jpg' }, { withCover: false }),
    ).resolves.toEqual({ title: 'Rayuela', created: false })

    expect(requests()).toEqual(['POST http://api.test/v1/books', 'POST http://api.test/v1/books/12/proposals'])
  })

  it('skips a blank cover for an admin', async () => {
    fetchMock.mockResolvedValueOnce(json(201, book)).mockResolvedValueOnce(json(201, proposal))

    await proposeBook('t', { ...filled, coverUrl: '   ' }, { withCover: true })

    expect(requests()).toEqual(['POST http://api.test/v1/books', 'POST http://api.test/v1/books/12/proposals'])
  })

  it('returns the title as the API spelled it', async () => {
    fetchMock.mockResolvedValueOnce(json(200, book)).mockResolvedValueOnce(json(201, proposal))

    await expect(proposeBook('t', { ...filled, title: 'rayuela' }, { withCover: false })).resolves.toMatchObject({
      title: 'Rayuela',
    })
  })

  it('stops at the first failure', async () => {
    fetchMock
      .mockResolvedValueOnce(json(201, book))
      .mockResolvedValueOnce(json(403, { error: { code: 'forbidden', message: 'admins only' } }))

    await expect(
      proposeBook('t', { ...filled, coverUrl: 'https://c.example.com/r.jpg' }, { withCover: true }),
    ).rejects.toMatchObject({ code: 'forbidden' })

    expect(requests()).toEqual(['POST http://api.test/v1/books', 'PUT http://api.test/v1/books/12/cover'])
  })
})
