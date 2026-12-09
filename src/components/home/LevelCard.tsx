import { levelProgress } from '@/components/home/level-progress'
import { useMyProfile } from '@/components/home/useMyProfile'
import { ErrorState } from '@/components/states/ErrorState'
import { Skeleton } from '@/components/states/Skeleton'

const CARD = 'mx-6 mt-4 flex flex-col gap-2 rounded-2xl border border-border px-5 py-4 text-sm text-foreground'

function LevelCardView({ totalXp, level }: { totalXp: number; level: number }) {
  const progress = levelProgress(totalXp, level)
  return (
    <section aria-label="Tu nivel" className={CARD}>
      <p>
        Nivel actual: <span className="font-bold">{progress.level}</span>
      </p>
      <p>Próximo nivel: {progress.nextLevel}</p>
      <div className="mt-2 flex items-center gap-3">
        <div
          role="progressbar"
          aria-label={`Progreso al nivel ${progress.nextLevel}`}
          aria-valuemin={0}
          aria-valuemax={progress.threshold}
          aria-valuenow={progress.xp}
          aria-valuetext={`${progress.xp} de ${progress.threshold} puntos`}
          className="h-6 flex-1 overflow-hidden rounded-full bg-xp-track"
        >
          <div className="h-full bg-xp-fill" style={{ width: `${progress.fraction * 100}%` }} />
        </div>
        <span aria-hidden="true" className="shrink-0 text-xs">
          {progress.xp} / {progress.threshold} pt
        </span>
      </div>
    </section>
  )
}

function LevelCardSkeleton() {
  return (
    <div role="status" className={CARD}>
      <span className="sr-only">Cargando tu nivel</span>
      <Skeleton className="my-0.5 h-4 w-36" />
      <Skeleton className="my-0.5 h-4 w-28" />
      <Skeleton className="mt-2 h-6 w-full rounded-full" />
    </div>
  )
}

/** My level, the next one, and my total XP toward it. */
export function LevelCard() {
  const profile = useMyProfile()

  if (profile.data) return <LevelCardView totalXp={profile.data.total_xp} level={profile.data.level} />
  if (profile.isPending || profile.isFetching) return <LevelCardSkeleton />
  return (
    <div className="mx-6 mt-4">
      <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />
    </div>
  )
}
