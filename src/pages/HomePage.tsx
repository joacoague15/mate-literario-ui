import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/api/client'
import type { components } from '@/api/schema'
import { ErrorState } from '@/components/states/ErrorState'
import { Skeleton } from '@/components/states/Skeleton'
import { useSession } from '@/lib/session'

type Status = components['schemas']['Status']

export function HomePage() {
  const session = useSession()
  const health = useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => apiFetch<Status>('/healthz', { signal }),
  })
  const checking = health.isPending || (health.isError && health.isFetching)

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-3xl font-bold">Mate Literario</h1>
      {session ? <p className="text-xl">Hola, {session.user.display_name}</p> : null}
      <p className="text-base">La app del club, en construcción.</p>
      {checking ? (
        <div role="status" className="flex flex-col items-center">
          <span className="sr-only">Comprobando la conexión con la API</span>
          <Skeleton className="h-5 w-48" />
        </div>
      ) : health.isError ? (
        <ErrorState error={health.error} onRetry={() => void health.refetch()} />
      ) : (
        <p role="status" className="text-sm text-muted-foreground">
          API conectada
        </p>
      )}
    </main>
  )
}
