import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { BookCover, BookCoverSkeleton } from '@/components/proposals/BookCover'
import { ProposalDetails, ProposalDetailsSkeleton, Reviews } from '@/components/proposals/ProposalDetails'
import { spineLook } from '@/components/proposals/spine-look'
import { useProposalPage } from '@/components/proposals/useProposalPage'
import { BrandHeader } from '@/components/shell/BrandHeader'
import { ErrorState } from '@/components/states/ErrorState'

export function ProposalPage() {
  const { id = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { proposal, book, rating } = useProposalPage(id)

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
        <ProposalDetails book={book.data} rating={rating} />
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
