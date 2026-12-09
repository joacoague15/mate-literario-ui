import { describe, expect, it } from 'vitest'
import { twoDigits } from './two-digits'

describe('twoDigits', () => {
  it('pads zero to two digits', () => {
    expect(twoDigits(0)).toBe('00')
  })

  it('pads a single digit', () => {
    expect(twoDigits(6)).toBe('06')
  })

  it('leaves two digits as they are', () => {
    expect(twoDigits(12)).toBe('12')
  })

  it('never cuts longer counts', () => {
    expect(twoDigits(123)).toBe('123')
  })
})
