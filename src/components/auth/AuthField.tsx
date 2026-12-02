import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

interface AuthFieldProps extends Omit<ComponentProps<'input'>, 'id' | 'placeholder'> {
  id: string
  label: string
  hint?: string
  error?: string
}

export function AuthField({ id, label, hint, error, className, ...input }: AuthFieldProps) {
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        placeholder={label}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'h-13 rounded-full border border-input bg-transparent px-6 text-base text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring aria-invalid:border-destructive',
          className,
        )}
        {...input}
      />
      {error ? (
        <p id={errorId} className="pl-6 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className="pl-6 text-xs text-faint">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
