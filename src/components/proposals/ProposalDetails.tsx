import type { ReactNode } from 'react'
import type { components } from '@/api/schema'
import { Stars } from '@/components/proposals/Stars'
import { formatReadingDate } from '@/components/proposals/reading-date'
import { formatOutOfFive, ratingLabel, scoreLabel } from '@/components/proposals/star-math'
import { ErrorState } from '@/components/states/ErrorState'
import { Skeleton } from '@/components/states/Skeleton'

type Book = components['schemas']['Book']
type RatingSummary = components['schemas']['RatingSummary']
type RatingReview = components['schemas']['RatingReview']

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border py-2.5 text-sm uppercase">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right wrap-break-word text-foreground">{children}</dd>
    </div>
  )
}

interface RatingState {
  data: RatingSummary | undefined
  isError: boolean
  error: unknown
}

function RatingValue({ rating }: { rating: RatingState }) {
  if (rating.data) {
    const { average } = rating.data
    return (
      <span className="inline-flex items-center gap-3 normal-case">
        <Stars points={average} className="size-5.5" />
        <span aria-hidden="true" className="text-muted-foreground">
          {average === null ? 'Sin rating' : formatOutOfFive(average)}
        </span>
        <span className="sr-only">{ratingLabel(rating.data)}</span>
      </span>
    )
  }
  if (rating.isError) {
    return (
      <>
        <span aria-hidden="true">—</span>
        <span className="sr-only">no disponible</span>
      </>
    )
  }
  return <Skeleton className="ml-auto h-5 w-36" />
}

interface ProposalDetailsProps {
  book: Book
  /** The proposal's last reading day, `YYYY-MM-DD`, or `null` when not set. */
  endsOn: string | null
  rating: RatingState
}

/** Book, author, reading date, and the club's rating. */
export function ProposalDetails({ book, endsOn, rating }: ProposalDetailsProps) {
  const readingDate = formatReadingDate(endsOn)
  return (
    <dl className="px-6">
      <Row label="Libro:">{book.title}</Row>
      <Row label="Autor/a:">{book.author}</Row>
      <Row label="Fecha de lectura:">
        {readingDate ?? (
          <>
            <span aria-hidden="true">—</span>
            <span className="sr-only">sin fecha</span>
          </>
        )}
      </Row>
      <Row label="Rating:">
        <RatingValue rating={rating} />
      </Row>
    </dl>
  )
}

export function ProposalDetailsSkeleton() {
  return (
    <div className="flex flex-col gap-3 px-6">
      {['book', 'author', 'date', 'rating'].map((row) => (
        <Skeleton key={row} className="h-6 w-full" />
      ))}
    </div>
  )
}

function Review({ review }: { review: RatingReview }) {
  return (
    <li className="flex flex-col gap-1.5">
      <div className="flex items-center gap-3">
        <p className="min-w-0 text-lg wrap-break-word">{review.display_name}</p>
        {review.score === null ? null : (
          <>
            <Stars points={review.score} className="size-4" />
            <span className="sr-only">{scoreLabel(review.score)}</span>
          </>
        )}
      </div>
      {review.comment ? (
        <p className="text-sm whitespace-pre-line wrap-break-word">
          {review.comment.body}
          {review.comment.edited_at ? <span className="ml-1.5 text-xs text-faint">(editado)</span> : null}
        </p>
      ) : null}
    </li>
  )
}

interface ReviewsProps {
  rating: RatingState
  onRetry: () => void
}

/** Every active member's review, in the API's order. */
export function Reviews({ rating, onRetry }: ReviewsProps) {
  let content
  if (rating.data) {
    content =
      rating.data.reviews.length > 0 ? (
        <ul className="flex flex-col gap-6">
          {rating.data.reviews.map((review) => (
            <Review key={review.user_id} review={review} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Todavía nadie dejó una review.</p>
      )
  } else if (rating.isError) {
    content = <ErrorState error={rating.error} onRetry={onRetry} />
  } else {
    content = (
      <div role="status" className="flex flex-col gap-3">
        <span className="sr-only">Cargando reviews</span>
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-12 w-full" />
      </div>
    )
  }
  return (
    <section aria-labelledby="reviews-heading" className="mt-8 px-6">
      <h2 id="reviews-heading" className="sr-only">
        Reviews
      </h2>
      {content}
    </section>
  )
}
