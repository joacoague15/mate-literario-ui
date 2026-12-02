import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/client'

/** Retries network, 5xx, and unknown failures; never a 4xx, which a retry cannot fix. */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return false
  }
  return failureCount < 3
}

export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: shouldRetryQuery } },
})
