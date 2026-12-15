import { RefreshCw } from 'lucide-react'
import { applyUpdate, useUpdateReady } from '@/lib/app-update'

/** A bar in the top area once a new version is waiting; "Actualizar" switches to it and reloads. */
export function UpdatePrompt() {
  const ready = useUpdateReady()
  return (
    <div role="status">
      {ready ? (
        <div data-top-bar className="flex items-center gap-3 py-1 pr-2 pl-5 text-sm text-foreground">
          <RefreshCw aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} />
          <p className="flex-1 font-medium">Hay una versión nueva.</p>
          <button
            type="button"
            onClick={applyUpdate}
            className="min-h-11 shrink-0 rounded-full px-4 font-medium text-primary outline-none hover:bg-surface-raised focus-visible:ring-3 focus-visible:ring-ring active:bg-surface-raised"
          >
            Actualizar
          </button>
        </div>
      ) : null}
    </div>
  )
}
