import { Check } from 'lucide-react'
import { useState } from 'react'
import { useToast, type Toast } from '@/lib/toast'
import { cn } from '@/lib/utils'

/** The one app-wide toast, floating above the tab bar. The status region stays mounted so each message is announced. */
export function Toaster() {
  const toast = useToast()
  // Keeps the last message on screen while it fades out.
  const [last, setLast] = useState<Toast | null>(null)
  if (toast !== null && toast !== last) setLast(toast)
  const shown = toast ?? last
  const leaving = toast === null

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom)+1rem)] z-20 mx-auto flex w-full max-w-app justify-center px-6"
    >
      {shown ? (
        <p
          key={shown.id}
          aria-hidden={leaving || undefined}
          onAnimationEnd={() => {
            if (leaving) setLast(null)
          }}
          className={cn(
            'flex items-center gap-2 rounded-full bg-popover px-5 py-3 text-sm text-foreground shadow-float duration-300 motion-reduce:animate-none',
            leaving ? 'animate-out fade-out fill-mode-forwards motion-reduce:hidden' : 'animate-in fade-in',
          )}
        >
          <Check aria-hidden="true" className="size-4 shrink-0 text-success" strokeWidth={2} />
          {shown.message}
        </p>
      ) : null}
    </div>
  )
}
