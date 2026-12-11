import { describe, expect, it } from 'vitest'
import { PILE_MOTION } from './pile-motion'
import { SPINE_COLOR_CLASSES, spineLook, spineMotion } from './spine-look'

const IDS = Array.from({ length: 500 }, (_, i) => String(i + 1))

describe('spineLook', () => {
  it('gives the same look for the same id', () => {
    expect(spineLook('42')).toEqual(spineLook('42'))
  })

  it('keeps the looks spines already have', () => {
    expect(spineLook('1')).toEqual({ colorClass: 'bg-spine-sky', widthPct: 78, offsetPct: 7, heightRem: 2.375 })
    expect(spineLook('42')).toEqual({ colorClass: 'bg-spine-butter', widthPct: 82, offsetPct: 5, heightRem: 2.5 })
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

describe('spineMotion', () => {
  it('gives the same motion for the same id', () => {
    expect(spineMotion('42')).toEqual(spineMotion('42'))
  })

  it('uses both sides across ids', () => {
    const sides = new Set(IDS.map((id) => spineMotion(id).side))
    expect([...sides].sort()).toEqual([...PILE_MOTION.sides].sort())
  })

  it('keeps both durations as integers in their ranges', () => {
    const { intro, timed } = PILE_MOTION
    for (const id of IDS) {
      const motion = spineMotion(id)
      expect(Number.isInteger(motion.introDurationMs)).toBe(true)
      expect(motion.introDurationMs).toBeGreaterThanOrEqual(intro.durationMs.min)
      expect(motion.introDurationMs).toBeLessThanOrEqual(intro.durationMs.max)
      expect(Number.isInteger(motion.timedDurationMs)).toBe(true)
      expect(motion.timedDurationMs).toBeGreaterThanOrEqual(timed.durationMs.min)
      expect(motion.timedDurationMs).toBeLessThanOrEqual(timed.durationMs.max)
    }
  })

  it('gives books different speeds', () => {
    const durations = new Set(IDS.map((id) => spineMotion(id).introDurationMs))
    expect(durations.size).toBeGreaterThan(50)
  })
})
