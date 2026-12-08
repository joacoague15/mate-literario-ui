import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getToast, showToast, subscribeToast, TOAST_DURATION_MS } from './toast'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.runAllTimers()
  vi.useRealTimers()
})

describe('showToast', () => {
  it('sets the message', () => {
    showToast('Guardamos tu review.')
    expect(getToast()?.message).toBe('Guardamos tu review.')
  })

  it('clears the toast after 4 s', () => {
    showToast('Guardamos tu review.')
    vi.advanceTimersByTime(TOAST_DURATION_MS - 1)
    expect(getToast()).not.toBeNull()
    vi.advanceTimersByTime(1)
    expect(getToast()).toBeNull()
  })

  it('replaces the current toast and restarts the timer', () => {
    showToast('Primera')
    const first = getToast()
    vi.advanceTimersByTime(3000)
    showToast('Segunda')
    expect(getToast()?.message).toBe('Segunda')
    expect(getToast()?.id).not.toBe(first?.id)
    vi.advanceTimersByTime(3000)
    expect(getToast()?.message).toBe('Segunda')
    vi.advanceTimersByTime(1000)
    expect(getToast()).toBeNull()
  })

  it('notifies subscribers on show and hide, until they unsubscribe', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeToast(listener)
    showToast('Hola')
    expect(listener).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(TOAST_DURATION_MS)
    expect(listener).toHaveBeenCalledTimes(2)
    unsubscribe()
    showToast('Chau')
    expect(listener).toHaveBeenCalledTimes(2)
  })
})
