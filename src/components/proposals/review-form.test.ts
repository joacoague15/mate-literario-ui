import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/client'
import { canReview, myReview, reviewErrorMessage, reviewFormErrors, reviewSuccessMessage, saveReview } from './review-form'

const comment = { id: '41', body: 'Gran final.', created_at: '2026-12-07T21:33:07Z', edited_at: null }

describe('myReview', () => {
  const other = { user_id: '1', display_name: 'Beto', score: 6, comment: null }

  it('returns null without an entry for me', () => {
    expect(myReview({ reviews: [other] }, '3')).toBeNull()
    expect(myReview({ reviews: [other] }, undefined)).toBeNull()
  })

  it('reads a score without a comment', () => {
    expect(myReview({ reviews: [other, { user_id: '3', display_name: 'Ana', score: 7, comment: null }] }, '3')).toEqual({
      score: 7,
      commentId: null,
      body: '',
    })
  })

  it('reads a comment without a score', () => {
    expect(myReview({ reviews: [{ user_id: '3', display_name: 'Ana', score: null, comment }] }, '3')).toEqual({
      score: null,
      commentId: '41',
      body: 'Gran final.',
    })
  })

  it('reads both', () => {
    expect(myReview({ reviews: [{ user_id: '3', display_name: 'Ana', score: 9, comment }] }, '3')).toEqual({
      score: 9,
      commentId: '41',
      body: 'Gran final.',
    })
  })
})

describe('reviewFormErrors', () => {
  it('accepts a score with or without text', () => {
    expect(reviewFormErrors({ score: 7, text: '' }, { hasComment: false })).toEqual({})
    expect(reviewFormErrors({ score: 7, text: 'Lindo.' }, { hasComment: true })).toEqual({})
  })

  it('asks for a score', () => {
    expect(reviewFormErrors({ score: null, text: '' }, { hasComment: false })).toEqual({
      score: 'Elegí cuántas estrellas le das',
    })
  })

  it.each(['', '   \n '])('rejects the text %j only when I already have a comment', (text) => {
    expect(reviewFormErrors({ score: 7, text }, { hasComment: true })).toEqual({ text: 'Tu review no puede quedar vacía' })
    expect(reviewFormErrors({ score: 7, text }, { hasComment: false })).toEqual({})
  })
})

describe('canReview', () => {
  it('allows reviewing a book the club is reading or has read', () => {
    expect(canReview('currently_reading')).toBe(true)
    expect(canReview('already_read')).toBe(true)
  })

  it('does not allow reviewing a book that is only proposed', () => {
    expect(canReview('reading_proposal')).toBe(false)
  })
})

describe('reviewErrorMessage', () => {
  it('names the length rule on a 422', () => {
    expect(reviewErrorMessage(new ApiError(422, 'validation_failed', 'too long', null))).toBe(
      'Revisá los datos: la review puede tener hasta 5000 caracteres.',
    )
  })

  it('uses the shared message for already_commented', () => {
    expect(reviewErrorMessage(new ApiError(409, 'already_commented', 'dup', 'r1'))).toBe(
      'Ya dejaste una review de este libro. Recargá la pantalla para editarla.',
    )
  })

  it('explains book_not_read without a reference', () => {
    expect(reviewErrorMessage(new ApiError(409, 'book_not_read', 'not read', 'r2'))).toBe(
      'Vas a poder dejar tu review cuando el club lea este libro.',
    )
  })

  it('uses the shared message for a network failure', () => {
    expect(reviewErrorMessage(new ApiError(0, 'network_error', 'offline', null))).toBe(
      'No pudimos conectar con el servidor. Revisá tu conexión y probá de nuevo.',
    )
  })

  it('adds the request id to an unknown code', () => {
    expect(reviewErrorMessage(new ApiError(500, 'brand_new_code', 'boom', 'r9'))).toBe(
      'Algo salió mal. Probá de nuevo en un rato. Referencia: r9',
    )
  })
})

describe('reviewSuccessMessage', () => {
  it('tells a first review from an edit', () => {
    expect(reviewSuccessMessage(true)).toBe('Guardamos tu review.')
    expect(reviewSuccessMessage(false)).toBe('Actualizamos tu review.')
  })
})

describe('saveReview', () => {
  const fetchMock = vi.fn<typeof fetch>()
  const summary = { book_id: '12', average: 9, count: 1, your_score: 9, reviews: [] }
  const savedComment = { ...comment, book_id: '12', user_id: '3', author_display_name: 'Ana' }

  function json(status: number, body: unknown): Response {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
  }

  function requests(): string[] {
    return fetchMock.mock.calls.map(([url, init]) => `${init?.method} ${String(url)} ${String(init?.body)}`)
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

  it('rates, then creates the trimmed comment, for a first review', async () => {
    fetchMock.mockResolvedValueOnce(json(200, summary)).mockResolvedValueOnce(json(201, savedComment))

    await expect(saveReview('t', { bookId: '12', score: 9, text: '  Gran final.\n', existing: null })).resolves.toEqual({
      firstReview: true,
    })

    expect(requests()).toEqual([
      'PUT http://api.test/v1/books/12/rating {"score":9}',
      'POST http://api.test/v1/books/12/comments {"body":"Gran final."}',
    ])
  })

  it('only rates when the text is blank and I have no comment', async () => {
    fetchMock.mockResolvedValueOnce(json(200, summary))

    await expect(
      saveReview('t', { bookId: '12', score: 4, text: '   ', existing: { score: 6, commentId: null, body: '' } }),
    ).resolves.toEqual({ firstReview: false })

    expect(requests()).toEqual(['PUT http://api.test/v1/books/12/rating {"score":4}'])
  })

  it('rates, then updates my comment when the text changed', async () => {
    fetchMock.mockResolvedValueOnce(json(200, summary)).mockResolvedValueOnce(json(200, savedComment))

    await expect(
      saveReview('t', { bookId: '12', score: 8, text: 'Muy bueno.', existing: { score: null, commentId: '41', body: 'Gran final.' } }),
    ).resolves.toEqual({ firstReview: false })

    expect(requests()).toEqual([
      'PUT http://api.test/v1/books/12/rating {"score":8}',
      'PUT http://api.test/v1/comments/41 {"body":"Muy bueno."}',
    ])
  })

  it('only rates when the text is unchanged after trimming', async () => {
    fetchMock.mockResolvedValueOnce(json(200, summary))

    await saveReview('t', { bookId: '12', score: 8, text: ' Gran final. ', existing: { score: 6, commentId: '41', body: 'Gran final.' } })

    expect(requests()).toEqual(['PUT http://api.test/v1/books/12/rating {"score":8}'])
  })

  it('stops after a failed rating without touching comments', async () => {
    fetchMock.mockResolvedValueOnce(json(404, { error: { code: 'not_found', message: 'book not found' } }))

    await expect(saveReview('t', { bookId: '12', score: 8, text: 'Hola', existing: null })).rejects.toMatchObject({
      code: 'not_found',
    })

    expect(requests()).toEqual(['PUT http://api.test/v1/books/12/rating {"score":8}'])
  })
})
