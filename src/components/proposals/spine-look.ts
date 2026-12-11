import { PILE_MOTION } from '@/components/proposals/pile-motion'

/** Literal class names so Tailwind generates them. */
export const SPINE_COLOR_CLASSES = [
  'bg-spine-beige',
  'bg-spine-sage',
  'bg-spine-periwinkle',
  'bg-spine-rose',
  'bg-spine-sky',
  'bg-spine-butter',
] as const

/** Spine heights from the prototype, in px. */
const SPINE_HEIGHTS_PX = [32, 38, 40, 40, 40, 52, 54, 56, 74] as const

export interface SpineLook {
  colorClass: (typeof SPINE_COLOR_CLASSES)[number]
  widthPct: number
  offsetPct: number
  heightRem: number
}

/** 32-bit FNV-1a. */
function hash(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

export interface SpineMotion {
  side: (typeof PILE_MOTION.sides)[number]
  introDurationMs: number
  timedDurationMs: number
}

/** An integer in [min, max], spread by the low digits of a hash. */
function pick(h: number, range: { min: number; max: number }): number {
  return Math.round(range.min + ((h % 1000) / 999) * (range.max - range.min))
}

/** A spine's slide-in side and speeds, fixed by the proposal id like its look. */
export function spineMotion(id: string): SpineMotion {
  const h = hash(`${id}:motion`)
  return {
    side: PILE_MOTION.sides[h % PILE_MOTION.sides.length],
    introDurationMs: pick(h >>> 14, PILE_MOTION.intro.durationMs),
    timedDurationMs: pick(h >>> 14, PILE_MOTION.timed.durationMs),
  }
}

/** A spine's look, fixed by the proposal id so it never reshuffles on refetch or when more pages load. */
export function spineLook(id: string): SpineLook {
  const h = hash(id)
  const widthPct = 76 + ((h >>> 3) % 13)
  const maxOffset = Math.min(15, 99 - widthPct)
  return {
    colorClass: SPINE_COLOR_CLASSES[h % SPINE_COLOR_CLASSES.length],
    widthPct,
    offsetPct: (h >>> 8) % (maxOffset + 1),
    heightRem: SPINE_HEIGHTS_PX[(h >>> 13) % SPINE_HEIGHTS_PX.length] / 16,
  }
}
