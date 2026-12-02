import { Navigate, Outlet, useLocation } from 'react-router'
import { returnPath } from '@/components/auth/auth-form'
import { useSession } from '@/lib/session'

/** Keeps signed-in members off log in and sign up, sending them to the page they asked for. */
export function RedirectIfSignedIn() {
  const session = useSession()
  const location = useLocation()
  if (session) {
    return <Navigate to={returnPath(location.state)} replace />
  }
  return <Outlet />
}
