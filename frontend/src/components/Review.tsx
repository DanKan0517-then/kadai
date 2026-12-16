import { motion } from 'framer-motion'
import { ArrowRight, Eye, Pencil, Quote, Sparkles, Wand2 } from 'lucide-react'
import { useState } from 'react'
import type { InterviewState } from '../lib/types'
import { useStore } from '../store'
import { ArchetypeIcon } from './ArchetypeIcon'
import { LivePreview } from './LivePreview'

export function Review({ state }: { state: InterviewState }) {
  const revisit = useStore((s) => s.revisit)
  const rename = useStore((s) => s.rename)
  const busy = useStore((s) => s.busy)
  const generate = useStore((s) => s.generate)
  const openStudio = useStore((s) => s.openStudio)
  const error = useStore((s) => s.error)
  const hasSite = !!state.has_site
  const [name, setName] = useState(state.identity.name ?? '')
  const skipped = state.progress.filter((p) => p.status === 'skipped')
  const points = state.insights.selling_points ?? []

  return (
    <div className="mx-auto max-w-[1500px] px-5 pb-20 pt-8 lg:px-8 lg:pt-12">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] xl:gap-14">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-moss-soft px-3 py-1 text-[12.5px] font-medium text-moss">
            <Sparkles size={13} /> Interview complete
          </div>
          <h1 className="font-serif text-[44px] leading-[1.02] sm:text-[54px]">Here's what I understood.</h1>
          <p className="mt-3 max-w-[520px] text-[16px] text-ink-mute">Fix anything that's off. Everything on your site will be built from this.</p>

          <div className="card mt-8 overflow-hidden">
            <div className="flex items-center gap-4 border-b border-line p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-white"><ArchetypeIcon name={state.archetype.icon} size={22} /></div>
              <div className="min-w-0 flex-1">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => name.trim() && name !== state.identity.name && rename(name.trim())}
                  className="w-full rounded-md bg-transparent text-[22px] font-semibold outline-none focus:bg-paper"
                />
                <div className="text-[13.5px] text-ink-mute">{state.archetype.label}{state.identity.location ? ` · ${state.identity.location}` : ''}</div>
              </div>
            </div>

            {(state.insights.tagline || points.length > 0) && (
              <div className="border-b border-line bg-[#FCFBF9] p-5">
                {state.insights.tagline && (
                  <div className="mb-3 flex gap-2 font-serif text-[24px] leading-snug"><Quote size={18} className="mt-1 shrink-0 text-ember" />{state.insights.tagline}</div>
                )}
                <div className="flex flex-wrap gap-2">
                  {points.map((p) => <span key={p} className="rounded-full border border-line bg-white px-3 py-1 text-[13px]">{p}</span>)}
                </div>
              </div>
            )}

            <ul className="divide-y divide-line">
              {state.facts.map((f) => (
                <li key={f.key} className="group flex items-start gap-4 px-5 py-3.5">
                  <span className="w-[120px] shrink-0 pt-0.5 text-[13px] text-ink-mute">{f.title}</span>
                  <span className="flex-1 text-[14.5px] leading-snug">{f.summary}</span>
                  <button onClick={() => revisit(f.key)} disabled={busy} className="flex items-center gap-1 rounded-lg px-2 py-1 text-[12.5px] text-ink-mute opacity-60 transition hover:bg-paper hover:text-ink group-hover:opacity-100">
                    <Pencil size={12} /> Edit
                  </button>
                </li>
              ))}
              {skipped.map((p) => (
                <li key={p.key} className="flex items-center gap-4 px-5 py-3.5">
                  <span className="w-[120px] shrink-0 text-[13px] text-ink-mute">{p.title}</span>
                  <span className="flex flex-1 items-center gap-1.5 text-[14px] text-ink-faint"><Wand2 size={13} /> AI will decide</span>
                  <button onClick={() => revisit(p.key)} disabled={busy} className="rounded-lg px-2 py-1 text-[12.5px] font-medium text-ember-deep hover:bg-ember-soft">Answer</button>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button onClick={() => generate()} disabled={busy} className="btn-primary h-12 px-6 text-[15px]">
              {hasSite ? 'Rebuild with my changes' : 'Generate my website'} <ArrowRight size={17} />
            </button>
            {hasSite
              ? <button onClick={() => openStudio()} disabled={busy} className="btn-outline h-12 px-5 text-[15px]"><Eye size={16} /> Back to my site</button>
              : <span className="text-[13px] text-ink-faint">Takes a few seconds</span>}
          </div>
          {error && <div className="mt-4 rounded-xl border border-ember/30 bg-ember-soft px-4 py-2.5 text-[14px] text-ember-deep">{error}</div>}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="lg:sticky lg:top-[88px] lg:h-fit">
          <div className="mb-3 text-[13px] font-medium text-ink-soft">Draft preview</div>
          <LivePreview state={state} tall />
        </motion.div>
      </div>
    </div>
  )
}
