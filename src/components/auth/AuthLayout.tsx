import type { ReactNode } from 'react'

interface AuthLayoutProps {
  title: string
  children: ReactNode
}

export function AuthLayout({ title, children }: AuthLayoutProps) {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-app flex-col px-6 pt-8 pb-6">
      <section className="rounded-lg border border-input px-4 py-6 text-center">
        {/* Placeholder until the hand-drawn illustration PNG is supplied. */}
        <div
          role="img"
          aria-label="Ilustración de libros"
          className="mx-auto mb-6 grid aspect-4/3 max-w-70 place-items-center rounded-lg border-[1.5px] border-dashed border-border text-xs text-faint"
        >
          Ilustración (PNG)
        </div>
        <h1 className="mb-3 text-xl font-medium">{title}</h1>
        <p className="text-xs font-light text-muted-foreground">
          En esta página vas a poder ver todos los libros que leímos, dejar reseñas, propuestas para próximas
          juntadas y{' '}
          <strong className="font-bold text-foreground">
            ganar sellos y puntos hasta convertirte en el mate de oro!!!!
          </strong>
        </p>
      </section>
      {children}
    </main>
  )
}
