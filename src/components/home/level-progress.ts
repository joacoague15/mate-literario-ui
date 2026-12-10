/** The server's rule: a member gains a level every 15 XP (`level = 1 + floor(total_xp / 15)`). */
export const XP_PER_LEVEL = 15

export interface LevelProgress {
  level: number
  nextLevel: number
  xp: number
  /** Total XP at which the next level starts. */
  threshold: number
  /** How full the bar is, from 0 to 1. */
  fraction: number
}

/** Total XP toward the next level's threshold. The level comes from the API, which owns the rule. */
export function levelProgress(totalXp: number, level: number): LevelProgress {
  const threshold = XP_PER_LEVEL * level
  return {
    level,
    nextLevel: level + 1,
    xp: totalXp,
    threshold,
    fraction: Math.min(1, Math.max(0, totalXp / threshold)),
  }
}

/**
 * Each level's card background, in order: level 1 is the first entry, and levels past the end
 * start over. The single place to change level colors. Literal class names so Tailwind generates them.
 */
export const LEVEL_COLOR_CLASSES = [
  'bg-level-gray',
  'bg-spine-beige',
  'bg-spine-sage',
  'bg-spine-periwinkle',
  'bg-spine-rose',
  'bg-spine-sky',
  'bg-spine-butter',
] as const

/** The card background for a level. A level below 1, which the API never sends, gets the first color. */
export function levelColorClass(level: number): (typeof LEVEL_COLOR_CLASSES)[number] {
  const index = Math.max(0, level - 1) % LEVEL_COLOR_CLASSES.length
  return LEVEL_COLOR_CLASSES[index]
}
