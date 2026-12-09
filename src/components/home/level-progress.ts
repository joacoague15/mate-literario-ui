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
