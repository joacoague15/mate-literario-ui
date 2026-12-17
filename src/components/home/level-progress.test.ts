import { describe, expect, it } from 'vitest'
import { LEVEL_COLOR_CLASSES, LEVEL_ICONS, levelColorClass, levelIcon, levelProgress, XP_PER_LEVEL } from './level-progress'

describe('levelProgress', () => {
  it('uses 15 XP per level', () => {
    expect(XP_PER_LEVEL).toBe(15)
  })

  it.each([
    [0, 1, 0],
    [14, 1, 14],
    [15, 2, 0],
    [20, 2, 5],
    [29, 2, 14],
    [40, 3, 10],
  ])('shows %i XP at level %i as %i / 15', (totalXp, level, xpInLevel) => {
    expect(levelProgress(totalXp, level)).toEqual({
      level,
      nextLevel: level + 1,
      xpInLevel,
      xpForLevel: 15,
      fraction: xpInLevel / 15,
    })
  })

  it('stays empty when the total is below the level start', () => {
    expect(levelProgress(10, 2)).toMatchObject({ xpInLevel: 0, fraction: 0 })
  })

  it('stays full when the total is past the level end', () => {
    expect(levelProgress(40, 2)).toMatchObject({ xpInLevel: 15, fraction: 1 })
  })

  it('stays empty when the XP is negative', () => {
    expect(levelProgress(-3, 1)).toMatchObject({ xpInLevel: 0, fraction: 0 })
  })
})

describe('levelColorClass', () => {
  it.each([
    [1, 'bg-level-gray'],
    [2, 'bg-spine-beige'],
    [7, 'bg-spine-butter'],
    [8, 'bg-level-gray'],
    [9, 'bg-spine-beige'],
  ])('colors level %i with %s', (level, colorClass) => {
    expect(levelColorClass(level)).toBe(colorClass)
  })

  it('cycles through every color in order', () => {
    expect(LEVEL_COLOR_CLASSES.map((_, i) => levelColorClass(i + 1))).toEqual([...LEVEL_COLOR_CLASSES])
  })

  it('uses the first color for a level below 1', () => {
    expect(levelColorClass(0)).toBe('bg-level-gray')
  })
})

describe('levelIcon', () => {
  const [level1, level2] = LEVEL_ICONS

  it('has a distinct icon for levels 1 and 2', () => {
    expect(LEVEL_ICONS).toHaveLength(2)
    expect(level1).not.toBe(level2)
  })

  it.each([0, 1])('shows the level 1 icon at level %s', (level) => {
    expect(levelIcon(level)).toBe(level1)
  })

  it.each([2, 3, 10])('shows the level 2 icon at level %s', (level) => {
    expect(levelIcon(level)).toBe(level2)
  })
})
