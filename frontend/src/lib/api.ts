import type { Archetype, InterviewState } from './types'
import type { AssistantResult, Inbox, Insights, OfferIdea, Promo, SiteDoc, SiteState } from '../website/types'

export const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || 'http://localhost:8000'
const BASE = API_BASE

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: init?.body instanceof FormData ? init.headers : { 'Content-Type': 'application/json', ...init?.headers },
    })
  } catch {
    throw new ApiError(0, "Can't reach the server. Is the backend running?")
  }
  if (!res.ok) {
    let msg = `Something went wrong (${res.status})`
    try {
      const body = await res.json()
      if (typeof body.detail === 'string') msg = body.detail
      else if (Array.isArray(body.detail)) msg = body.detail[0]?.msg ?? msg
    } catch { /* ignore */ }
    throw new ApiError(res.status, msg)
  }
  return res.json() as Promise<T>
}

const post = <T,>(path: string, body?: unknown) => req<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) })

export const api = {
  // Onboarding (phase 1)
  meta: () => req<{ ai_mode: 'groq' | 'offline'; archetypes: Archetype[] }>('/api/meta'),
  start: (opener: string) => req<InterviewState>('/api/interview/start', { method: 'POST', body: JSON.stringify({ opener }) }),
  state: (id: string) => req<InterviewState>(`/api/interview/${id}`),
  answer: (id: string, turn_id: number, value: unknown, skip = false) =>
    req<InterviewState>(`/api/interview/${id}/answer`, { method: 'POST', body: JSON.stringify({ turn_id, value, skip }) }),
  revisit: (id: string, key: string) => req<InterviewState>(`/api/interview/${id}/slot/${key}`),
  archetype: (id: string, archetype: string) =>
    req<InterviewState>(`/api/interview/${id}/archetype`, { method: 'POST', body: JSON.stringify({ archetype }) }),
  identity: (id: string, body: { name?: string; one_liner?: string }) =>
    req<InterviewState>(`/api/interview/${id}/identity`, { method: 'PATCH', body: JSON.stringify(body) }),
  transcribe: (blob: Blob) => {
    const fd = new FormData()
    fd.append('file', blob, 'voice.webm')
    return req<{ text: string }>('/api/transcribe', { method: 'POST', body: fd })
  },

  // Website (phase 2)
  generate: (id: string) => post<SiteState>(`/api/sites/${id}/generate`),
  site: (id: string) => req<SiteState>(`/api/sites/${id}`),
  assistant: (id: string, message: string) => post<AssistantResult>(`/api/sites/${id}/assistant`, { message }),
  editSection: (id: string, section: string, message: string) => post<AssistantResult>(`/api/sites/${id}/sections/${section}/edit`, { message }),
  propose: (id: string, ops: unknown[], summary: string, kind: 'update' | 'design' = 'update') => post<AssistantResult>(`/api/sites/${id}/propose`, { ops, summary, kind }),
  apply: (id: string, pid: number) => post<SiteState>(`/api/sites/${id}/proposals/${pid}/apply`),
  discard: (id: string, pid: number) => post<{ ok: boolean }>(`/api/sites/${id}/proposals/${pid}/discard`),
  direct: (id: string, ops: unknown[], note: string) => post<SiteState>(`/api/sites/${id}/direct`, { ops, note }),
  undo: (id: string) => post<SiteState>(`/api/sites/${id}/undo`),
  publish: (id: string) => post<SiteState>(`/api/sites/${id}/publish`),
  insights: (id: string, ai = false) => req<Insights>(`/api/sites/${id}/insights${ai ? '?ai=true' : ''}`),
  offerIdeas: (id: string, goal: string) => post<{ ideas: OfferIdea[]; source: string }>(`/api/sites/${id}/offers/ideas`, { goal }),
  marketing: (id: string, subject: string) => post<Promo>(`/api/sites/${id}/marketing`, { subject }),
  images: (id: string, q: string) => req<{ library: (import('../website/types').Img & { full: string })[]; uploads: import('../website/types').Img[] }>(`/api/sites/${id}/images?q=${encodeURIComponent(q)}`),
  upload: (id: string, file: Blob) => {
    const fd = new FormData()
    fd.append('file', file, 'photo.jpg')
    return req<import('../website/types').Img>(`/api/sites/${id}/assets`, { method: 'POST', body: fd })
  },
  inbox: (id: string) => req<Inbox>(`/api/sites/${id}/leads`),
  leadStatus: (id: string, lid: number, status: string) => req<{ ok: boolean }>(`/api/sites/${id}/leads/${lid}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  resolveQuestion: (id: string, qid: number) => post<{ ok: boolean }>(`/api/sites/${id}/questions/${qid}/resolve`),

  // Public site
  publicSite: (slug: string) => req<{ slug: string; doc: SiteDoc }>(`/api/public/${slug}`),
  chat: (slug: string, session_id: string, messages: { role: string; content: string }[]) =>
    post<{ reply: string; actions: { type: string; label: string; url?: string }[]; lead_created: boolean; whatsapp_url: string | null }>(`/api/public/${slug}/chat`, { session_id, messages }),
  lead: (slug: string, body: unknown) => post<{ ok: boolean; lead_id: number; total: number; whatsapp_url: string | null }>(`/api/public/${slug}/leads`, body),
}
