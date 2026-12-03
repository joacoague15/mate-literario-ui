import { House, LibraryBig, UserRound } from 'lucide-react'
import { NavLink } from 'react-router'
import { cn } from '@/lib/utils'

const TABS = [
  { to: '/', label: 'Inicio', icon: House },
  { to: '/proposals', label: 'Propuestas', icon: LibraryBig },
  { to: '/profile', label: 'Perfil', icon: UserRound },
] as const

export function TabBar() {
  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-10 mx-auto w-full max-w-app border-t border-surface-raised bg-popover pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]"
    >
      <ul className="flex h-16">
        {TABS.map(({ to, label, icon: Icon }) => (
          <li key={to} className="flex flex-1">
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex flex-1 flex-col items-center justify-center gap-0.5 text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset',
                  isActive ? 'font-bold text-primary' : 'text-faint',
                )
              }
            >
              <Icon aria-hidden="true" className="size-5.5" strokeWidth={1.6} />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
