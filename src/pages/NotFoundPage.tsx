import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold">Página no encontrada</h1>
      <p className="text-base">La dirección que abriste no existe en la app.</p>
      <Button asChild className="min-h-11 px-4">
        <Link to="/">Volver al inicio</Link>
      </Button>
    </main>
  )
}
