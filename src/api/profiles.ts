import { apiFetch } from '@/api/client'
import type { components } from '@/api/schema'

export type Profile = components['schemas']['Profile']

/** Any active member's profile, including the caller's own: display name, meetings attended, total XP, and level. */
export function getProfile(token: string | undefined, userId: string, signal?: AbortSignal): Promise<Profile> {
  return apiFetch<Profile>(`/v1/users/${encodeURIComponent(userId)}/profile`, { token, signal })
}
