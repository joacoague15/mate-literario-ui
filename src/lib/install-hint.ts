export const INSTALL_HINT_SEEN_KEY = 'mate-literario:install-hint-seen'

/** Other iOS browsers and the Google app; their install steps differ from Safari's. */
const NON_SAFARI_MARKERS = ['CriOS', 'FxiOS', 'EdgiOS', 'OPiOS', 'GSA']

export interface InstallHintInput {
  userAgent: string
  maxTouchPoints: number
  installed: boolean
  seen: boolean
}

/** iPhone and iPad Safari never offer to install, so the app explains how, until it is installed or dismissed. */
export function shouldShowInstallHint({ userAgent, maxTouchPoints, installed, seen }: InstallHintInput): boolean {
  if (installed || seen) return false
  // iPadOS Safari reports itself as a Mac; touch tells them apart.
  const isIos = /iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes('Macintosh') && maxTouchPoints > 1)
  const isSafari = userAgent.includes('Safari/') && !NON_SAFARI_MARKERS.some((marker) => userAgent.includes(marker))
  return isIos && isSafari
}

// Storage can be missing or throw (blocked storage): then the hint counts as not seen.
export function readInstallHintSeen(): boolean {
  try {
    return localStorage.getItem(INSTALL_HINT_SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export function markInstallHintSeen(): void {
  try {
    localStorage.setItem(INSTALL_HINT_SEEN_KEY, '1')
  } catch {
    // Hidden for this session only.
  }
}
