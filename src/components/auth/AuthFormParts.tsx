import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

export function FormErrorAlert({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
      <span aria-hidden="true">!</span>
      <span>{message}</span>
    </div>
  )
}

export function SubmitButton({ pending, children }: { pending: boolean; children: ReactNode }) {
  return (
    <Button
      type="submit"
      disabled={pending}
      aria-busy={pending || undefined}
      className="mt-4 h-13 rounded-full text-xl font-medium focus-visible:ring-ring"
    >
      {children}
    </Button>
  )
}

export function SwitchLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex min-h-11 items-center self-center rounded-sm text-sm text-foreground underline underline-offset-3 outline-none focus-visible:ring-3 focus-visible:ring-ring"
    >
      {children}
    </Link>
  )
}
