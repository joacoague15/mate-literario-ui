import type { components } from '@/api/schema'

export type StarFill = 'full' | 'half' | 'empty'

/**
 * Five stars for a 1-10 score: a half star is 1 point. Averages are rounded to
 * whole points first (7.5 -> 8 -> four stars). `null` gives five empty stars.
 */
export function starFills(points: number | null): StarFill[] {
  const whole = points === null ? 0 : Math.min(10, Math.max(0, Math.round(points)))
  return Array.from({ length: 5 }, (_, i) => {
    const left = whole - i * 2
    return left >= 2 ? 'full' : left === 1 ? 'half' : 'empty'
  })
}

const ONE_DECIMAL = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** A 1-10 score out of 5, one decimal with a dot, as in the design: 8 -> "4.0". */
export function formatOutOfFive(points: number): string {
  return ONE_DECIMAL.format(points / 2)
}

/** Spoken rating for the summary row: "4.0 de 5, 3 ratings". */
export function ratingLabel(summary: Pick<components['schemas']['RatingSummary'], 'average' | 'count'>): string {
  if (summary.average === null) return 'Sin rating todavía'
  const ratings = summary.count === 1 ? '1 rating' : `${summary.count} ratings`
  return `${formatOutOfFive(summary.average)} de 5, ${ratings}`
}

/** Spoken stars for one member's score: "3.5 de 5". */
export function scoreLabel(score: number): string {
  return `${formatOutOfFive(score)} de 5`
}
