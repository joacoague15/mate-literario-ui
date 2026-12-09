import { ProposeButton } from '@/components/proposals/ProposeSheet'
import { EmptyState } from '@/components/states/EmptyState'
import { Skeleton } from '@/components/states/Skeleton'

/** Prototype spine shapes, so loading looks like the pile it stands in for. */
const SKELETON_SPINES = [
  'w-[86%] ml-[6%] h-10',
  'w-[88%] ml-[9%] h-14',
  'w-[87%] ml-[4%] h-13',
  'w-[76%] ml-[12%] h-10',
  'w-[88%] ml-0 h-8',
  'w-[84%] ml-[15%] h-[70px]',
  'w-[87%] ml-[2%] h-10',
]

export function PileSkeleton({ label = 'Cargando propuestas' }: { label?: string }) {
  return (
    <div role="status" className="mt-6 flex flex-col gap-1 px-2">
      <span className="sr-only">{label}</span>
      {SKELETON_SPINES.map((shape) => (
        <Skeleton key={shape} className={shape} />
      ))}
    </div>
  )
}

const EMPTY_SHELF_SPINES = ['h-12', 'h-15', 'h-10']

export function EmptyPile({ onPropose }: { onPropose: () => void }) {
  return (
    <div className="pt-6">
      <div aria-hidden="true" className="mx-auto flex h-18 w-40 items-end justify-center gap-0.75 border-b-2 border-border">
        {EMPTY_SHELF_SPINES.map((height) => (
          <i key={height} className={`block w-3.5 rounded-t-xs border-[1.5px] border-b-0 border-dashed border-faint ${height}`} />
        ))}
      </div>
      <EmptyState
        title="Todavía no hay propuestas"
        description="Proponé el primer libro y sumás 2 pt. Los demás lo votan desde acá."
        action={<ProposeButton onClick={onPropose} label="Proponer un libro" />}
      />
    </div>
  )
}
