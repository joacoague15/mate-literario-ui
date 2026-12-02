/** Validates the API base URL and returns it without trailing slashes. */
export function parseApiUrl(value: string | undefined): string {
  const trimmed = value?.trim()
  if (!trimmed) {
    throw new Error('VITE_API_URL is not set. Copy .env.example to .env.local.')
  }

  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    throw new Error(`VITE_API_URL is not a valid URL: "${trimmed}"`)
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`VITE_API_URL must use http or https: "${trimmed}"`)
  }

  return trimmed.replace(/\/+$/, '')
}

export function getApiUrl(): string {
  return parseApiUrl(import.meta.env.VITE_API_URL)
}
