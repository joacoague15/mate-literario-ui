import { apiFetch } from '@/api/client'
import type { components } from '@/api/schema'

export type Attendance = components['schemas']['Attendance']
export type AttendanceList = components['schemas']['AttendanceList']

function attendancesPath(proposalId: string): string {
  return `/v1/proposals/${encodeURIComponent(proposalId)}/attendances`
}

/** Every confirmed attendance of a proposal, ordered by user id. Not paginated. */
export function listAttendances(token: string | undefined, proposalId: string, signal?: AbortSignal): Promise<AttendanceList> {
  return apiFetch<AttendanceList>(attendancesPath(proposalId), { token, signal })
}

/** Admins only. Idempotent: confirming an already confirmed member returns the existing attendance. */
export function confirmAttendance(token: string | undefined, proposalId: string, userId: string): Promise<Attendance> {
  return apiFetch<Attendance>(`${attendancesPath(proposalId)}/${encodeURIComponent(userId)}`, { method: 'PUT', token })
}

/** Admins only. Idempotent: un-confirming a member who is not confirmed changes nothing. */
export async function unconfirmAttendance(token: string | undefined, proposalId: string, userId: string): Promise<void> {
  await apiFetch<void>(`${attendancesPath(proposalId)}/${encodeURIComponent(userId)}`, { method: 'DELETE', token })
}
