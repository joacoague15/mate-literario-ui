import { describe, expect, it } from 'vitest'
import type { LibraryEntry } from '@/api/library'
import { sortReadingPile } from './reading-pile'

type Status = 'currently_reading' | 'already_read'

/** An entry whose proposal id doubles as its name in assertions. */
function entry(id: string, status: Status, endsOn: string | null, startsOn: string | null = null): LibraryEntry {
  return {
    book: { id: `b${id}`, title: id, author: 'Autor', cover_url: null, created_by: '1', created_at: '2026-01-01T00:00:00Z' },
    proposal: {
      id,
      book_id: `b${id}`,
      proposed_by: '1',
      proposed_by_display_name: 'Ana',
      status,
      pitch: null,
      created_at: '2026-01-01T00:00:00Z',
      vote_count: 0,
      voted: false,
      picked_by: '1',
      picked_at: '2026-01-01T00:00:00Z',
      starts_on: startsOn,
      ends_on: endsOn,
    },
  }
}

const ids = (entries: LibraryEntry[]) => entries.map((e) => e.proposal.id)

describe('sortReadingPile', () => {
  it('puts the book being read now first, even with an older or missing date', () => {
    const pile = [
      entry('read-new', 'already_read', '2026-11-01'),
      entry('now-old', 'currently_reading', '2025-01-01'),
      entry('now-undated', 'currently_reading', null),
    ]
    expect(ids(sortReadingPile(pile))).toEqual(['now-old', 'now-undated', 'read-new'])
  })

  it('sorts read books by end date, newest first', () => {
    const pile = [
      entry('march', 'already_read', '2026-03-01'),
      entry('november', 'already_read', '2026-11-15'),
      entry('last-year', 'already_read', '2025-12-31'),
      entry('july', 'already_read', '2026-07-10'),
    ]
    expect(ids(sortReadingPile(pile))).toEqual(['november', 'july', 'march', 'last-year'])
  })

  it('orders by end date even when the start dates disagree', () => {
    const pile = [
      entry('short-late-start', 'already_read', '2026-06-30', '2026-06-01'),
      entry('long-early-start', 'already_read', '2026-08-31', '2026-03-01'),
    ]
    expect(ids(sortReadingPile(pile))).toEqual(['long-early-start', 'short-late-start'])
  })

  it('puts readings with no end date last, even with a start date', () => {
    const started = [entry('started-only', 'already_read', null, '2026-12-01'), entry('ended', 'already_read', '2026-05-01')]
    expect(ids(sortReadingPile(started))).toEqual(['ended', 'started-only'])
  })

  it('puts readings with no end date last', () => {
    const pile = [entry('no-date', 'already_read', null), entry('dated', 'already_read', '2026-05-01')]
    expect(ids(sortReadingPile(pile))).toEqual(['dated', 'no-date'])
  })

  it('keeps the incoming order for the same date and for undated readings', () => {
    const pile = [
      entry('a', 'already_read', '2026-05-01'),
      entry('x', 'already_read', null),
      entry('b', 'already_read', '2026-05-01'),
      entry('y', 'already_read', null),
    ]
    expect(ids(sortReadingPile(pile))).toEqual(['a', 'b', 'x', 'y'])
  })

  it('does not change the input array', () => {
    const pile = [entry('old', 'already_read', '2026-01-01'), entry('new', 'already_read', '2026-02-01')]
    const before = [...pile]
    sortReadingPile(pile)
    expect(pile).toEqual(before)
  })

  it('returns an empty pile for no entries', () => {
    expect(sortReadingPile([])).toEqual([])
  })
})
