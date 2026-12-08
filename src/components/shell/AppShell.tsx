import { Outlet } from 'react-router'
import { TabBar } from '@/components/shell/TabBar'
import { Toaster } from '@/components/shell/Toaster'

/** Signed-in screens: page content, padded so its end scrolls clear of the fixed tab bar. */
export function AppShell() {
  return (
    <>
      <div className="flex flex-1 flex-col pb-[calc(4rem+env(safe-area-inset-bottom)+1.5rem)]">
        <Outlet />
      </div>
      <Toaster />
      <TabBar />
    </>
  )
}
