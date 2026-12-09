import { describe, expect, it } from 'vitest'
import { SPINE_COLOR_CLASSES, spineLook } from './spine-look'

const IDS = Array.from({ length: 500 }, (_, i) => String(i + 1))

describe('spineLook', () => {
  it('gives the same look for the same id', () => {
    expect(spineLook('42')).toEqual(spineLook('42'))
  })

  it('keeps every field in range', () => {
    for (const id of IDS) {
      const look = spineLook(id)
      expect(Number.isInteger(look.widthPct)).toBe(true)
      expect(look.widthPct).toBeGreaterThanOrEqual(76)
      expect(look.widthPct).toBeLessThanOrEqual(88)
      expect(Number.isInteger(look.offsetPct)).toBe(true)
      expect(look.offsetPct).toBeGreaterThanOrEqual(0)
      expect(look.offsetPct).toBeLessThanOrEqual(15)
      expect(look.widthPct + look.offsetPct).toBeLessThanOrEqual(99)
      expect(look.heightRem * 16).toBeGreaterThanOrEqual(32)
      expect(look.heightRem * 16).toBeLessThanOrEqual(74)
    }
  })

  it('uses all six spine colors', () => {
    const colors = new Set(IDS.map((id) => spineLook(id).colorClass))
    expect([...colors].sort()).toEqual([...SPINE_COLOR_CLASSES].sort())
  })
})
