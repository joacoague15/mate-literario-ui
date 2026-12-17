import mateLevel1Icon from '@/assets/mate-level-1-icon.svg'
import mateLevel2Icon from '@/assets/mate-level-2-icon.svg'

/** The server's rule: a member gains a level every 15 XP (`level = 1 + floor(total_xp / 15)`). */
export const XP_PER_LEVEL = 15

export interface LevelProgress {
  level: number
  nextLevel: number
  /** XP earned since the current level started, from 0 to `xpForLevel`. */
  xpInLevel: number
  /** XP each level takes. */
  xpForLevel: number
  /** How full the bar is, from 0 to 1. */
  fraction: number
}

/**
 * XP earned within the current level, out of the XP a level takes: 20 XP at level 2 is 5 / 15.
 * The level comes from the API, which owns the rule; this only works out where that level starts.
 */
export function levelProgress(totalXp: number, level: number): LevelProgress {
  const levelStart = XP_PER_LEVEL * (level - 1)
  // Kept in range in case the total and the level ever disagree.
  const xpInLevel = Math.min(XP_PER_LEVEL, Math.max(0, totalXp - levelStart))
  return {
    level,
    nextLevel: level + 1,
    xpInLevel,
    xpForLevel: XP_PER_LEVEL,
    fraction: xpInLevel / XP_PER_LEVEL,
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

/**
 * Each level's mate icon, in order: level 1 is the first entry. Levels past the end keep the last
 * icon (unlike colors, icons do not start over). The single place to add a level icon.
 */
export const LEVEL_ICONS = [mateLevel1Icon, mateLevel2Icon] as const

/** The mate icon for a level. A level below 1, which the API never sends, gets the first icon. */
export function levelIcon(level: number): string {
  const index = Math.min(Math.max(0, level - 1), LEVEL_ICONS.length - 1)
  return LEVEL_ICONS[index]
}
