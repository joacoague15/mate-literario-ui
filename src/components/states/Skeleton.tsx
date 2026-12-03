import { cn } from '@/lib/utils'

/** A content-shaped loading block. Give it the size and radius of what it stands in for. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'relative overflow-hidden rounded-xs bg-skeleton',
        'after:absolute after:inset-0 after:animate-shine after:bg-linear-to-r after:from-transparent after:via-skeleton-shine after:to-transparent motion-reduce:after:hidden',
        className,
      )}
    />
  )
}
