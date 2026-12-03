import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  description: string
  action?: ReactNode
  headingLevel?: 'h2' | 'h3'
}

/** Says what is missing and what to do next. */
export function EmptyState({ title, description, action, headingLevel: Heading = 'h2' }: EmptyStateProps) {
  return (
    <section className="flex flex-col items-center px-8 pt-8 text-center">
      <Heading className="mb-2 text-xl font-medium">{title}</Heading>
      <p className="text-sm text-muted-foreground">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </section>
  )
}
