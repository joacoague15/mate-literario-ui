import { describe, expect, it, vi } from 'vitest'
import {
  applyUpdate,
  checkForUpdatesWhenVisible,
  isUpdateReady,
  markUpdateReady,
  setApplyUpdate,
  subscribeToUpdate,
} from './app-update'

class FakeDocument extends EventTarget {
  visibilityState: DocumentVisibilityState = 'hidden'

  show(state: DocumentVisibilityState): void {
    this.visibilityState = state
    this.dispatchEvent(new Event('visibilitychange'))
  }
}

describe('update state', () => {
  it('tells listeners when an update is ready, until they unsubscribe', () => {
    const heard = vi.fn()
    const gone = vi.fn()
    subscribeToUpdate(heard)
    subscribeToUpdate(gone)()
    markUpdateReady()
    expect(isUpdateReady()).toBe(true)
    expect(heard).toHaveBeenCalledTimes(1)
    expect(gone).not.toHaveBeenCalled()
  })

  it('applies the update with the function the registration provided', () => {
    const reload = vi.fn()
    setApplyUpdate(reload)
    applyUpdate()
    expect(reload).toHaveBeenCalledTimes(1)
  })
})

describe('checkForUpdatesWhenVisible', () => {
  it('checks for a new version when the app comes back to the foreground', () => {
    const target = new FakeDocument()
    const registration = { update: vi.fn(() => Promise.resolve()) }
    checkForUpdatesWhenVisible(registration, target)
    target.show('hidden')
    expect(registration.update).not.toHaveBeenCalled()
    target.show('visible')
    expect(registration.update).toHaveBeenCalledTimes(1)
  })

  it('stops checking after unsubscribe', () => {
    const target = new FakeDocument()
    const registration = { update: vi.fn(() => Promise.resolve()) }
    checkForUpdatesWhenVisible(registration, target)()
    target.show('visible')
    expect(registration.update).not.toHaveBeenCalled()
  })
})
