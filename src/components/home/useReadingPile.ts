import { useQuery } from '@tanstack/react-query'
import { listWholeShelf } from '@/api/library'
import { sortReadingPile } from '@/components/home/reading-pile'
import { getSession } from '@/lib/session'

/** Every book the club is reading or has read, in Home's pile order. */
export function useReadingPile() {
  return useQuery({
    queryKey: ['library', 'reading-pile'],
    queryFn: async ({ signal }) => {
      const token = getSession()?.token
      const [readingNow, alreadyRead] = await Promise.all([
        listWholeShelf(token, 'currently_reading', signal),
        listWholeShelf(token, 'already_read', signal),
      ])
      return sortReadingPile([...readingNow, ...alreadyRead])
    },
  })
}
