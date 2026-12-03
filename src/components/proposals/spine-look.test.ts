import { describe, expect, it } from 'vitest'
import { SPINE_COLOR_CLASSES, spineLook, votesLabel } from './spine-look'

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

describe('votesLabel', () => {
  it('says zero votes in the plural', () => {
    expect(votesLabel(0, false)).toBe('0 votos')
  })

  it('says one vote in the singular', () => {
    expect(votesLabel(1, false)).toBe('1 voto')
  })

  it('says many votes in the plural', () => {
    expect(votesLabel(7, false)).toBe('7 votos')
  })

  it('adds my vote', () => {
    expect(votesLabel(1, true)).toBe('1 voto, votaste')
    expect(votesLabel(3, true)).toBe('3 votos, votaste')
  })
})
