import { Star } from 'lucide-react'
import { starFills } from '@/components/proposals/star-math'
import { cn } from '@/lib/utils'

const STAR_KEYS = ['s1', 's2', 's3', 's4', 's5']

/** Five decorative stars for a 1-10 score (half star = 1 point). Pair it with spoken text. */
export function Stars({ points, className }: { points: number | null; className: string }) {
  const fills = starFills(points)
  return (
    <span aria-hidden="true" className="inline-flex shrink-0 gap-1">
      {fills.map((fill, i) => (
        <span key={STAR_KEYS[i]} className={cn('relative inline-block', className)}>
          <Star className="size-full fill-star-empty text-star-empty" strokeWidth={1.5} />
          {fill === 'empty' ? null : (
            <Star
              className={cn(
                'absolute inset-0 size-full fill-star text-star',
                fill === 'half' && '[clip-path:inset(0_50%_0_0)]',
              )}
              strokeWidth={1.5}
            />
          )}
        </span>
      ))}
    </span>
  )
}
