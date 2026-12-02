import { useQuery } from '@tanstack/react-query'
import { ApiError, apiFetch } from '@/api/client'
import type { components } from '@/api/schema'

type Status = components['schemas']['Status']

export function HomePage() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => apiFetch<Status>('/healthz', { signal }),
  })

  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-3xl font-bold">Mate Literario</h1>
      <p className="text-base">La app del club, en construcción.</p>
      <p role="status" className="text-sm text-muted-foreground">
        {apiStatusText(health.status, health.error)}
      </p>
    </main>
  )
}

function apiStatusText(status: 'pending' | 'error' | 'success', error: Error | null): string {
  if (status === 'pending') return 'Comprobando la conexión con la API'
  if (status === 'success') return 'API conectada'
  if (error instanceof ApiError) return `No se pudo conectar con la API (${error.code})`
  return 'No se pudo conectar con la API'
}
