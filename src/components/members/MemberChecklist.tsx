import { useId, useMemo } from 'react'
import { sortMembersByName } from '@/components/members/member-order'
import { Checkbox } from '@/components/ui/checkbox'

interface ChecklistMember {
  id: string
  display_name: string
}

interface MemberChecklistProps {
  members: readonly ChecklistMember[]
  isChecked: (memberId: string) => boolean
  isSaving: (memberId: string) => boolean
  onCheckedChange: (memberId: string, checked: boolean) => void
  /** The list's accessible name. */
  label: string
}

/** Members by name with a checkbox each. Presentational: the caller owns the data and what a tick means. */
export function MemberChecklist({ members, isChecked, isSaving, onCheckedChange, label }: MemberChecklistProps) {
  const idPrefix = useId()
  const sorted = useMemo(() => sortMembersByName(members), [members])

  return (
    <ul aria-label={label} className="flex flex-col">
      {sorted.map((member) => {
        const checkboxId = `${idPrefix}-${member.id}`
        return (
          <li key={member.id} className="border-surface-raised not-first:border-t">
            {/* The whole row is the label, so tapping the name toggles the box too. */}
            <label htmlFor={checkboxId} className="flex min-h-13 cursor-pointer items-center gap-3 py-1">
              <span className="min-w-0 flex-1 text-base wrap-break-word">{member.display_name}</span>
              {isSaving(member.id) ? <span className="text-xs text-faint">Guardando…</span> : null}
              <Checkbox
                id={checkboxId}
                checked={isChecked(member.id)}
                onCheckedChange={(checked) => onCheckedChange(member.id, checked === true)}
                className="size-6 rounded-[6px] border-2 border-muted-foreground bg-transparent focus-visible:ring-ring [&_svg]:size-4 [&_svg]:stroke-3"
              />
            </label>
          </li>
        )
      })}
    </ul>
  )
}
