import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from './client'
import { getProfile, type Profile } from './profiles'

const fetchMock = vi.fn<typeof fetch>()

const profile: Profile = {
  user_id: '7',
  display_name: 'Ana',
  meetings_attended: 3,
  books_rated: 5,
  total_xp: 34,
  level: 3,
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

describe('getProfile', () => {
  it('gets the profile by an encoded user id with the token', async () => {
    fetchMock.mockResolvedValue(json(200, profile))

    await expect(getProfile('t', '7 x')).resolves.toEqual(profile)

    const [url, init = {}] = fetchMock.mock.calls.at(-1) ?? []
    expect(String(url)).toBe('http://api.test/v1/users/7%20x/profile')
    expect(init.method).toBe('GET')
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer t')
  })

  it('rejects with ApiError on 404', async () => {
    fetchMock.mockResolvedValue(json(404, { error: { code: 'not_found', message: 'member not found' } }))

    const error = await getProfile('t', '999').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404, code: 'not_found' })
  })
})
