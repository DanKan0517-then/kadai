import { create } from 'zustand'
import { api } from './lib/api'
import type { Archetype, BrandStyle, InterviewState } from './lib/types'
import type { SiteState } from './website/types'

const KEY = 'kadai.business_id'

type Phase = 'boot' | 'welcome' | 'interview' | 'review' | 'generating' | 'studio'

interface Store {
  phase: Phase
  state: InterviewState | null
  site: SiteState | null
  archetypes: Archetype[]
  aiMode: 'groq' | 'offline'
  busy: boolean
  error: string | null
  /** Live preview of a look before the owner confirms it. */
  draftStyle: BrandStyle | null
  /** Live preview of answers in progress (e.g. menu rows being typed). */
  draftAnswer: { key: string; value: unknown } | null
  boot: () => Promise<void>
  start: (opener: string) => Promise<void>
  answer: (value: unknown) => Promise<void>
  skip: () => Promise<void>
  revisit: (key: string) => Promise<void>
  refresh: () => Promise<void>
  changeArchetype: (id: string) => Promise<void>
  rename: (name: string) => Promise<void>
  reset: () => void
  setDraftStyle: (s: BrandStyle | null) => void
  setDraftAnswer: (d: { key: string; value: unknown } | null) => void
  clearError: () => void
  // Website
  generate: () => Promise<void>
  setSite: (s: SiteState) => void
  openReview: () => void
  openStudio: () => Promise<void>
}

const phaseOf = (s: InterviewState): Phase => (s.question ? 'interview' : 'review')
const hasSite = (s: InterviewState) => s.status === 'site' || s.status === 'live'

export const useStore = create<Store>((set, get) => {
  const run = async (fn: () => Promise<InterviewState>) => {
    set({ busy: true, error: null })
    try {
      const s = await fn()
      localStorage.setItem(KEY, s.business_id)
      set({ state: s, phase: phaseOf(s), busy: false, draftStyle: null, draftAnswer: null, aiMode: s.ai_mode })
    } catch (e) {
      set({ busy: false, error: (e as Error).message })
    }
  }
  const id = () => get().state!.business_id

  return {
    phase: 'boot',
    state: null,
    site: null,
    archetypes: [],
    aiMode: 'offline',
    busy: false,
    error: null,
    draftStyle: null,
    draftAnswer: null,

    boot: async () => {
      api.meta().then((m) => set({ archetypes: m.archetypes, aiMode: m.ai_mode })).catch(() => {})
      // Owner link (?owner=<business id>) reopens a business's studio on any device. No accounts in this demo.
      const owner = new URLSearchParams(window.location.search).get('owner')
      if (owner && /^[\w-]{8,40}$/.test(owner)) {
        localStorage.setItem(KEY, owner)
        window.history.replaceState(null, '', window.location.pathname)
      }
      const saved = localStorage.getItem(KEY)
      if (!saved) return set({ phase: 'welcome' })
      try {
        const s = await api.state(saved)
        if (!s.question && hasSite(s)) {
          const site = await api.site(s.business_id)
          return set({ state: s, site, phase: 'studio', aiMode: s.ai_mode })
        }
        set({ state: s, phase: phaseOf(s), aiMode: s.ai_mode })
      } catch {
        localStorage.removeItem(KEY)
        set({ phase: 'welcome' })
      }
    },
    start: (opener) => run(() => api.start(opener)),
    answer: (value) => {
      const q = get().state?.question
      if (!q) return Promise.resolve()
      return run(() => api.answer(id(), q.turn_id, value))
    },
    skip: () => {
      const q = get().state?.question
      if (!q) return Promise.resolve()
      return run(() => api.answer(id(), q.turn_id, null, true))
    },
    revisit: (key) => run(() => api.revisit(id(), key)),
    refresh: () => run(() => api.state(id())),
    changeArchetype: (a) => run(() => api.archetype(id(), a)),
    rename: (name) => run(() => api.identity(id(), { name })),
    reset: () => {
      localStorage.removeItem(KEY)
      set({ state: null, site: null, phase: 'welcome', error: null, draftStyle: null, draftAnswer: null })
    },
    setDraftStyle: (s) => set({ draftStyle: s }),
    setDraftAnswer: (d) => set({ draftAnswer: d }),
    clearError: () => set({ error: null }),

    generate: async () => {
      set({ busy: true, error: null, phase: 'generating' })
      const started = Date.now()
      try {
        const site = await api.generate(id())
        const state = await api.state(id())
        // Let the build animation finish its story even when generation is instant.
        await new Promise((r) => setTimeout(r, Math.max(0, 5200 - (Date.now() - started))))
        set({ site, state, phase: 'studio', busy: false })
      } catch (e) {
        set({ busy: false, error: (e as Error).message, phase: 'review' })
      }
    },
    setSite: (s) => set({ site: s }),
    openReview: () => set({ phase: 'review' }),
    openStudio: async () => {
      if (!get().site) set({ site: await api.site(id()) })
      set({ phase: 'studio' })
    },
  }
})
