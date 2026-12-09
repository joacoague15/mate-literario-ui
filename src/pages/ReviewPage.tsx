import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { canReview, myReview } from '@/components/proposals/review-form'
import { ReviewForm } from '@/components/proposals/ReviewForm'
import { useProposalPage } from '@/components/proposals/useProposalPage'
import { BrandHeader } from '@/components/shell/BrandHeader'
import { ErrorState } from '@/components/states/ErrorState'
import { Skeleton } from '@/components/states/Skeleton'
import { BOOK_NOT_READ_MESSAGE } from '@/lib/error-messages'
import { useSession } from '@/lib/session'

export function ReviewPage() {
  const { id = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const userId = useSession()?.user.id
  const { proposal, book, rating } = useProposalPage(id)
  const proposalPath = `/proposals/${encodeURIComponent(id)}`

  // Back to the proposal page; a direct visit has no in-app history to go back through.
  const goBack = () => {
    if (location.key !== 'default') void navigate(-1)
    else void navigate(proposalPath, { replace: true })
  }

  const failed = [proposal, book, rating].find((query) => query.isError && !query.isFetching)

  let content
  if (proposal.data && !canReview(proposal.data.status)) {
    // A direct visit or stale link to a book the club hasn't read: saving would get 409 book_not_read.
    content = (
      <div className="flex flex-col items-start gap-2">
        <p className="text-sm text-muted-foreground">{BOOK_NOT_READ_MESSAGE}</p>
        <Link
          to={proposalPath}
          className="inline-flex min-h-11 items-center rounded-sm text-sm underline underline-offset-3 outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          Volver
        </Link>
      </div>
    )
  } else if (proposal.data && book.data && rating.data) {
    content = (
      <>
        <p className="-mt-4 text-sm wrap-break-word text-muted-foreground">{book.data.title}</p>
        {/* Mounted once the rating has loaded, so the prefill is right and later refetches don't reset it. */}
        <ReviewForm bookId={book.data.id} existing={myReview(rating.data, userId)} onSaved={goBack} />
      </>
    )
  } else if (failed) {
    content = (
      <div className="flex flex-col items-center gap-2 pt-2">
        <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />
        <Link
          to={proposalPath}
          className="inline-flex min-h-11 items-center rounded-sm text-sm underline underline-offset-3 outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          Volver
        </Link>
      </div>
    )
  } else {
    content = (
      <div role="status" className="-mt-4 flex flex-col gap-6">
        <span className="sr-only">Cargando</span>
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    )
  }

  return (
    <main className="flex flex-col">
      <BrandHeader onBack={goBack} />
      <div className="flex flex-col gap-6 px-6 pt-4">
        <h1 className="text-xl font-medium">Tu review</h1>
        {content}
      </div>
    </main>
  )
}
