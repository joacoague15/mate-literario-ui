import { useMyProfile } from '@/components/home/useMyProfile'
import { twoDigits } from '@/components/profile/two-digits'
import { Skeleton } from '@/components/states/Skeleton'

const TILE = 'flex min-h-33 flex-col gap-2 rounded-2xl border border-border px-5 py-4 text-foreground'

/** How many books I rated. Shares the level card's profile query; on error it hides, since the card already shows the error and its retry. */
export function ReviewsTile() {
  const profile = useMyProfile()

  if (profile.data) {
    const count = profile.data.books_rated
    return (
      <section aria-label="Reviews escritas" className={TILE}>
        <h2 className="text-sm font-normal">Reviews escritas</h2>
        <p className="text-6xl leading-none font-extralight">
          <span aria-hidden="true">{twoDigits(count)}</span>
          <span className="sr-only">{count}</span>
        </p>
      </section>
    )
  }
  if (profile.isPending || profile.isFetching) {
    return (
      <div role="status" className={TILE}>
        <span className="sr-only">Cargando tus reviews</span>
        <Skeleton className="my-0.5 h-4 w-28" />
        <Skeleton className="h-15 w-20 rounded-lg" />
      </div>
    )
  }
  return null
}
