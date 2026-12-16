import { CalendarDays, Check, Copy, Loader2, Megaphone, MessageCircle, Plus, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { api } from '../../lib/api'
import { fmtDate } from '../../website/format'
import type { OfferIdea, Promo } from '../../website/types'
import { useStudio } from '../state'

const GOALS = ['Bring in weekday orders', 'Festival special', 'Launch a new item', 'Bigger orders per customer']

function CopyBtn({ text }: { text: string }) {
  const [ok, setOk] = useState(false)
  return (
    <button onClick={() => { navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1500) }} className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium text-ink-mute hover:bg-paper hover:text-ink">
      {ok ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
    </button>
  )
}

export function MarketingPanel() {
  const { site, propose, setTab } = useStudio()
  const [goal, setGoal] = useState(GOALS[0])
  const [ideas, setIdeas] = useState<OfferIdea[] | null>(null)
  const [busy, setBusy] = useState<'' | 'ideas' | 'copy'>('')
  const [subject, setSubject] = useState('')
  const [promo, setPromo] = useState<Promo | null>(null)
  const live = site.doc.data.offers

  const getIdeas = async (g = goal) => {
    setBusy('ideas')
    try { setIdeas((await api.offerIdeas(site.business_id, g)).ideas) } finally { setBusy('') }
  }
  const getCopy = async (s = subject) => {
    if (!s.trim()) return
    setSubject(s)
    setBusy('copy')
    try { setPromo(await api.marketing(site.business_id, s)) } finally { setBusy('') }
  }
  const addOffer = async (o: OfferIdea) => {
    await propose([{ op: 'offer.add', offer: { title: o.title, description: o.description, badge: o.badge, ends_on: o.ends_on || null } }], `Add offer: ${o.title}`)
    setTab('assistant')
  }

  return (
    <div className="h-full space-y-6 overflow-y-auto p-5">
      <div>
        <div className="mb-1 flex items-center gap-2 text-[13px] font-medium text-ember-deep"><Sparkles size={14} /> Offer generator</div>
        <h3 className="font-serif text-[26px] leading-tight">What do you want this week?</h3>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {GOALS.map((g) => (
            <button key={g} onClick={() => { setGoal(g); getIdeas(g) }} className={`rounded-full border px-3 py-1.5 text-[12.5px] transition ${goal === g && ideas ? 'border-ink bg-ink text-white' : 'border-line-strong bg-white hover:border-ink/40'}`}>{g}</button>
          ))}
        </div>
        {busy === 'ideas' && <div className="mt-4 flex items-center gap-2 text-[13px] text-ink-mute"><Loader2 size={14} className="animate-spin" /> Thinking up offers from your menu…</div>}
        {ideas && busy !== 'ideas' && (
          <div className="mt-4 space-y-2.5">
            {ideas.map((o) => (
              <div key={o.title} className="rounded-2xl border border-line bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-[14.5px] font-semibold">{o.title}</div>
                  {o.badge && <span className="shrink-0 rounded-full bg-ember-soft px-2 py-0.5 text-[11px] font-semibold text-ember-deep">{o.badge}</span>}
                </div>
                <p className="mt-1 text-[13px] text-ink-soft">{o.description}</p>
                {o.why && <p className="mt-1 text-[12px] italic text-ink-faint">{o.why}</p>}
                <div className="mt-3 flex items-center gap-2">
                  {o.ends_on && <span className="mr-auto flex items-center gap-1 text-[12px] text-ink-mute"><CalendarDays size={12} /> until {fmtDate(o.ends_on)}</span>}
                  <button onClick={() => getCopy(`${o.title}: ${o.description}`)} className="btn-ghost h-8 px-3 text-[12.5px]"><Megaphone size={13} /> Posts</button>
                  <button onClick={() => addOffer(o)} className="btn-primary h-8 px-3 text-[12.5px]"><Plus size={13} /> Add to website</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-line pt-6">
        <div className="mb-1 flex items-center gap-2 text-[13px] font-medium text-ember-deep"><Megaphone size={14} /> WhatsApp & social posts</div>
        <p className="text-[13px] text-ink-mute">Write about anything: an offer, a new bake, a holiday. I'll write the WhatsApp message, Instagram caption and Google post.</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[...live.map((o) => o.title), ...site.doc.data.menu.slice(0, 2).map((i) => `${i.name} is back today`)].slice(0, 4).map((s) => (
            <button key={s} onClick={() => getCopy(s)} className="rounded-full border border-line bg-white px-3 py-1.5 text-[12.5px] hover:border-ink/40">{s}</button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); getCopy() }} className="mt-3 flex gap-2">
          <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Christmas plum cake pre-orders open" className="field h-10 text-[13.5px]" />
          <button disabled={!subject.trim() || busy === 'copy'} className="btn-primary h-10 px-4 text-[13px]">{busy === 'copy' ? <Loader2 size={14} className="animate-spin" /> : 'Write'}</button>
        </form>
        {promo && busy !== 'copy' && (
          <div className="mt-4 space-y-3">
            <div className="rounded-2xl border border-line bg-[#F0FBF4] p-4">
              <div className="mb-2 flex items-center justify-between"><span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#128C7E]"><MessageCircle size={14} /> WhatsApp</span><CopyBtn text={promo.whatsapp} /></div>
              <p className="whitespace-pre-line text-[13.5px] leading-relaxed">{promo.whatsapp}</p>
              <a href={promo.whatsapp_share} target="_blank" rel="noreferrer" className="mt-3 flex h-9 items-center justify-center gap-2 rounded-full bg-[#25D366] text-[13px] font-semibold text-white"><MessageCircle size={14} /> Share on WhatsApp</a>
            </div>
            <div className="rounded-2xl border border-line bg-white p-4">
              <div className="mb-2 flex items-center justify-between"><span className="text-[12.5px] font-semibold text-[#C13584]">Instagram</span><CopyBtn text={`${promo.instagram}\n\n${promo.hashtags.map((h) => '#' + h).join(' ')}`} /></div>
              <p className="whitespace-pre-line text-[13.5px] leading-relaxed">{promo.instagram}</p>
              <p className="mt-2 text-[12.5px] text-[#4338CA]">{promo.hashtags.map((h) => '#' + h).join(' ')}</p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-4">
              <div className="mb-2 flex items-center justify-between"><span className="text-[12.5px] font-semibold text-ink-soft">Google Business post</span><CopyBtn text={promo.google_post} /></div>
              <p className="text-[13.5px] leading-relaxed">{promo.google_post}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
