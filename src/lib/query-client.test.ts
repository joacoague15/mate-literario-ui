import { MutationObserver } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ApiError } from '@/api/client'
import { clearSession, getSession, saveSession } from '@/lib/session'
import { isSessionLost, queryClient, shouldRetryQuery } from './query-client'

const apiError = (status: number, code: string) => new ApiError(status, code, 'message', null)

describe('shouldRetryQuery', () => {
  it.each([
    [400, 'invalid_json'],
    [401, 'unauthenticated'],
    [404, 'not_found'],
    [422, 'validation_failed'],
  ])('never retries a %i %s', (status, code) => {
    for (const failureCount of [0, 1, 2, 3]) {
      expect(shouldRetryQuery(failureCount, apiError(status, code))).toBe(false)
    }
  })

  it.each([
    ['a network failure', apiError(0, 'network_error')],
    ['a server error', apiError(500, 'internal')],
    ['a non-API error', new Error('VITE_API_URL is not set')],
  ])('retries %s up to three times', (_label, error) => {
    expect(shouldRetryQuery(0, error)).toBe(true)
    expect(shouldRetryQuery(1, error)).toBe(true)
    expect(shouldRetryQuery(2, error)).toBe(true)
    expect(shouldRetryQuery(3, error)).toBe(false)
  })
})

describe('isSessionLost', () => {
  it('is true for a 401 unauthenticated', () => {
    expect(isSessionLost(apiError(401, 'unauthenticated'))).toBe(true)
  })

  it.each([
    ['a failed log in', apiError(401, 'invalid_credentials')],
    ['a 403', apiError(403, 'forbidden')],
    ['a network failure', apiError(0, 'network_error')],
    ['a plain Error', new Error('unauthenticated')],
  ])('is false for %s', (_label, error) => {
    expect(isSessionLost(error)).toBe(false)
  })
})

describe('a lost session', () => {
  const ana = { token: 'tok-1', user: { id: '1', display_name: 'Ana', is_admin: false } }

  function failingQuery(error: Error) {
    return queryClient.fetchQuery({ queryKey: ['failing'], queryFn: () => Promise.reject(error), retry: false })
  }

  function failingMutation(error: Error) {
    return new MutationObserver(queryClient, { mutationFn: () => Promise.reject(error) }).mutate()
  }

  beforeEach(() => {
    saveSession(ana)
    queryClient.setQueryData(['cached'], 'club data')
  })

  afterEach(() => {
    clearSession()
    queryClient.clear()
  })

  it('ends the session and empties the cache when a query gets 401 unauthenticated', async () => {
    await expect(failingQuery(apiError(401, 'unauthenticated'))).rejects.toBeInstanceOf(ApiError)

    expect(getSession()).toBeNull()
    expect(queryClient.getQueryData(['cached'])).toBeUndefined()
  })

  it('ends the session when a mutation gets 401 unauthenticated', async () => {
    await expect(failingMutation(apiError(401, 'unauthenticated'))).rejects.toBeInstanceOf(ApiError)

    expect(getSession()).toBeNull()
    expect(queryClient.getQueryData(['cached'])).toBeUndefined()
  })

  it('keeps the session when log in fails with invalid_credentials', async () => {
    await expect(failingMutation(apiError(401, 'invalid_credentials'))).rejects.toBeInstanceOf(ApiError)

    expect(getSession()).toEqual(ana)
    expect(queryClient.getQueryData(['cached'])).toBe('club data')
  })

  it('keeps the session when a query fails for another reason', async () => {
    await expect(failingQuery(apiError(500, 'internal'))).rejects.toBeInstanceOf(ApiError)

    expect(getSession()).toEqual(ana)
  })
})
