import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { confirmAttendance, listAttendances, unconfirmAttendance, type Attendance } from './attendances'
import { ApiError } from './client'

const fetchMock = vi.fn<typeof fetch>()

const attendance: Attendance = {
  id: '42',
  proposal_id: '5',
  user_id: '7',
  user_display_name: 'Ana',
  confirmed_by: '1',
  confirmed_at: '2026-12-10T23:30:00Z',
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

describe('listAttendances', () => {
  it('gets the attendances of an encoded proposal id with the token', async () => {
    fetchMock.mockResolvedValue(json(200, { attendances: [attendance] }))

    await expect(listAttendances('t', '5 x')).resolves.toEqual({ attendances: [attendance] })

    const { url, init, headers } = lastRequest()
    expect(url).toBe('http://api.test/v1/proposals/5%20x/attendances')
    expect(init.method).toBe('GET')
    expect(headers.get('Authorization')).toBe('Bearer t')
  })

  it('rejects with ApiError when the proposal is missing', async () => {
    fetchMock.mockResolvedValue(json(404, { error: { code: 'not_found', message: 'proposal not found' } }))

    const error = await listAttendances('t', '999').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404, code: 'not_found' })
  })
})

describe('confirmAttendance', () => {
  it('puts the encoded proposal and member ids with the token and no body', async () => {
    fetchMock.mockResolvedValue(json(200, attendance))

    await expect(confirmAttendance('t', '5', '7/8')).resolves.toEqual(attendance)

    const { url, init, headers } = lastRequest()
    expect(url).toBe('http://api.test/v1/proposals/5/attendances/7%2F8')
    expect(init.method).toBe('PUT')
    expect(init.body).toBeUndefined()
    expect(headers.get('Authorization')).toBe('Bearer t')
  })

  it('rejects with the proposal_not_picked code', async () => {
    fetchMock.mockResolvedValue(json(409, { error: { code: 'proposal_not_picked', message: 'not picked' } }))

    const error = await confirmAttendance('t', '5', '7').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, code: 'proposal_not_picked' })
  })
})

describe('unconfirmAttendance', () => {
  it('deletes the attendance and resolves on 204', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await expect(unconfirmAttendance('t', '5', '7')).resolves.toBeUndefined()

    const { url, init, headers } = lastRequest()
    expect(url).toBe('http://api.test/v1/proposals/5/attendances/7')
    expect(init.method).toBe('DELETE')
    expect(headers.get('Authorization')).toBe('Bearer t')
  })

  it('rejects with ApiError when the caller is not an admin', async () => {
    fetchMock.mockResolvedValue(json(403, { error: { code: 'forbidden', message: 'admins only' } }))

    const error = await unconfirmAttendance('t', '5', '7').catch((e: unknown) => e)

    expect(error).toMatchObject({ status: 403, code: 'forbidden' })
  })
})
