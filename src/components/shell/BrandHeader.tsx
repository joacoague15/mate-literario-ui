import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'

const ICON_BUTTON =
  'grid size-11 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring'

/** "Mate Literario" with the profile button; pages reached from another screen add a back button. */
export function BrandHeader({ onBack }: { onBack?: () => void }) {
  return (
    <header className="grid grid-cols-[2.75rem_1fr_2.75rem] items-center px-4 pt-4 pb-2">
      {onBack ? (
        <button type="button" onClick={onBack} aria-label="Volver" className={ICON_BUTTON}>
          <ArrowLeft aria-hidden="true" className="size-5.5" strokeWidth={1.6} />
        </button>
      ) : null}
      <p className="col-start-2 text-center text-sm font-medium">Mate Literario</p>
      <Link to="/profile" aria-label="Mi perfil" className={ICON_BUTTON}>
        {/* The mate icon PNG goes here. */}
        <span aria-hidden="true" className="size-6 rounded-full border-[1.5px] border-dashed border-faint" />
      </Link>
    </header>
  )
}
