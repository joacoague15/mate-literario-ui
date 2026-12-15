import { Share, SquarePlus } from 'lucide-react'
import { useInstallHint } from '@/lib/useInstallHint'

const INLINE_ICON = 'inline size-4 align-[-0.2em] text-muted-foreground'

/** On iPhone and iPad Safari, how to add the app to the home screen, until "Entendido". */
export function InstallHint() {
  const { visible, dismiss } = useInstallHint()
  if (!visible) return null
  return (
    <section
      aria-label="Instalar la app"
      data-top-bar
      className="flex items-center gap-3 py-2 pr-2 pl-5 text-sm text-foreground"
    >
      <p className="flex-1">
        <strong className="font-medium">Instalá Mate Literario.</strong> Tocá Compartir{' '}
        <Share aria-hidden="true" className={INLINE_ICON} strokeWidth={2} /> (o “⋯” y después Compartir) y elegí
        “Agregar a inicio” <SquarePlus aria-hidden="true" className={INLINE_ICON} strokeWidth={2} />.
      </p>
      <button
        type="button"
        onClick={dismiss}
        className="min-h-11 shrink-0 rounded-full px-4 font-medium text-primary outline-none hover:bg-surface-raised focus-visible:ring-3 focus-visible:ring-ring active:bg-surface-raised"
      >
        Entendido
      </button>
    </section>
  )
}
