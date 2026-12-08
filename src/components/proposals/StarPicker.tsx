import { Star } from 'lucide-react'
import type { Ref } from 'react'
import { formatOutOfFive, scoreLabel, starFills } from '@/components/proposals/star-math'
import { cn } from '@/lib/utils'

const STARS = [1, 2, 3, 4, 5]

interface StarPickerProps {
  value: number | null
  onChange: (score: number) => void
  error?: string
  /** Lands on the selected radio, or the first one when nothing is selected. */
  inputRef?: Ref<HTMLInputElement>
}

/**
 * Five large stars over ten visually hidden native radios (half star = 1 point),
 * so keyboard arrows, screen readers, and touch work as for any radio group.
 */
export function StarPicker({ value, onChange, error, inputRef }: StarPickerProps) {
  const fills = starFills(value)
  const focusTarget = value ?? 1
  return (
    <fieldset aria-describedby={error ? 'score-error' : undefined} className="flex flex-col gap-1">
      <legend className="sr-only">Tu rating</legend>
      <div className="flex items-center gap-4">
        <div className="inline-flex shrink-0 gap-1 rounded-lg has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring">
          {STARS.map((star, i) => (
            <span key={star} className="relative inline-block size-12">
              <Star aria-hidden="true" className="size-full fill-star-empty text-star-empty" strokeWidth={1.5} />
              {fills[i] === 'empty' ? null : (
                <Star
                  aria-hidden="true"
                  className={cn(
                    'absolute inset-0 size-full fill-star text-star',
                    fills[i] === 'half' && '[clip-path:inset(0_50%_0_0)]',
                  )}
                  strokeWidth={1.5}
                />
              )}
              {[star * 2 - 1, star * 2].map((score) => (
                <label
                  key={score}
                  className={cn('absolute inset-y-0 w-1/2 cursor-pointer', score % 2 === 1 ? 'left-0' : 'right-0')}
                >
                  <input
                    type="radio"
                    name="score"
                    value={score}
                    checked={value === score}
                    onChange={() => onChange(score)}
                    aria-label={scoreLabel(score)}
                    aria-invalid={error ? true : undefined}
                    ref={score === focusTarget ? inputRef : undefined}
                    className="sr-only"
                  />
                </label>
              ))}
            </span>
          ))}
        </div>
        <span aria-hidden="true" className="text-muted-foreground">
          {value === null ? 'Sin elegir' : formatOutOfFive(value)}
        </span>
      </div>
      {error ? (
        <p id="score-error" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}
