import { describe, expect, it } from 'vitest'
import { formatOutOfFive, ratingLabel, scoreLabel, starFills } from './star-math'

describe('starFills', () => {
  it.each([
    [null, ['empty', 'empty', 'empty', 'empty', 'empty']],
    [1, ['half', 'empty', 'empty', 'empty', 'empty']],
    [2, ['full', 'empty', 'empty', 'empty', 'empty']],
    [7, ['full', 'full', 'full', 'half', 'empty']],
    [7.5, ['full', 'full', 'full', 'full', 'empty']],
    [8, ['full', 'full', 'full', 'full', 'empty']],
    [9, ['full', 'full', 'full', 'full', 'half']],
    [10, ['full', 'full', 'full', 'full', 'full']],
  ] as const)('fills %s points', (points, fills) => {
    expect(starFills(points)).toEqual(fills)
  })

  it('rounds an average down below the half point', () => {
    expect(starFills(7.4)).toEqual(['full', 'full', 'full', 'half', 'empty'])
  })
})

describe('formatOutOfFive', () => {
  it.each([
    [8, '4.0'],
    [7, '3.5'],
    [7.5, '3.8'],
    [10, '5.0'],
  ])('shows %s points as %s', (points, text) => {
    expect(formatOutOfFive(points)).toBe(text)
  })
})

describe('ratingLabel', () => {
  it('says nobody rated yet', () => {
    expect(ratingLabel({ average: null, count: 0 })).toBe('Sin rating todavía')
  })

  it('uses the singular for one rating', () => {
    expect(ratingLabel({ average: 8, count: 1 })).toBe('4.0 de 5, 1 rating')
  })

  it('uses the plural for several ratings', () => {
    expect(ratingLabel({ average: 7.5, count: 3 })).toBe('3.8 de 5, 3 ratings')
  })
})

describe('scoreLabel', () => {
  it.each([
    [7, '3.5 de 5'],
    [10, '5.0 de 5'],
  ])('says %s as %s', (score, text) => {
    expect(scoreLabel(score)).toBe(text)
  })
})
