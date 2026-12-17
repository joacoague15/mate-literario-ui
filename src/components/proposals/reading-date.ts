/**
 * A proposal's `YYYY-MM-DD` day as `DD/MM/YYYY`, or `null` when there is no day.
 * Split as text rather than parsed into a Date, which would shift the day across time zones.
 */
export function formatReadingDate(day: string | null): string | null {
  if (day === null) return null
  const [year, month, date] = day.split('-')
  if (!year || !month || !date) return null
  return `${date}/${month}/${year}`
}
