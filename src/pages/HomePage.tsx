import { useMutation, useQuery } from '@tanstack/react-query'
import { logOut } from '@/api/accounts'
import { ApiError, apiFetch } from '@/api/client'
import type { components } from '@/api/schema'
import { Button } from '@/components/ui/button'
import { endSession } from '@/lib/query-client'
import { getSession, useSession } from '@/lib/session'

type Status = components['schemas']['Status']

export function HomePage() {
  const session = useSession()
  const health = useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => apiFetch<Status>('/healthz', { signal }),
  })
  // The device forgets the member even when the request fails: they asked to
  // leave this device, and a 401 means the token was already dead.
  const logout = useMutation({
    mutationFn: async () => {
      const token = getSession()?.token
      if (token) await logOut(token)
    },
    onSettled: endSession,
  })

  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-3xl font-bold">Mate Literario</h1>
      {session ? <p className="text-xl">Hola, {session.user.display_name}</p> : null}
      <p className="text-base">La app del club, en construcción.</p>
      <p role="status" className="text-sm text-muted-foreground">
        {apiStatusText(health.status, health.error)}
      </p>
      <Button
        variant="outline"
        className="mt-4 min-h-11 rounded-full px-6 text-base focus-visible:ring-ring"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        Cerrar sesión
      </Button>
    </main>
  )
}

function apiStatusText(status: 'pending' | 'error' | 'success', error: Error | null): string {
  if (status === 'pending') return 'Comprobando la conexión con la API'
  if (status === 'success') return 'API conectada'
  if (error instanceof ApiError) return `No se pudo conectar con la API (${error.code})`
  return 'No se pudo conectar con la API'
}
