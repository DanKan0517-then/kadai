import { Check, Minus } from 'lucide-react'
import type { InterviewState } from '../lib/types'
import { useStore } from '../store'
import { ArchetypeIcon } from './ArchetypeIcon'

export function ProgressRail({ state }: { state: InterviewState }) {
  const revisit = useStore((s) => s.revisit)
  const busy = useStore((s) => s.busy)
  const pct = Math.round((state.answered_count / state.total) * 100)

  return (
    <aside className="sticky top-[88px] hidden h-fit w-[232px] shrink-0 lg:block">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-white"><ArchetypeIcon name={state.archetype.icon} size={18} /></div>
        <div className="min-w-0">
          <div className="truncate text-[14.5px] font-semibold">{state.identity.name}</div>
          <div className="text-[12.5px] text-ink-mute">{state.archetype.label}</div>
        </div>
      </div>
      <div className="mb-5">
        <div className="mb-1.5 flex justify-between text-[12px] text-ink-mute"><span>Progress</span><span className="tabular-nums">{pct}%</span></div>
        <div className="h-1.5 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-ink transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <ol className="relative space-y-0.5">
        <span className="absolute bottom-3 left-[15px] top-3 w-px bg-line" />
        {state.progress.map((p) => {
          const clickable = (p.status === 'answered' || p.status === 'skipped') && !busy
          return (
            <li key={p.key}>
              <button
                disabled={!clickable}
                onClick={() => revisit(p.key)}
                className={`relative flex w-full items-center gap-3 rounded-lg px-1.5 py-1.5 text-left text-[13.5px] transition ${p.status === 'current' ? 'font-medium text-ink' : p.status === 'upcoming' ? 'text-ink-faint' : 'text-ink-soft hover:bg-black/[0.04]'} ${clickable ? '' : 'cursor-default'}`}
              >
                <span className={`relative z-10 flex h-[19px] w-[19px] items-center justify-center rounded-full border text-white ${
                  p.status === 'answered' ? 'border-moss bg-moss' : p.status === 'current' ? 'border-ink bg-white ring-4 ring-ember/15' : p.status === 'skipped' ? 'border-line-strong bg-white text-ink-faint' : 'border-line-strong bg-paper'}`}>
                  {p.status === 'answered' && <Check size={11} strokeWidth={3.5} />}
                  {p.status === 'skipped' && <Minus size={11} strokeWidth={3} />}
                  {p.status === 'current' && <span className="h-1.5 w-1.5 rounded-full bg-ember" />}
                </span>
                {p.title}
                {p.status === 'skipped' && <span className="ml-auto text-[11px] text-ink-faint">AI decides</span>}
              </button>
            </li>
          )
        })}
      </ol>
    </aside>
  )
}
