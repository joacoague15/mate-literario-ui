import { Plus } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { BookCover, BookCoverSkeleton } from '@/components/proposals/BookCover'
import { ProposalDetails, ProposalDetailsSkeleton, Reviews } from '@/components/proposals/ProposalDetails'
import { canReview, myReview } from '@/components/proposals/review-form'
import { spineLook } from '@/components/proposals/spine-look'
import { useProposalPage } from '@/components/proposals/useProposalPage'
import { BrandHeader } from '@/components/shell/BrandHeader'
import { ErrorState } from '@/components/states/ErrorState'
import { BOOK_NOT_READ_MESSAGE } from '@/lib/error-messages'
import { useSession } from '@/lib/session'

export function ProposalPage() {
  const { id = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const userId = useSession()?.user.id
  const { proposal, book, rating } = useProposalPage(id)
  // "Dejar review" until the rating shows an entry of mine.
  const hasMyReview = rating.data ? myReview(rating.data, userId) !== null : false

  // Back through history keeps the pile's scroll position; a direct visit has no in-app history.
  const goBack = () => {
    if (location.key !== 'default') void navigate(-1)
    else void navigate('/proposals')
  }

  let content
  if (proposal.data && book.data) {
    content = (
      <>
        <h1 className="sr-only">{book.data.title}</h1>
        <BookCover
          key={book.data.cover_url ?? 'none'}
          title={book.data.title}
          author={book.data.author}
          coverUrl={book.data.cover_url}
          placeholderClass={spineLook(proposal.data.id).colorClass}
        />
        <ProposalDetails book={book.data} endsOn={proposal.data.ends_on} rating={rating} />
        {canReview(proposal.data.status) ? (
          <Link
            to={`/proposals/${encodeURIComponent(id)}/review`}
            className="mx-6 mt-8 inline-flex h-13 items-center justify-center gap-2 rounded-full bg-primary px-6 text-base font-medium text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            {hasMyReview ? 'Editar tu review' : 'Dejar review'}
            <Plus aria-hidden="true" className="size-5.5" strokeWidth={1.6} />
          </Link>
        ) : (
          <p className="mx-6 mt-8 text-center text-sm text-muted-foreground">{BOOK_NOT_READ_MESSAGE}</p>
        )}
        <Reviews rating={rating} onRetry={() => void rating.refetch()} />
      </>
    )
  } else if ((proposal.isError && !proposal.isFetching) || (book.isError && !book.isFetching)) {
    const failed = proposal.isError ? proposal : book
    content = (
      <>
        <h1 className="sr-only">Propuesta</h1>
        <div className="flex flex-col items-center gap-2 px-6 pt-8">
          <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />
          <Link
            to="/proposals"
            className="inline-flex min-h-11 items-center rounded-sm text-sm underline underline-offset-3 outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            Volver a propuestas
          </Link>
        </div>
      </>
    )
  } else {
    content = (
      <div role="status">
        <span className="sr-only">Cargando propuesta</span>
        <BookCoverSkeleton />
        <ProposalDetailsSkeleton />
      </div>
    )
  }

  return (
    <main className="flex flex-col">
      <BrandHeader onBack={goBack} />
      {content}
    </main>
  )
}
