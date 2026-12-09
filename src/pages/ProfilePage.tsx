import { useMutation } from '@tanstack/react-query'
import { logOut } from '@/api/accounts'
import { LevelCard } from '@/components/home/LevelCard'
import { ReviewsTile } from '@/components/profile/ReviewsTile'
import { BrandHeader } from '@/components/shell/BrandHeader'
import { Button } from '@/components/ui/button'
import { endSession } from '@/lib/query-client'
import { getSession } from '@/lib/session'

export function ProfilePage() {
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
    <main className="flex flex-col pb-12">
      <BrandHeader />
      <h1 className="sr-only">Perfil</h1>
      <LevelCard />
      <div className="mx-6 mt-4 grid grid-cols-2 gap-4">
        <ReviewsTile />
      </div>
      <div className="mx-6 mt-8">
        <Button
          variant="outline"
          className="min-h-11 rounded-full px-6 text-base focus-visible:ring-ring"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
        >
          Cerrar sesión
        </Button>
      </div>
    </main>
  )
}
