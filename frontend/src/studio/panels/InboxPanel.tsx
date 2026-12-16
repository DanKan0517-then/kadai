import { Cake, Check, Inbox as InboxIcon, Loader2, MessageCircle, MessageCircleQuestion, Phone, RefreshCw, ShoppingBag } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../../lib/api'
import type { Inbox } from '../../website/types'
import { useStudio } from '../state'

const ago = (iso: string) => {
  const s = (Date.now() - new Date(iso.endsWith('Z') || iso.includes('+') ? iso : iso + 'Z').getTime()) / 1000
  return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)}m ago` : s < 86400 ? `${Math.floor(s / 3600)}h ago` : `${Math.floor(s / 86400)}d ago`
}

export function InboxPanel() {
  const { site, propose, setTab } = useStudio()
  const [data, setData] = useState<Inbox | null>(null)
  const [answer, setAnswer] = useState<Record<number, string>>({})
  const load = useCallback(() => api.inbox(site.business_id).then(setData).catch(() => {}), [site.business_id])
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t) }, [load])

  const status = async (id: number, s: string) => {
    await api.leadStatus(site.business_id, id, s)
    load()
  }
  const toFaq = async (qid: number, q: string) => {
    const a = (answer[qid] || '').trim()
    if (!a) return
    await propose([{ op: 'faq.add', q: q.charAt(0).toUpperCase() + q.slice(1), a }], 'Add to FAQ: ' + q.slice(0, 40))
    await api.resolveQuestion(site.business_id, qid)
    load()
    setTab('assistant')
  }

  if (!data) return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-ink-faint" /></div>
  return (
    <div className="h-full space-y-6 overflow-y-auto p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-serif text-[26px]">Orders & enquiries</h3>
        <button onClick={load} className="rounded-full p-2 text-ink-faint hover:bg-paper hover:text-ink"><RefreshCw size={15} /></button>
      </div>
      {!site.published && <p className="rounded-xl bg-paper px-3.5 py-3 text-[13px] text-ink-mute">Publish your site and orders from the website and the chat assistant will land here.</p>}
      {data.leads.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong py-10 text-center text-[13.5px] text-ink-mute"><InboxIcon className="mx-auto mb-2 opacity-40" /> No orders yet</div>
      ) : (
        <div className="space-y-2.5">
          {data.leads.map((l) => (
            <div key={l.id} className={`rounded-2xl border bg-white p-4 ${l.status === 'new' ? 'border-ember/40' : 'border-line'}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-full ${l.kind === 'custom_cake' ? 'bg-[#FDF2F8] text-[#BE185D]' : 'bg-ember-soft text-ember-deep'}`}>
                    {l.kind === 'custom_cake' ? <Cake size={15} /> : l.kind === 'order' ? <ShoppingBag size={15} /> : <MessageCircle size={15} />}
                  </span>
                  <div>
                    <div className="text-[14.5px] font-semibold">{l.name}</div>
                    <div className="text-[12px] text-ink-mute">{l.kind === 'custom_cake' ? 'Custom cake' : l.kind === 'order' ? 'Order' : 'Enquiry'} · {l.source === 'chatbot' ? 'via chat assistant' : 'via website'} · {ago(l.created_at)}</div>
                  </div>
                </div>
                {l.status === 'new' && <span className="rounded-full bg-ember px-2 py-0.5 text-[11px] font-semibold text-white">New</span>}
              </div>
              {l.items.length > 0 && (
                <ul className="mt-3 space-y-0.5 text-[13.5px]">{l.items.map((it, i) => <li key={i}>{it.qty} × {it.name}{it.price ? <span className="text-ink-faint"> · ₹{it.price * it.qty}</span> : ''}</li>)}</ul>
              )}
              {l.total > 0 && <div className="mt-1 text-[13.5px] font-semibold">Total ₹{l.total}</div>}
              {l.message && <p className="mt-2 rounded-lg bg-paper px-3 py-2 text-[13px] text-ink-soft">{l.message}</p>}
              <div className="mt-2 text-[12.5px] text-ink-mute">{l.fulfilment}{l.preferred_date ? ` · ${l.preferred_date}` : ''}</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {l.whatsapp && <a href={`${l.whatsapp}?text=${encodeURIComponent(`Hi ${l.name}! This is ${site.doc.data.business.name} about your ${l.kind === 'custom_cake' ? 'cake enquiry' : 'order'}.`)}`} target="_blank" rel="noreferrer" className="flex h-8 items-center gap-1.5 rounded-full bg-[#25D366] px-3 text-[12.5px] font-semibold text-white"><MessageCircle size={13} /> WhatsApp</a>}
                <a href={`tel:${l.phone}`} className="btn-outline h-8 px-3 text-[12.5px]"><Phone size={13} /> {l.phone}</a>
                {l.status !== 'done' && <button onClick={() => status(l.id, l.status === 'new' ? 'contacted' : 'done')} className="btn-ghost h-8 px-3 text-[12.5px]"><Check size={13} /> {l.status === 'new' ? 'Mark contacted' : 'Mark done'}</button>}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="border-t border-line pt-5">
        <div className="mb-1 flex items-center gap-2 text-[14px] font-semibold"><MessageCircleQuestion size={15} className="text-[#4338CA]" /> Questions the assistant couldn't answer</div>
        <p className="mb-3 text-[12.5px] text-ink-mute">Answer once, it goes into your FAQ, and the assistant will know next time.</p>
        {data.questions.length === 0 ? <p className="text-[13px] text-ink-faint">None right now.</p> : (
          <div className="space-y-2.5">
            {data.questions.map((q) => (
              <div key={q.id} className="rounded-2xl border border-line bg-white p-3.5">
                <div className="text-[13.5px] font-medium">“{q.question}”</div>
                <div className="mt-2 flex gap-2">
                  <input value={answer[q.id] ?? ''} onChange={(e) => setAnswer({ ...answer, [q.id]: e.target.value })} placeholder="Your answer…" className="field h-9 text-[13px]" />
                  <button onClick={() => toFaq(q.id, q.question)} disabled={!(answer[q.id] || '').trim()} className="btn-primary h-9 shrink-0 px-3 text-[12.5px]">Add to FAQ</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
