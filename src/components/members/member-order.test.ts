import { describe, expect, it } from 'vitest'
import { sortMembersByName } from './member-order'

const member = (id: string, display_name: string) => ({ id, display_name })
const names = (members: { display_name: string }[]) => members.map((m) => m.display_name)

describe('sortMembersByName', () => {
  it('sorts A to Z ignoring accents and case', () => {
    const sorted = sortMembersByName([member('1', 'bruno'), member('2', 'Ángela'), member('3', 'Carla'), member('4', 'álvaro')])
    expect(names(sorted)).toEqual(['álvaro', 'Ángela', 'bruno', 'Carla'])
  })

  it('puts ñ after n, as in Spanish', () => {
    expect(names(sortMembersByName([member('1', 'Ñandú'), member('2', 'Oscar'), member('3', 'Nora')]))).toEqual(['Nora', 'Ñandú', 'Oscar'])
  })

  it('orders equal names by numeric id', () => {
    const sorted = sortMembersByName([member('10', 'Ana'), member('9', 'ana'), member('2', 'Ána')])
    expect(sorted.map((m) => m.id)).toEqual(['2', '9', '10'])
  })

  it('does not change the input', () => {
    const input = [member('1', 'Bruno'), member('2', 'Ana')]
    sortMembersByName(input)
    expect(names(input)).toEqual(['Bruno', 'Ana'])
  })
})
