interface NamedMember {
  id: string
  display_name: string
}

const byName = new Intl.Collator('es', { sensitivity: 'base' })
const byId = new Intl.Collator(undefined, { numeric: true })

/** Members by display name, A to Z, ignoring accents and case; equal names by id. The input is not changed. */
export function sortMembersByName<T extends NamedMember>(members: readonly T[]): T[] {
  return [...members].sort((a, b) => byName.compare(a.display_name, b.display_name) || byId.compare(a.id, b.id))
}
