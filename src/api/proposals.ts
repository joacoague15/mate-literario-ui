import { apiFetch } from '@/api/client'
import type { components } from '@/api/schema'

export type Proposal = components['schemas']['Proposal']

/** A proposal in any status, with its vote count and whether the caller voted. */
export function getProposal(token: string | undefined, proposalId: string, signal?: AbortSignal): Promise<Proposal> {
  return apiFetch<Proposal>(`/v1/proposals/${encodeURIComponent(proposalId)}`, { token, signal })
}
