import { apiFetch } from '@/api/client'
import type { components } from '@/api/schema'

type Schemas = components['schemas']

export function signUp(body: Schemas['SignUpRequest']): Promise<Schemas['Session']> {
  return apiFetch<Schemas['Session']>('/v1/users', { method: 'POST', body })
}

export function logIn(body: Schemas['LogInRequest']): Promise<Schemas['Session']> {
  return apiFetch<Schemas['Session']>('/v1/sessions', { method: 'POST', body })
}

export function logOut(token: string): Promise<void> {
  return apiFetch<void>('/v1/sessions/current', { method: 'DELETE', token })
}

export function getCurrentMember(token: string, signal?: AbortSignal): Promise<Schemas['User']> {
  return apiFetch<Schemas['User']>('/v1/users/me', { token, signal })
}
