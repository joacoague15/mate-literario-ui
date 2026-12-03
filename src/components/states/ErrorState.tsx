import { Button } from '@/components/ui/button'
import { apiErrorMessage, errorReference } from '@/lib/error-messages'

interface ErrorStateProps {
  error: unknown
  onRetry?: () => void
}

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  const reference = errorReference(error)
  return (
    <div className="flex flex-col items-center gap-3">
      <div role="alert" className="flex w-full flex-col gap-1 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
        <p>{apiErrorMessage(error)}</p>
        {reference ? <p className="text-xs text-faint">{reference}</p> : null}
      </div>
      {onRetry ? (
        <Button variant="outline" className="min-h-11 rounded-full px-6 text-base" onClick={onRetry}>
          Reintentar
        </Button>
      ) : null}
    </div>
  )
}
