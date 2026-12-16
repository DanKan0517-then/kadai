import { AnimatePresence, motion } from 'framer-motion'
import { Dna } from 'lucide-react'
import type { InterviewState } from '../lib/types'

/** "What I know so far": each answer lands here as a fact, so the owner sees the AI listening. */
export function DnaPanel({ state, compact = false }: { state: InterviewState; compact?: boolean }) {
  const facts = compact ? state.facts.slice(-4) : state.facts
  return (
    <div className="mt-4 rounded-2xl border border-line bg-white/60 p-4">
      <div className="mb-2.5 flex items-center gap-2 text-[12.5px] font-medium text-ink-mute">
        <Dna size={14} /> Business DNA
        <span className="ml-auto tabular-nums text-ink-faint">{state.facts.length} facts</span>
      </div>
      {facts.length === 0 ? (
        <div className="text-[13px] text-ink-faint">{state.identity.one_liner || 'Answers will appear here as you go.'}</div>
      ) : (
        <ul className="space-y-1.5">
          <AnimatePresence initial={false}>
            {facts.map((f) => (
              <motion.li
                key={f.key + f.summary}
                layout
                initial={{ opacity: 0, x: -8, backgroundColor: 'rgba(255,91,46,0.12)' }}
                animate={{ opacity: 1, x: 0, backgroundColor: 'rgba(255,91,46,0)' }}
                transition={{ duration: 0.6 }}
                className="flex gap-3 rounded-lg px-1.5 py-1 text-[13px]"
              >
                <span className="w-[92px] shrink-0 text-ink-mute">{f.title}</span>
                <span className="min-w-0 flex-1 truncate text-ink">{f.summary}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  )
}
