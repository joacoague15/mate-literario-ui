import { apiFetch } from '@/api/client'
import type { components } from '@/api/schema'

type Schemas = components['schemas']
export type Comment = Schemas['Comment']

/** Author only. Sets `edited_at` even when the body is unchanged. */
export function updateComment(token: string | undefined, commentId: string, body: Schemas['CommentRequest']): Promise<Comment> {
  return apiFetch<Comment>(`/v1/comments/${encodeURIComponent(commentId)}`, { method: 'PUT', body, token })
}
