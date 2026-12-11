import { useLayoutEffect, useRef } from 'react'
import { PILE_MOTION } from '@/components/proposals/pile-motion'

/**
 * Drives the pile's slide-in by marking each row with `data-pile-motion` (styled in index.css):
 * - `intro`: on screen when the pile first renders; slides in, top to bottom, staggered.
 * - `waiting`: anywhere else, or added later; parked off to its side until the row enters the screen.
 * - `timed`: a waiting row that entered the screen; slides in after `PILE_MOTION.timed.delayMs`, once.
 * The attribute is not in JSX, so re-renders keep it; rows are keyed by proposal id, so a book never replays.
 */
export function usePileMotion(entries: readonly unknown[]) {
  const pileRef = useRef<HTMLOListElement>(null)
  const observerRef = useRef<IntersectionObserver | null>(null)
  const introDone = useRef(false)

  // One observer per pile; a waiting row starts its slide the first time it enters the screen.
  useLayoutEffect(() => {
    const observer = new IntersectionObserver((observed) => {
      for (const { target, isIntersecting } of observed) {
        if (!isIntersecting || !(target instanceof HTMLElement) || target.dataset.pileMotion !== 'waiting') continue
        target.dataset.pileMotion = 'timed'
        observer.unobserve(target)
      }
    })
    observerRef.current = observer
    return () => {
      observer.disconnect()
      observerRef.current = null
    }
  }, [])

  // Classify new rows before paint, so an on-screen book never shows at rest and then jumps aside.
  useLayoutEffect(() => {
    const pile = pileRef.current
    const observer = observerRef.current
    if (!pile || !observer) return
    const isFirstScreen = !introDone.current
    let introIndex = 0
    for (const row of pile.children) {
      if (!(row instanceof HTMLElement)) continue
      const state = row.dataset.pileMotion
      // Waiting rows are observed again in case the observer was recreated (StrictMode remounts effects).
      if (state === 'waiting') observer.observe(row)
      if (state) continue
      if (isFirstScreen && row.getBoundingClientRect().top < window.innerHeight) {
        row.style.setProperty('--pile-delay', `${introIndex++ * PILE_MOTION.intro.staggerMs}ms`)
        row.dataset.pileMotion = 'intro'
      } else {
        row.dataset.pileMotion = 'waiting'
        observer.observe(row)
      }
    }
    if (pile.children.length > 0) introDone.current = true
  }, [entries])

  return pileRef
}
