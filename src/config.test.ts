import { describe, expect, it } from 'vitest'
import { parseApiUrl } from './config'

describe('parseApiUrl', () => {
  it('returns a valid URL unchanged', () => {
    expect(parseApiUrl('http://localhost:8080')).toBe('http://localhost:8080')
  })

  it('removes a trailing slash', () => {
    expect(parseApiUrl('https://api.example.com/')).toBe('https://api.example.com')
  })

  it('removes repeated trailing slashes after a path', () => {
    expect(parseApiUrl('http://localhost:8080/api//')).toBe('http://localhost:8080/api')
  })

  it('trims surrounding whitespace', () => {
    expect(parseApiUrl('  http://localhost:8080 \n')).toBe('http://localhost:8080')
  })

  it.each([
    ['undefined', undefined],
    ['empty', ''],
    ['whitespace-only', '   '],
    ['not a URL', 'not a url'],
    ['a non-http protocol', 'ftp://example.com'],
  ])('throws for %s', (_label, value) => {
    expect(() => parseApiUrl(value)).toThrow(/VITE_API_URL/)
  })
})
