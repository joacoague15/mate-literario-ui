import { describe, expect, it } from 'vitest'
import { shouldShowInstallHint } from './install-hint'

const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
const IPAD_SAFARI =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15'
const IPHONE_CHROME =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/138.0.7204.156 Mobile/15E148 Safari/604.1'
const IPHONE_FIREFOX =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/140.0 Mobile/15E148 Safari/605.1.15'
const IPHONE_INSTAGRAM =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 390.0.0.28.85'
const ANDROID_CHROME =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36'

const base = { userAgent: IPHONE_SAFARI, maxTouchPoints: 5, installed: false, seen: false }

describe('shouldShowInstallHint', () => {
  it('shows on iPhone Safari', () => {
    expect(shouldShowInstallHint(base)).toBe(true)
  })

  it('shows on iPad Safari, which reports itself as a Mac with touch', () => {
    expect(shouldShowInstallHint({ ...base, userAgent: IPAD_SAFARI })).toBe(true)
  })

  it('hides on a real Mac, which has no touch', () => {
    expect(shouldShowInstallHint({ ...base, userAgent: IPAD_SAFARI, maxTouchPoints: 0 })).toBe(false)
  })

  it('hides on Android', () => {
    expect(shouldShowInstallHint({ ...base, userAgent: ANDROID_CHROME })).toBe(false)
  })

  it('hides in other iOS browsers and in-app browsers', () => {
    for (const userAgent of [IPHONE_CHROME, IPHONE_FIREFOX, IPHONE_INSTAGRAM]) {
      expect(shouldShowInstallHint({ ...base, userAgent })).toBe(false)
    }
  })

  it('hides once the app is installed', () => {
    expect(shouldShowInstallHint({ ...base, installed: true })).toBe(false)
  })

  it('hides after the member dismissed it', () => {
    expect(shouldShowInstallHint({ ...base, seen: true })).toBe(false)
  })
})
