import type { LibraryEntry } from '@/api/library'

function startsOn(entry: LibraryEntry): string | null {
  return entry.reading?.starts_on ?? null
}

/**
 * Home's pile order: the book being read now first, then by reading start date (newest first),
 * undated readings last. Ties keep their incoming order, and the input is not changed.
 */
export function sortReadingPile(entries: readonly LibraryEntry[]): LibraryEntry[] {
  return [...entries].sort((a, b) => {
    const aNow = a.proposal.status === 'currently_reading'
    const bNow = b.proposal.status === 'currently_reading'
    if (aNow !== bNow) return aNow ? -1 : 1
    const aDate = startsOn(a)
    const bDate = startsOn(b)
    if (aDate === bDate) return 0
    if (aDate === null) return 1
    if (bDate === null) return -1
    // `YYYY-MM-DD` compares correctly as text; parsing into Date would bring in time zones.
    return aDate < bDate ? 1 : -1
  })
}
