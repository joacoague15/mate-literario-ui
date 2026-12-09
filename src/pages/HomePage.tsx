import { LevelCard } from '@/components/home/LevelCard'
import { ReadingPile } from '@/components/home/ReadingPile'
import { BrandHeader } from '@/components/shell/BrandHeader'

export function HomePage() {
  return (
    <main className="flex flex-col pb-12">
      <BrandHeader />
      <h1 className="sr-only">Inicio</h1>
      <LevelCard />
      <ReadingPile />
    </main>
  )
}
