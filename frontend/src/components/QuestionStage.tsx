import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Loader2, Sparkles, Wand2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import type { InterviewState, Question } from '../lib/types'
import { useStore } from '../store'
import { ArchetypeCard } from './ArchetypeCard'
import { AnswerInput, cleanValue, initialValue, isComplete } from './inputs'

export function QuestionStage({ state }: { state: InterviewState }) {
  const q = state.question!
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={q.turn_id}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -16 }}
        transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <Stage state={state} q={q} />
      </motion.div>
    </AnimatePresence>
  )
}

function Stage({ state, q }: { state: InterviewState; q: Question }) {
  const { answer, skip, revisit, refresh, busy, error, clearError, setDraftStyle, setDraftAnswer } = useStore()
  const [value, setValue] = useState(() => initialValue(q))
  const ready = isComplete(q, value)
  const idx = state.progress.findIndex((p) => p.key === q.key)
  const prev = [...state.progress.slice(0, idx)].reverse().find((p) => p.status === 'answered' || p.status === 'skipped')
  const editing = state.status === 'review'
  const first = state.answered_count === 0 && q.key === 'vibe'

  useEffect(() => () => { setDraftStyle(null); setDraftAnswer(null) }, [setDraftStyle, setDraftAnswer])
  useEffect(() => { if (error) clearError() }, [value]) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = useCallback(() => {
    if (!ready || busy) return
    answer(cleanValue(q, value))
  }, [ready, busy, answer, q, value])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return
      const tag = (e.target as HTMLElement)?.tagName
      if (e.metaKey || e.ctrlKey || (tag !== 'TEXTAREA' && tag !== 'INPUT' && tag !== 'BUTTON')) {
        e.preventDefault()
        submit()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [submit])

  return (
    <div className="relative">
      {first && <ArchetypeCard state={state} />}

      <div className="mb-3 flex items-center gap-2 text-[12.5px] font-medium text-ink-mute">
        <span className="tabular-nums">{String(idx + 1).padStart(2, '0')}</span>
        <span className="h-px w-6 bg-line-strong" />
        <span className="uppercase tracking-[0.12em]">{q.title}</span>
        {q.source === 'groq' && <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-ember-soft px-2 py-0.5 text-[11px] normal-case tracking-normal text-ember-deep"><Sparkles size={11} /> Written for you</span>}
      </div>

      {q.lead_in && !first && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="mb-2 flex items-start gap-2 text-[15px] text-ink-mute">
          <Sparkles size={15} className="mt-[3px] shrink-0 text-ember" /> {q.lead_in}
        </motion.p>
      )}
      <h2 className="font-serif text-[38px] leading-[1.06] tracking-[-0.005em] sm:text-[46px]">{q.question}</h2>
      {q.helper && <p className="mt-3 text-[15.5px] text-ink-mute">{q.helper}</p>}

      <div className="mt-8">
        <AnswerInput q={q} value={value} onChange={setValue} onSubmit={submit} />
      </div>

      {error && <div className="mt-4 rounded-xl border border-ember/30 bg-ember-soft px-4 py-2.5 text-[14px] text-ember-deep">{error}</div>}

      <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-line pt-6">
        {editing ? (
          <button onClick={() => refresh()} disabled={busy} className="btn-ghost pl-3"><ArrowLeft size={16} /> Back to summary</button>
        ) : (
          prev && <button onClick={() => revisit(prev.key)} disabled={busy} className="btn-ghost pl-3"><ArrowLeft size={16} /> Back</button>
        )}
        <div className="ml-auto flex items-center gap-2">
          {!editing && (
            <button onClick={() => skip()} disabled={busy} className="btn-ghost text-ink-mute" title="Skip and let the AI choose sensible defaults">
              <Wand2 size={15} /> Let AI decide
            </button>
          )}
          <button onClick={submit} disabled={!ready || busy} className="btn-primary min-w-[150px]">
            {busy ? <><Loader2 size={16} className="animate-spin" /> Thinking…</> : <>{editing ? 'Save' : 'Continue'} <ArrowRight size={16} /> <span className="kbd ml-1 hidden sm:inline-flex">⌘↵</span></>}
          </button>
        </div>
      </div>
    </div>
  )
}
