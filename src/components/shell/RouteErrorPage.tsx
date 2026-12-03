import { Link, useRouteError } from 'react-router'
import { AppFrame } from '@/components/shell/AppFrame'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'

/** Replaces React Router's developer screen when a page fails to render. */
export function RouteErrorPage() {
  const error = useRouteError()
  return (
    <AppFrame>
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-bold">Algo salió mal</h1>
        <ErrorState error={error} />
        <Button asChild className="min-h-11 rounded-full px-6 text-base">
          <Link to="/">Volver al inicio</Link>
        </Button>
      </main>
    </AppFrame>
  )
}
