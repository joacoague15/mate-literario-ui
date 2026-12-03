import { useMutation } from '@tanstack/react-query'
import { logOut } from '@/api/accounts'
import { Button } from '@/components/ui/button'
import { endSession } from '@/lib/query-client'
import { getSession, useSession } from '@/lib/session'

export function ProfilePage() {
  const session = useSession()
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
    <main className="flex flex-col items-start gap-4 px-6 pt-8">
      <h1 className="text-2xl font-bold">Perfil</h1>
      {session ? <p className="text-xl">{session.user.display_name}</p> : null}
      <Button
        variant="outline"
        className="min-h-11 rounded-full px-6 text-base focus-visible:ring-ring"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        Cerrar sesión
      </Button>
    </main>
  )
}
