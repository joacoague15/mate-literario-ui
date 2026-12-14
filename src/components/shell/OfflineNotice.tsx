import { WifiOff } from 'lucide-react'
import { useOnline } from '@/lib/useOnline'
import { cn } from '@/lib/utils'

/**
 * A bar pinned to the top while the device is offline. The status region stays mounted so the bar is announced.
 * Offline, it pulls itself up over the frame's safe-area padding and pads it back, so in the installed iPhone app
 * its background fills the status-bar band and its text stays clear of the clock.
 */
export function OfflineNotice() {
  const online = useOnline()
  return (
    <div role="status" className={cn('sticky top-0 z-30', !online && '-mt-[env(safe-area-inset-top)]')}>
      {online ? null : (
        <p className="flex items-start gap-3 bg-popover px-5 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-3 text-sm text-foreground shadow-float">
          <WifiOff aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" strokeWidth={2} />
          <span>
            <strong className="font-medium">Estás sin conexión.</strong> Algunas cosas no van a cargar hasta que vuelva
            internet.
          </span>
        </p>
      )}
    </div>
  )
}
