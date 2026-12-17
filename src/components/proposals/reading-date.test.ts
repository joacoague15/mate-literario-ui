import { describe, expect, it } from 'vitest'
import { formatReadingDate } from './reading-date'

describe('formatReadingDate', () => {
  it('shows a day as DD/MM/YYYY', () => {
    expect(formatReadingDate('2026-12-31')).toBe('31/12/2026')
  })

  it('keeps the first of the month on its day in any time zone', () => {
    expect(formatReadingDate('2026-01-01')).toBe('01/01/2026')
  })

  it('has nothing to show without a day', () => {
    expect(formatReadingDate(null)).toBeNull()
  })

  it('has nothing to show for a value that is not a day', () => {
    expect(formatReadingDate('')).toBeNull()
  })
})
