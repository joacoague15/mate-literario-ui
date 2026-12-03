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

/** Spoken vote text for a spine: "1 voto", "3 votos, votaste". */
export function votesLabel(count: number, voted: boolean): string {
  const votes = count === 1 ? '1 voto' : `${count} votos`
  return voted ? `${votes}, votaste` : votes
}
