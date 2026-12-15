import { WifiOff } from 'lucide-react'
import { useOnline } from '@/lib/useOnline'

/** A bar in the top area while the device is offline. The status region stays mounted so the bar is announced. */
export function OfflineNotice() {
  const online = useOnline()
  return (
    <div role="status">
      {online ? null : (
        <p data-top-bar className="flex items-start gap-3 px-5 py-3 text-sm text-foreground">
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
