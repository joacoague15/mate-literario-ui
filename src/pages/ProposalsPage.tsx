import { EmptyState } from '@/components/states/EmptyState'

export function ProposalsPage() {
  return (
    <main className="flex flex-col pt-8">
      <h1 className="px-6 text-2xl font-bold">Propuestas</h1>
      <EmptyState title="Muy pronto" description="Acá vas a ver los libros propuestos y votarlos." />
    </main>
  )
}
