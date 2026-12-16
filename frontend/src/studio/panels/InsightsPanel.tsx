import { AlertCircle, ArrowRight, Lightbulb, Loader2, MessageCircleQuestion, RefreshCw, Sparkles, TrendingUp } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../../lib/api'
import type { Insight, Insights } from '../../website/types'
import { useStudio } from '../state'

const KIND = {
  missing: { icon: AlertCircle, label: 'Missing', cls: 'bg-[#FFF1E8] text-[#C2410C]' },
  opportunity: { icon: TrendingUp, label: 'Opportunity', cls: 'bg-moss-soft text-moss' },
  customer: { icon: MessageCircleQuestion, label: 'Customers', cls: 'bg-[#EEF2FF] text-[#4338CA]' },
}

function Ring({ score }: { score: number }) {
  const r = 30, c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 72 72" className="h-[72px] w-[72px] -rotate-90">
      <circle cx="36" cy="36" r={r} fill="none" stroke="#E6E3DC" strokeWidth="7" />
      <circle cx="36" cy="36" r={r} fill="none" stroke={score >= 80 ? '#2F9E6B' : score >= 60 ? '#E0A100' : '#FF5B2E'} strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} style={{ transition: 'stroke-dashoffset 1s' }} />
    </svg>
  )
}

export function InsightsPanel() {
  const { site, setTab, setDraft, select, send } = useStudio()
  const [data, setData] = useState<Insights | null>(null)
  const [ai, setAi] = useState<'idle' | 'busy' | 'done'>('idle')
  const load = useCallback(async (withAi = false) => {
    if (withAi) setAi('busy')
    try {
      const d = await api.insights(site.business_id, withAi)
      setData(d)
      if (withAi) setAi('done')
    } catch {
      setAi('idle')
    }
  }, [site.business_id])
  useEffect(() => { load() }, [load, site.doc])

  const act = (i: Insight) => {
    if (i.prompt) { setDraft(i.prompt); setTab('assistant'); return }
    if (i.action === 'offers') return setTab('marketing')
    if (i.action === 'inbox') return setTab('inbox')
    if (i.action) select(i.action)
  }

  if (!data) return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-ink-faint" /></div>
  return (
    <div className="h-full space-y-5 overflow-y-auto p-5">
      <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4">
        <div className="relative"><Ring score={data.score} /><span className="absolute inset-0 flex items-center justify-center text-[18px] font-semibold">{data.score}</span></div>
        <div>
          <div className="text-[15px] font-semibold">Website health</div>
          <div className="text-[13px] leading-snug text-ink-mute">{data.items.filter((i) => i.kind === 'missing').length} things missing · {data.items.filter((i) => i.kind !== 'missing').length} ideas to grow</div>
        </div>
        <button onClick={() => load()} className="ml-auto rounded-full p-2 text-ink-faint hover:bg-paper hover:text-ink" title="Refresh"><RefreshCw size={15} /></button>
      </div>

      <div className="space-y-2.5">
        {data.items.map((i) => {
          const k = KIND[i.kind]
          return (
            <div key={i.id} className="rounded-2xl border border-line bg-white p-4">
              <span className={`mb-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${k.cls}`}><k.icon size={11} /> {k.label}</span>
              <div className="text-[14.5px] font-semibold">{i.title}</div>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-mute">{i.body}</p>
              {(i.prompt || i.action) && (
                <button onClick={() => act(i)} className="mt-2.5 flex items-center gap-1 text-[13px] font-medium text-ember-deep hover:gap-2 transition-all">
                  {i.prompt ? 'Fix it with the assistant' : i.action === 'offers' ? 'See offer ideas' : i.action === 'inbox' ? 'Open inbox' : 'Show me'} <ArrowRight size={13} />
                </button>
              )}
            </div>
          )
        })}
      </div>

      <div className="rounded-2xl bg-ink p-4 text-white">
        <div className="flex items-center gap-2 text-[14px] font-semibold"><Lightbulb size={15} className="text-ember" /> AI design review</div>
        <p className="mt-1 text-[12.5px] text-white/60">The assistant reviews your whole site and suggests the 3 changes that matter most.</p>
        {ai !== 'done' && (
          <button onClick={() => load(true)} disabled={ai === 'busy'} className="mt-3 flex h-9 items-center gap-2 rounded-full bg-ember px-4 text-[13px] font-medium disabled:opacity-60">
            {ai === 'busy' ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />} Review my website
          </button>
        )}
        {ai === 'done' && data.suggestions.length === 0 && <p className="mt-3 text-[13px] text-white/70">The AI review needs a Groq key on the server. The checks above still run without it.</p>}
        <div className="mt-3 space-y-2">
          {data.suggestions.map((s) => (
            <div key={s.title} className="rounded-xl bg-white/10 p-3">
              <div className="text-[13.5px] font-semibold">{s.title}</div>
              <div className="mt-0.5 text-[12.5px] text-white/65">{s.why}</div>
              <button onClick={() => { setTab('assistant'); send(s.instruction) }} className="mt-2 text-[12.5px] font-medium text-ember">Do it →</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
