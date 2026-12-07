import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from './client'
import { createBook, createProposal, getBook, getBookRating, setBookCover, type Book, type Proposal } from './books'

const fetchMock = vi.fn<typeof fetch>()

const book: Book = {
  id: '12',
  title: 'Rayuela',
  author: 'Julio Cortázar',
  cover_url: null,
  created_by: '3',
  created_at: '2026-11-26T18:00:00Z',
}

const proposal: Proposal = {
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

describe('createBook', () => {
  it('posts the title and author with the token', async () => {
    fetchMock.mockResolvedValue(json(201, book))

    await expect(createBook('t', { title: 'Rayuela', author: 'Julio Cortázar' })).resolves.toEqual(book)

    const { url, init, headers } = lastRequest()
    expect(url).toBe('http://api.test/v1/books')
    expect(init.method).toBe('POST')
    expect(init.body).toBe(JSON.stringify({ title: 'Rayuela', author: 'Julio Cortázar' }))
    expect(headers.get('Authorization')).toBe('Bearer t')
  })
})

describe('setBookCover', () => {
  it('puts the cover URL on the book', async () => {
    const withCover = { ...book, cover_url: 'https://covers.example.com/r.jpg' }
    fetchMock.mockResolvedValue(json(200, withCover))

    await expect(setBookCover('t', '12', { cover_url: 'https://covers.example.com/r.jpg' })).resolves.toEqual(withCover)

    const { url, init, headers } = lastRequest()
    expect(url).toBe('http://api.test/v1/books/12/cover')
    expect(init.method).toBe('PUT')
    expect(init.body).toBe(JSON.stringify({ cover_url: 'https://covers.example.com/r.jpg' }))
    expect(headers.get('Authorization')).toBe('Bearer t')
  })
})

describe('createProposal', () => {
  it('posts an empty body and reports a new proposal on 201', async () => {
    fetchMock.mockResolvedValue(json(201, proposal))

    await expect(createProposal('t', '12', {})).resolves.toEqual({ proposal, created: true })

    const { url, init, headers } = lastRequest()
    expect(url).toBe('http://api.test/v1/books/12/proposals')
    expect(init.method).toBe('POST')
    expect(init.body).toBe('{}')
    expect(headers.get('Authorization')).toBe('Bearer t')
  })

  it('reports an existing proposal on 200', async () => {
    fetchMock.mockResolvedValue(json(200, { ...proposal, vote_count: 3 }))

    await expect(createProposal('t', '12', {})).resolves.toMatchObject({ created: false })
  })
})

describe('getBook', () => {
  it('gets the book by an encoded id with the token', async () => {
    fetchMock.mockResolvedValue(json(200, book))

    await expect(getBook('t', '12/x')).resolves.toEqual(book)

    const { url, init, headers } = lastRequest()
    expect(url).toBe('http://api.test/v1/books/12%2Fx')
    expect(init.method).toBe('GET')
    expect(headers.get('Authorization')).toBe('Bearer t')
  })

  it('rejects with ApiError on 404', async () => {
    fetchMock.mockResolvedValue(json(404, { error: { code: 'not_found', message: 'book not found' } }))

    await expect(getBook('t', '99')).rejects.toBeInstanceOf(ApiError)
  })
})

describe('getBookRating', () => {
  it('gets the rating summary with its reviews', async () => {
    const summary = {
      book_id: '12',
      average: 7.5,
      count: 2,
      your_score: 8,
      reviews: [{ user_id: '1', display_name: 'Ana', score: 8, comment: null }],
    }
    fetchMock.mockResolvedValue(json(200, summary))

    await expect(getBookRating('t', '12')).resolves.toEqual(summary)

    const { url, headers } = lastRequest()
    expect(url).toBe('http://api.test/v1/books/12/rating')
    expect(headers.get('Authorization')).toBe('Bearer t')
  })
})
