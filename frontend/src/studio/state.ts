import { create } from 'zustand'
import { api } from '../lib/api'
import type { AssistantResult, Proposal, SiteState } from '../website/types'

export type Tab = 'assistant' | 'section' | 'insights' | 'marketing' | 'inbox'
export interface Msg { id: number; role: 'owner' | 'ai'; text: string; proposal?: Proposal; voice?: boolean; scope?: string }
export interface Toast { id: number; text: string; undo?: boolean; tone?: 'ok' | 'error' }

interface Studio {
  site: SiteState
  selected: string | null
  tab: Tab
  device: 'desktop' | 'mobile'
  pending: Proposal | null
  thread: Msg[]
  thinking: string | null // scope currently waiting for AI: 'assistant' | section id
  toast: Toast | null
  draft: string // assistant input (insights can prefill it)
  init: (s: SiteState) => void
  select: (id: string | null) => void
  setTab: (t: Tab) => void
  setDevice: (d: 'desktop' | 'mobile') => void
  setDraft: (t: string) => void
  send: (text: string, opts?: { voice?: boolean }) => Promise<void>
  editSection: (sectionId: string, instruction: string) => Promise<AssistantResult | null>
  propose: (ops: unknown[], summary: string, kind?: 'update' | 'design') => Promise<void>
  apply: () => Promise<void>
  discard: () => Promise<void>
  direct: (ops: unknown[], note: string, quiet?: boolean) => Promise<boolean>
  undo: () => Promise<void>
  publish: () => Promise<void>
  notify: (text: string, opts?: Partial<Toast>) => void
}

let n = 0
const nid = () => ++n

export const useStudio = create<Studio>((set, get) => {
  const bid = () => get().site.business_id

  const takeResult = async (r: AssistantResult, scope: string) => {
    const old = get().pending
    if (old && r.proposal) api.discard(bid(), old.id).catch(() => {})
    const text = r.clarify || r.reply || (r.proposal ? r.proposal.summary : '')
    set((s) => ({
      pending: r.proposal ?? s.pending,
      thread: [...s.thread, { id: nid(), role: 'ai', text, proposal: r.proposal ?? undefined, scope }],
      thinking: null,
    }))
  }

  return {
    site: null as unknown as SiteState,
    selected: null,
    tab: 'assistant',
    device: 'desktop',
    pending: null,
    thread: [],
    thinking: null,
    toast: null,
    draft: '',

    init: (s) => set({ site: s }),
    select: (id) => set({ selected: id, tab: id ? 'section' : get().tab === 'section' ? 'assistant' : get().tab }),
    setTab: (t) => set({ tab: t }),
    setDevice: (d) => set({ device: d }),
    setDraft: (t) => set({ draft: t }),

    send: async (text, opts) => {
      const t = text.trim()
      if (!t) return
      set((s) => ({ thread: [...s.thread, { id: nid(), role: 'owner', text: t, voice: opts?.voice, scope: 'assistant' }], thinking: 'assistant', draft: '' }))
      try {
        await takeResult(await api.assistant(bid(), t), 'assistant')
      } catch (e) {
        set((s) => ({ thinking: null, thread: [...s.thread, { id: nid(), role: 'ai', text: (e as Error).message, scope: 'assistant' }] }))
      }
    },

    editSection: async (sectionId, instruction) => {
      set((s) => ({ thinking: sectionId, thread: [...s.thread, { id: nid(), role: 'owner', text: instruction, scope: sectionId }] }))
      try {
        const r = await api.editSection(bid(), sectionId, instruction)
        await takeResult(r, sectionId)
        return r
      } catch (e) {
        set({ thinking: null })
        get().notify((e as Error).message, { tone: 'error' })
        return null
      }
    },

    propose: async (ops, summary, kind = 'update') => {
      try {
        const r = await api.propose(bid(), ops, summary, kind)
        if (r.clarify) return get().notify(r.clarify, { tone: 'error' })
        await takeResult({ ...r, reply: summary }, get().tab === 'section' ? get().selected ?? 'assistant' : 'assistant')
      } catch (e) {
        get().notify((e as Error).message, { tone: 'error' })
      }
    },

    apply: async () => {
      const p = get().pending
      if (!p) return
      try {
        const s = await api.apply(bid(), p.id)
        set((st) => ({
          site: s,
          pending: null,
          thread: st.thread.map((m) => (m.proposal?.id === p.id ? { ...m, proposal: { ...m.proposal, status: 'applied' } } : m)),
        }))
        get().notify(s.went_live ? 'Updated and live on your website' : 'Applied to your draft. Publish when ready.', { undo: true })
      } catch (e) {
        get().notify((e as Error).message, { tone: 'error' })
      }
    },

    discard: async () => {
      const p = get().pending
      if (!p) return
      api.discard(bid(), p.id).catch(() => {})
      set((st) => ({ pending: null, thread: st.thread.map((m) => (m.proposal?.id === p.id ? { ...m, proposal: { ...m.proposal, status: 'discarded' } } : m)) }))
    },

    direct: async (ops, note, quiet = false) => {
      try {
        const s = await api.direct(bid(), ops, note)
        set({ site: s })
        if (!quiet) get().notify(s.went_live ? `${note} · live now` : `${note} · saved to draft`, { undo: true })
        return true
      } catch (e) {
        get().notify((e as Error).message, { tone: 'error' })
        return false
      }
    },

    undo: async () => {
      try {
        const s = await api.undo(bid())
        set({ site: s, pending: null })
        get().notify(`Undid: ${s.undone}`)
      } catch (e) {
        get().notify((e as Error).message, { tone: 'error' })
      }
    },

    publish: async () => {
      try {
        const s = await api.publish(bid())
        set({ site: s })
        get().notify('Your website is live!')
      } catch (e) {
        get().notify((e as Error).message, { tone: 'error' })
      }
    },

    notify: (text, opts) => {
      const id = nid()
      set({ toast: { id, text, ...opts } })
      setTimeout(() => { if (get().toast?.id === id) set({ toast: null }) }, opts?.undo ? 6000 : 3500)
    },
  }
})
