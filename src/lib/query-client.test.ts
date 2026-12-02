import { describe, expect, it } from 'vitest'
import { ApiError } from '@/api/client'
import { shouldRetryQuery } from './query-client'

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
