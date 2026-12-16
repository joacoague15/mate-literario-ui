import mateLevelIcon from '@/assets/mate-level-icon.svg'
import { levelColorClass, levelProgress } from '@/components/home/level-progress'
import { useMyProfile } from '@/components/home/useMyProfile'
import { ErrorState } from '@/components/states/ErrorState'
import { Skeleton } from '@/components/states/Skeleton'
import { cn } from '@/lib/utils'

const CARD = 'mx-6 mt-4 flex items-center justify-between gap-4 rounded-2xl px-5 py-6'

function LevelCardView({ totalXp, level }: { totalXp: number; level: number }) {
  const progress = levelProgress(totalXp, level)
  return (
    <section aria-label="Tu nivel" className={cn(CARD, levelColorClass(progress.level), 'text-spine-ink')}>
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-lg">Nivel {progress.level}</p>
        <p aria-hidden="true" className="mt-1 text-xs">
          {progress.xpInLevel} / {progress.xpForLevel} puntos
        </p>
        <div
          role="progressbar"
          aria-label={`Progreso al nivel ${progress.nextLevel}`}
          aria-valuemin={0}
          aria-valuemax={progress.xpForLevel}
          aria-valuenow={progress.xpInLevel}
          aria-valuetext={`${progress.xpInLevel} de ${progress.xpForLevel} puntos`}
          className="mt-4 h-3.5 w-full max-w-42 overflow-hidden rounded-full bg-xp-track"
        >
          <div className="h-full bg-xp-fill" style={{ width: `${progress.fraction * 100}%` }} />
        </div>
      </div>
      <img src={mateLevelIcon} alt="" className="mr-3 h-24 w-auto shrink-0" />
    </section>
  )
}

function LevelCardSkeleton() {
  return (
    <div role="status" className={cn(CARD, 'border border-border')}>
      <span className="sr-only">Cargando tu nivel</span>
      <div aria-hidden="true" className="flex min-w-0 flex-1 flex-col">
        <Skeleton className="my-0.5 h-6 w-20" />
        <Skeleton className="mt-1 h-4 w-24" />
        <Skeleton className="mt-4 h-3.5 w-full max-w-42 rounded-full" />
      </div>
      <Skeleton className="mr-3 h-24 w-16 shrink-0 rounded-2xl" />
    </div>
  )
}

/** My level and the XP I earned within it, toward the next one. */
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
