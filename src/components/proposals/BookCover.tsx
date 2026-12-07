import { useState } from 'react'
import { Skeleton } from '@/components/states/Skeleton'
import { cn } from '@/lib/utils'

const BOX = 'mx-auto mt-6 mb-8 aspect-[2/3] w-[70%] rounded-xs'

interface BookCoverProps {
  title: string
  author: string
  coverUrl: string | null
  /** The proposal's spine color, so a book without a cover matches its spine. */
  placeholderClass: string
}

/** Give it `key={coverUrl}` so a new address gets a fresh load attempt. */
export function BookCover({ title, author, coverUrl, placeholderClass }: BookCoverProps) {
  const [failed, setFailed] = useState(false)

  if (coverUrl && !failed) {
    return (
      <img
        src={coverUrl}
        alt={`Tapa de ${title}`}
        referrerPolicy="no-referrer"
        decoding="async"
        onError={() => setFailed(true)}
        className={cn(BOX, 'block object-cover')}
      />
    )
  }
  return (
    <div
      aria-hidden="true"
      className={cn(BOX, 'flex flex-col items-center justify-center gap-2 px-6 text-center text-spine-ink', placeholderClass)}
    >
      <p className="text-xl leading-tight font-medium wrap-break-word">{title}</p>
      <p className="text-sm wrap-break-word">{author}</p>
    </div>
  )
}

export function BookCoverSkeleton() {
  return <Skeleton className={BOX} />
}
