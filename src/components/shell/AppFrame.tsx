import type { ReactNode } from 'react'
import { Outlet } from 'react-router'
import { InstallHint } from '@/components/shell/InstallHint'
import { OfflineNotice } from '@/components/shell/OfflineNotice'
import { UpdatePrompt } from '@/components/shell/UpdatePrompt'

const FRAME_CLASS =
  'mx-auto flex min-h-svh w-full max-w-app flex-col bg-background pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]'

// While a bar shows, the top area pulls up over the frame's safe-area padding and pads it back, so in the
// installed iPhone app its background fills the status-bar band and the text stays clear of the clock.
const TOP_AREA_CLASS =
  'sticky top-0 z-30 has-data-top-bar:-mt-[env(safe-area-inset-top)] has-data-top-bar:bg-popover has-data-top-bar:pt-[env(safe-area-inset-top)] has-data-top-bar:shadow-float'

/** The phone-width column every screen sits in, clear of the iPhone notch in standalone mode. */
export function AppFrame({ children }: { children?: ReactNode }) {
  return (
    <div className={FRAME_CLASS}>
      <div className={TOP_AREA_CLASS}>
        <OfflineNotice />
        <UpdatePrompt />
        <InstallHint />
      </div>
      {children ?? <Outlet />}
    </div>
  )
}
