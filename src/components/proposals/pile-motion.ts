/** The source of truth for the spine pile's slide-in animation (prototypes/pile-animation.html). */
export const PILE_MOTION = {
  /** Which sides a book can slide in from. Each book picks one, fixed by its id. */
  sides: ['left', 'right'],
  /** How far off its resting place a book starts, as a share of its own width. */
  distancePct: 115,
  /** Books below the first screen: once a book's row enters the screen, it waits `delayMs`, then slides in. */
  timed: {
    delayMs: 200,
    /** Each book picks a duration in this range. */
    durationMs: { min: 380, max: 720 },
  },
  /** Books visible when the pile first shows slide in on their own, top to bottom. */
  intro: {
    /** Each book picks a duration in this range. */
    durationMs: { min: 380, max: 720 },
    /** Delay between one book and the next. */
    staggerMs: 70,
  },
  /** Starting opacity, so a book fades in a little while it slides. 1 = no fade. */
  fromOpacity: 0.2,
  /** Ease-out: fast start, soft landing. */
  easing: 'cubic-bezier(0.22, 0.9, 0.3, 1)',
} as const
