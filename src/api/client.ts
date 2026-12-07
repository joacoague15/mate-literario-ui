import { getApiUrl } from '@/config'
import type { components } from '@/api/schema'

export type ApiErrorBody = components['schemas']['Error']

/** Every failed API call, including network failures (`status` 0). */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly requestId: string | null

  constructor(status: number, code: string, message: string, requestId: string | null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.requestId = requestId
  }
}

export interface ApiFetchOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  token?: string
  signal?: AbortSignal
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  return (await apiFetchWithStatus<T>(path, options)).data
}

/** `apiFetch`, plus the HTTP status of the success, for operations whose `200` and `201` mean different things. */
export async function apiFetchWithStatus<T>(path: string, options: ApiFetchOptions = {}): Promise<{ status: number; data: T }> {
  const url = getApiUrl() + path
  const headers = new Headers()
  if (options.token !== undefined) {
    headers.set('Authorization', `Bearer ${options.token}`)
  }
  let body: string | undefined
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(options.body)
  }

  let response: Response
  try {
    response = await fetch(url, {
      method: options.method ?? 'GET',
      headers,
      body,
      signal: options.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    // Browsers report network, DNS, and CORS failures identically.
    const message = error instanceof Error ? error.message : String(error)
    throw new ApiError(0, 'network_error', message, null)
  }

  const requestId = response.headers.get('X-Request-Id')

  if (response.ok) {
    if (response.status === 204) {
      return { status: 204, data: undefined as T }
    }
    try {
      return { status: response.status, data: (await response.json()) as T }
    } catch {
      throw invalidResponse(response.status, requestId)
    }
  }

  const errorBody = await readJson(response)
  if (isErrorBody(errorBody)) {
    throw new ApiError(response.status, errorBody.error.code, errorBody.error.message, requestId)
  }
  throw invalidResponse(response.status, requestId)
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    return undefined
  }
}

function isErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null || !('error' in value)) {
    return false
  }
  const error = value.error
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string' &&
    'message' in error &&
    typeof error.message === 'string'
  )
}

function invalidResponse(status: number, requestId: string | null): ApiError {
  return new ApiError(status, 'invalid_response', `Unexpected ${status} response from the API`, requestId)
}
