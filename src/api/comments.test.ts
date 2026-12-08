import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { updateComment, type Comment } from './comments'

const fetchMock = vi.fn<typeof fetch>()

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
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

describe('updateComment', () => {
  it('puts the body on an encoded comment id and returns the comment', async () => {
    const comment: Comment = {
      id: '41',
      book_id: '12',
      user_id: '3',
      author_display_name: 'Ana',
      body: 'Mejor de lo que pensaba.',
      created_at: '2026-12-07T21:33:07Z',
      edited_at: '2026-12-07T22:00:00Z',
    }
    fetchMock.mockResolvedValue(json(200, comment))

    await expect(updateComment('t', '41/x', { body: 'Mejor de lo que pensaba.' })).resolves.toEqual(comment)

    const [url, init = {}] = fetchMock.mock.calls.at(-1) ?? []
    expect(String(url)).toBe('http://api.test/v1/comments/41%2Fx')
    expect(init.method).toBe('PUT')
    expect(init.body).toBe(JSON.stringify({ body: 'Mejor de lo que pensaba.' }))
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer t')
  })
})
