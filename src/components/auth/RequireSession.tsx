import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { getCurrentMember } from '@/api/accounts'
import { saveSession, useSession, type StoredSession } from '@/lib/session'

export function RequireSession() {
  const session = useSession()
  const location = useLocation()
  useRefreshCurrentMember(session)

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  return <Outlet />
}

/**
 * Renders from the stored member at once, then picks up a changed name or admin
 * flag. A dead token ends the session through the query client's 401 rule.
 */
function useRefreshCurrentMember(session: StoredSession | null) {
  const token = session?.token
  const me = useQuery({
    queryKey: ['me'],
    queryFn: ({ signal }) => getCurrentMember(token ?? '', signal),
    enabled: token !== undefined,
  })

  useEffect(() => {
    const member = me.data
    if (!session || !member) return
    const { user } = session
    if (user.id !== member.id || user.display_name !== member.display_name || user.is_admin !== member.is_admin) {
      saveSession({
        token: session.token,
        user: { id: member.id, display_name: member.display_name, is_admin: member.is_admin },
      })
    }
  }, [me.data, session])
}
