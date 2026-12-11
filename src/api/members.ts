import { apiFetch } from '@/api/client'
import type { components } from '@/api/schema'

export type Member = components['schemas']['User']
export type MemberPage = components['schemas']['MemberPage']

/** One page of active members, ordered by id. Admins only (`403 forbidden` otherwise). */
export function listMembers(
  token: string | undefined,
  query: { limit?: number; cursor?: string } = {},
  signal?: AbortSignal,
): Promise<MemberPage> {
  const params = new URLSearchParams()
  if (query.limit !== undefined) params.set('limit', String(query.limit))
  if (query.cursor !== undefined) params.set('cursor', query.cursor)
  const search = params.size > 0 ? `?${params}` : ''
  return apiFetch<MemberPage>(`/v1/users${search}`, { token, signal })
}

/** Every active member, in API order, following `next_cursor` 100 at a time (the API maximum). */
export async function listAllMembers(token: string | undefined, signal?: AbortSignal): Promise<Member[]> {
  const members: Member[] = []
  let cursor: string | undefined
  do {
    const page = await listMembers(token, { limit: 100, cursor }, signal)
    members.push(...page.users)
    cursor = page.next_cursor ?? undefined
  } while (cursor !== undefined)
  return members
}
