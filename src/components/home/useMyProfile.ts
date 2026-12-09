import { useQuery } from '@tanstack/react-query'
import { getProfile } from '@/api/profiles'
import { getSession, useSession } from '@/lib/session'

/** The signed-in member's profile, refetched whenever a screen using it mounts. */
export function useMyProfile() {
  const userId = useSession()?.user.id
  return useQuery({
    queryKey: ['profile', userId],
    queryFn: ({ signal }) => getProfile(getSession()?.token, userId ?? '', signal),
    enabled: userId !== undefined,
  })
}
