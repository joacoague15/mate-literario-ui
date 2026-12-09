import { describe, expect, it } from 'vitest'
import { levelProgress, XP_PER_LEVEL } from './level-progress'

describe('levelProgress', () => {
  it('uses 15 XP per level', () => {
    expect(XP_PER_LEVEL).toBe(15)
  })

  it.each([
    [0, 1, 15, 0],
    [10, 1, 15, 10 / 15],
    [14, 1, 15, 14 / 15],
    [25, 2, 30, 25 / 30],
    [34, 3, 45, 34 / 45],
  ])('puts %i XP at level %i toward %i', (xp, level, threshold, fraction) => {
    expect(levelProgress(xp, level)).toEqual({ level, nextLevel: level + 1, xp, threshold, fraction })
  })

  it('keeps the bar full when the XP is past the threshold', () => {
    expect(levelProgress(40, 2).fraction).toBe(1)
  })

  it('keeps the bar empty when the XP is negative', () => {
    expect(levelProgress(-3, 1).fraction).toBe(0)
  })
})
