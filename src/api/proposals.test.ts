import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from './client'
import { getProposal, type Proposal } from './proposals'

const fetchMock = vi.fn<typeof fetch>()

const proposal: Proposal = {
  id: '5',
  book_id: '12',
  proposed_by: '3',
  proposed_by_display_name: 'Ana',
  status: 'reading_proposal',
  pitch: null,
  created_at: '2026-11-26T18:00:00Z',
  vote_count: 2,
  voted: false,
  picked_by: null,
  picked_at: null,
  starts_on: null,
  ends_on: null,
}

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

describe('getProposal', () => {
  it('gets the proposal by an encoded id with the token', async () => {
    fetchMock.mockResolvedValue(json(200, proposal))

    await expect(getProposal('t', '5 x')).resolves.toEqual(proposal)

    const [url, init = {}] = fetchMock.mock.calls.at(-1) ?? []
    expect(String(url)).toBe('http://api.test/v1/proposals/5%20x')
    expect(init.method).toBe('GET')
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer t')
  })

  it('rejects with ApiError on 404', async () => {
    fetchMock.mockResolvedValue(json(404, { error: { code: 'not_found', message: 'proposal not found' } }))

    const error = await getProposal('t', '999').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404, code: 'not_found' })
  })
})
