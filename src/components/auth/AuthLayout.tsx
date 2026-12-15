import type { ReactNode } from 'react'
import loginPresentationIcon from '@/assets/login-presentation-icon.svg'

interface AuthLayoutProps {
  title: string
  children: ReactNode
}

export function AuthLayout({ title, children }: AuthLayoutProps) {
  return (
    <main className="flex flex-1 flex-col px-6 pt-8 pb-6">
      <section className="rounded-lg border border-input px-4 py-6 text-center">
        {/* Width and height reserve the space before the image loads, so the text below does not jump. */}
        <img
          src={loginPresentationIcon}
          alt="Ilustración de libros"
          width={752}
          height={647}
          className="mx-auto mb-6 h-auto w-full max-w-70"
        />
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
