import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'
import { ApiError } from '@/api/client'
import { FormErrorAlert, SubmitButton } from '@/components/auth/AuthFormParts'
import {
  reviewErrorMessage,
  reviewFormErrors,
  reviewSuccessMessage,
  saveReview,
  type MyReview,
  type ReviewErrors,
  type ReviewValues,
} from '@/components/proposals/review-form'
import { StarPicker } from '@/components/proposals/StarPicker'
import { getSession } from '@/lib/session'
import { showToast } from '@/lib/toast'

interface ReviewFormProps {
  bookId: string
  /**
   * Read once on mount: it seeds the values and decides how the save branches, so a background
   * refetch neither overwrites what I'm typing nor changes which comment the save writes.
   */
  existing: MyReview | null
  onSaved: () => void
}

export function ReviewForm({ bookId, existing, onSaved }: ReviewFormProps) {
  const queryClient = useQueryClient()
  const [seed] = useState(existing)
  const [values, setValues] = useState<ReviewValues>(() => ({ score: seed?.score ?? null, text: seed?.body ?? '' }))
  const [errors, setErrors] = useState<ReviewErrors>({})
  const scoreInput = useRef<HTMLInputElement | null>(null)
  const textInput = useRef<HTMLTextAreaElement | null>(null)

  const mutation = useMutation({
    mutationFn: ({ score, text }: { score: number; text: string }) =>
      saveReview(getSession()?.token, { bookId, score, text, existing: seed }),
    onSuccess: ({ firstReview }) => {
      void queryClient.invalidateQueries({ queryKey: ['rating', bookId] })
      showToast(reviewSuccessMessage(firstReview))
      onSaved()
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'already_commented') {
        void queryClient.invalidateQueries({ queryKey: ['rating', bookId] })
      }
    },
  })

  function setScore(score: number) {
    setValues((current) => ({ ...current, score }))
    setErrors((current) => (current.score ? { ...current, score: undefined } : current))
  }

  function setText(text: string) {
    setValues((current) => ({ ...current, text }))
    setErrors((current) => (current.text ? { ...current, text: undefined } : current))
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mutation.isPending) return
    mutation.reset()
    const found = reviewFormErrors(values, { hasComment: seed?.commentId != null })
    setErrors(found)
    if (found.score) {
      scoreInput.current?.focus()
      return
    }
    if (found.text) {
      textInput.current?.focus()
      return
    }
    if (values.score === null) return
    mutation.mutate({ score: values.score, text: values.text })
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <FormErrorAlert message={mutation.isError ? reviewErrorMessage(mutation.error) : null} />
      <StarPicker value={values.score} onChange={setScore} error={errors.score} inputRef={scoreInput} />
      <div className="flex flex-col gap-2">
        <label htmlFor="review-text" className="text-sm text-muted-foreground">
          Tu review (opcional)
        </label>
        <textarea
          id="review-text"
          ref={textInput}
          rows={6}
          maxLength={5000}
          value={values.text}
          onChange={(event) => setText(event.target.value)}
          aria-invalid={errors.text ? true : undefined}
          aria-describedby={errors.text ? 'review-text-error' : undefined}
          className="rounded-2xl border border-input bg-transparent px-5 py-4 text-base text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring aria-invalid:border-destructive"
        />
        {errors.text ? (
          <p id="review-text-error" className="text-sm text-destructive">
            {errors.text}
          </p>
        ) : null}
      </div>
      <SubmitButton pending={mutation.isPending}>{mutation.isPending ? 'Guardando' : 'Guardar'}</SubmitButton>
    </form>
  )
}
