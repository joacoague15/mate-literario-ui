import { describe, expect, it, vi } from 'vitest'
import { subscribeToOnline } from './online'

describe('subscribeToOnline', () => {
  it('calls back when the device goes offline and online', () => {
    const target = new EventTarget()
    const onChange = vi.fn()
    subscribeToOnline(onChange, target)
    target.dispatchEvent(new Event('offline'))
    target.dispatchEvent(new Event('online'))
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('ignores other events', () => {
    const target = new EventTarget()
    const onChange = vi.fn()
    subscribeToOnline(onChange, target)
    target.dispatchEvent(new Event('focus'))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('stops after unsubscribe', () => {
    const target = new EventTarget()
    const onChange = vi.fn()
    const unsubscribe = subscribeToOnline(onChange, target)
    unsubscribe()
    target.dispatchEvent(new Event('offline'))
    target.dispatchEvent(new Event('online'))
    expect(onChange).not.toHaveBeenCalled()
  })
})
