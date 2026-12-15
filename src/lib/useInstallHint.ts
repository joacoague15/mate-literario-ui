import { useState } from 'react'
import { markInstallHintSeen, readInstallHintSeen, shouldShowInstallHint } from '@/lib/install-hint'

function isInstalled(): boolean {
  // `navigator.standalone` is Safari-only and missing from the DOM types.
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true
  return standalone || window.matchMedia('(display-mode: standalone)').matches
}

/** Whether to show the iPhone install hint, decided once on mount, and how to dismiss it for good. */
export function useInstallHint(): { visible: boolean; dismiss: () => void } {
  const [visible, setVisible] = useState(() =>
    shouldShowInstallHint({
      userAgent: navigator.userAgent,
      maxTouchPoints: navigator.maxTouchPoints,
      installed: isInstalled(),
      seen: readInstallHintSeen(),
    }),
  )
  return {
    visible,
    dismiss: () => {
      markInstallHintSeen()
      setVisible(false)
    },
  }
}
