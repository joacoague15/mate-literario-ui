import { useQuery } from '@tanstack/react-query'
import { getBook, getBookRating } from '@/api/books'
import { getProposal } from '@/api/proposals'
import { getSession } from '@/lib/session'

/** The proposal, then its book and rating once the book id is known. */
export function useProposalPage(proposalId: string) {
  const proposal = useQuery({
    queryKey: ['proposal', proposalId],
    queryFn: ({ signal }) => getProposal(getSession()?.token, proposalId, signal),
  })
  const bookId = proposal.data?.book_id
  const book = useQuery({
    queryKey: ['book', bookId],
    queryFn: ({ signal }) => getBook(getSession()?.token, bookId ?? '', signal),
    enabled: bookId !== undefined,
  })
  const rating = useQuery({
    queryKey: ['rating', bookId],
    queryFn: ({ signal }) => getBookRating(getSession()?.token, bookId ?? '', signal),
    enabled: bookId !== undefined,
  })
  return { proposal, book, rating }
}
