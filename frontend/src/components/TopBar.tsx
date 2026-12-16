import { RotateCcw } from 'lucide-react'
import { useStore } from '../store'

const STEPS = ['Interview', 'Review', 'Generate', 'Publish']

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <img src="/favicon.svg" alt="" className="h-8 w-8" />
      <span className="text-[17px] font-semibold tracking-tight">Kadai</span>
      <span className="rounded-md bg-ink/[0.06] px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-ink-mute">Studio</span>
    </div>
  )
}

export function AiBadge() {
  const mode = useStore((s) => s.aiMode)
  return (
    <span
      title={mode === 'groq' ? 'Questions are written live by Groq' : 'No GROQ_API_KEY on the server. Using the built-in interviewer.'}
      className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium sm:flex ${mode === 'groq' ? 'bg-moss-soft text-moss' : 'bg-[#FFF4DB] text-[#9A6B00]'}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${mode === 'groq' ? 'bg-moss' : 'bg-[#E0A100]'}`} />
      {mode === 'groq' ? 'AI connected' : 'Offline mode'}
    </span>
  )
}

export function TopBar() {
  const phase = useStore((s) => s.phase)
  const reset = useStore((s) => s.reset)
  const active = phase === 'studio' ? 3 : phase === 'generating' ? 2 : phase === 'review' ? 1 : 0
  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-paper/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between px-5 lg:px-8">
        <Logo />
        {phase !== 'welcome' && phase !== 'boot' && (
          <nav className="hidden items-center gap-1 md:flex">
            {STEPS.map((s, i) => (
              <div key={s} className="flex items-center">
                <span className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] ${i === active ? 'bg-white font-medium text-ink shadow-card ring-1 ring-line' : i < active ? 'text-ink-soft' : 'text-ink-faint'}`}>
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${i === active ? 'bg-ink text-white' : i < active ? 'bg-moss text-white' : 'bg-ink/[0.06]'}`}>{i < active ? '✓' : i + 1}</span>
                  {s}
                </span>
                {i < STEPS.length - 1 && <span className="mx-1 h-px w-5 bg-line-strong" />}
              </div>
            ))}
          </nav>
        )}
        <div className="flex items-center gap-2">
          <AiBadge />
          {phase !== 'welcome' && phase !== 'boot' && (
            <button onClick={() => { if (confirm('Start over with a new business? Your answers stay saved on the server.')) reset() }} className="btn-ghost h-9 px-3 text-[13px]">
              <RotateCcw size={14} /> Start over
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
