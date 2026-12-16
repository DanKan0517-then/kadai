import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Pencil } from 'lucide-react'
import { useState } from 'react'
import type { InterviewState } from '../lib/types'
import { useStore } from '../store'
import { ArchetypeIcon } from './ArchetypeIcon'

/** First-question banner: shows what the AI understood, lets the owner fix it in one tap. */
export function ArchetypeCard({ state }: { state: InterviewState }) {
  const archetypes = useStore((s) => s.archetypes)
  const change = useStore((s) => s.changeArchetype)
  const rename = useStore((s) => s.rename)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(state.identity.name === 'Your business')
  const [name, setName] = useState(state.identity.name === 'Your business' ? '' : state.identity.name ?? '')

  const save = () => {
    setEditing(false)
    if (name.trim() && name.trim() !== state.identity.name) rename(name.trim())
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative mb-9 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-line bg-white/70 p-3 pr-4 shadow-card backdrop-blur"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ember-soft text-ember-deep">
          <ArchetypeIcon name={state.archetype.icon} size={20} />
        </div>
        <div>
          <div className="text-[12px] text-ink-mute">Sounds like a</div>
          <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-1 text-[15px] font-semibold hover:text-ember-deep">
            {state.archetype.label} <ChevronDown size={15} className={`transition ${open ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>
      <span className="hidden h-8 w-px bg-line sm:block" />
      <div className="min-w-[200px] flex-1">
        <div className="text-[12px] text-ink-mute">Business name</div>
        {editing ? (
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={save}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); save() } }}
            placeholder="What's it called?"
            className="w-full border-b border-ember/50 bg-transparent text-[15px] font-semibold outline-none placeholder:font-normal placeholder:text-ink-faint"
          />
        ) : (
          <button onClick={() => setEditing(true)} className="group flex items-center gap-1.5 text-[15px] font-semibold">
            {state.identity.name} <Pencil size={13} className="text-ink-faint group-hover:text-ink" />
          </button>
        )}
      </div>
      {state.identity.location && (
        <div className="text-right">
          <div className="text-[12px] text-ink-mute">Location</div>
          <div className="text-[14px] font-medium">{state.identity.location}</div>
        </div>
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            className="absolute left-3 top-full z-20 mt-2 w-72 rounded-2xl border border-line bg-white p-1.5 shadow-lift"
          >
            <div className="px-2.5 pb-1.5 pt-1 text-[12px] text-ink-mute">Not quite? Pick what fits. Your questions will adapt.</div>
            {archetypes.map((a) => (
              <button
                key={a.id}
                onClick={() => { setOpen(false); if (a.id !== state.archetype.id) change(a.id) }}
                className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-[14px] hover:bg-paper"
              >
                <ArchetypeIcon name={a.icon} size={16} className="text-ink-mute" />
                <span className="flex-1">{a.label}</span>
                {a.id === state.archetype.id && <Check size={15} className="text-moss" />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
