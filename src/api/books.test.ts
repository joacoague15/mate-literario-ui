import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from './client'
import {
  createBook,
  createComment,
  createProposal,
  getBook,
  getBookRating,
  rateBook,
  setBookCover,
  type Book,
  type Comment,
  type Proposal,
} from './books'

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
  picked_by: null,
  picked_at: null,
  starts_on: null,
  ends_on: null,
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

  it('treats a summary without reviews (older API) as no reviews', async () => {
    const summary = { book_id: '12', average: 7.5, count: 2, your_score: null }
    fetchMock.mockResolvedValue(json(200, summary))

    await expect(getBookRating('t', '12')).resolves.toEqual({ ...summary, reviews: [] })
  })
})

const comment: Comment = {
  id: '41',
  book_id: '12',
  user_id: '3',
  author_display_name: 'Ana',
  body: 'Gran final.',
  created_at: '2026-12-07T21:33:07Z',
  edited_at: null,
}

describe('rateBook', () => {
  it('puts the score on an encoded book id and returns the summary', async () => {
    const summary = {
      book_id: '12',
      average: 9,
      count: 1,
      your_score: 9,
      reviews: [{ user_id: '3', display_name: 'Ana', score: 9, comment: null }],
    }
    fetchMock.mockResolvedValue(json(200, summary))

    await expect(rateBook('t', '12/x', { score: 9 })).resolves.toEqual(summary)

    const { url, init, headers } = lastRequest()
    expect(url).toBe('http://api.test/v1/books/12%2Fx/rating')
    expect(init.method).toBe('PUT')
    expect(init.body).toBe(JSON.stringify({ score: 9 }))
    expect(headers.get('Authorization')).toBe('Bearer t')
  })
})

describe('createComment', () => {
  it('posts the body on an encoded book id and returns the comment', async () => {
    fetchMock.mockResolvedValue(json(201, comment))

    await expect(createComment('t', '12/x', { body: 'Gran final.' })).resolves.toEqual(comment)

    const { url, init, headers } = lastRequest()
    expect(url).toBe('http://api.test/v1/books/12%2Fx/comments')
    expect(init.method).toBe('POST')
    expect(init.body).toBe(JSON.stringify({ body: 'Gran final.' }))
    expect(headers.get('Authorization')).toBe('Bearer t')
  })

  it('rejects with already_commented on 409', async () => {
    fetchMock.mockResolvedValue(json(409, { error: { code: 'already_commented', message: 'already commented' } }))

    const result = createComment('t', '12', { body: 'Otra.' })
    await expect(result).rejects.toBeInstanceOf(ApiError)
    await expect(result).rejects.toMatchObject({ status: 409, code: 'already_commented' })
  })
})
