import type { ReactNode } from 'react'
import { Outlet } from 'react-router'
import { OfflineNotice } from '@/components/shell/OfflineNotice'

const FRAME_CLASS =
  'mx-auto flex min-h-svh w-full max-w-app flex-col bg-background pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]'

/** The phone-width column every screen sits in, clear of the iPhone notch in standalone mode. */
export function AppFrame({ children }: { children?: ReactNode }) {
  return (
    <div className={FRAME_CLASS}>
      <OfflineNotice />
      {children ?? <Outlet />}
    </div>
  )
}
