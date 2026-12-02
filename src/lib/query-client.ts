import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/client'
import { clearSession } from '@/lib/session'

/** Retries network, 5xx, and unknown failures; never a 4xx, which a retry cannot fix. */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return false
  }
  return failureCount < 3
}

/** A dead token. A failed log in (`invalid_credentials`) is a form error, not a lost session. */
export function isSessionLost(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401 && error.code === 'unauthenticated'
}

/** Forgets the member on this device, including every cached API response. */
export function endSession(): void {
  clearSession()
  queryClient.clear()
}

function endSessionIfLost(error: unknown): void {
  if (isSessionLost(error)) endSession()
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: endSessionIfLost }),
  mutationCache: new MutationCache({ onError: endSessionIfLost }),
  defaultOptions: { queries: { retry: shouldRetryQuery } },
})
