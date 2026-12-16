import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUp, Loader2, MessageCircle, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import type { SiteDoc } from './types'

type Msg = { role: 'user' | 'assistant'; content: string; actions?: { type: string; label: string; url?: string }[] }

const SUGGESTED = ['Are you open today?', "What's on the menu?", 'Do you do custom cakes?', 'Do you deliver?']

export function ChatWidget({ doc, slug, onOrder, onCustom }: { doc: SiteDoc; slug: string; onOrder: () => void; onCustom: () => void }) {
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>([{ role: 'assistant', content: `Hi! I'm the ${doc.data.business.name} assistant. Ask me about the menu, prices, timings or orders.` }])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [session] = useState(() => {
    const k = 'kadai.chat.' + slug
    let v = sessionStorage.getItem(k)
    if (!v) { v = Math.random().toString(36).slice(2, 12); sessionStorage.setItem(k, v) }
    return v
  })
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, busy])

  const send = async (t: string) => {
    const q = t.trim()
    if (!q || busy) return
    const next: Msg[] = [...msgs, { role: 'user', content: q }]
    setMsgs(next)
    setText('')
    setBusy(true)
    try {
      const r = await api.chat(slug, session, next.map(({ role, content }) => ({ role, content })))
      setMsgs([...next, { role: 'assistant', content: r.reply, actions: r.actions }])
    } catch {
      setMsgs([...next, { role: 'assistant', content: "Sorry, I couldn't reach the bakery right now. Please try again or message on WhatsApp." }])
    }
    setBusy(false)
  }

  const act = (a: { type: string; url?: string }) => {
    if (a.type === 'open_order') onOrder()
    else if (a.type === 'open_custom') onCustom()
    else if (a.url) window.open(a.url, '_blank')
  }

  return (
    <>
      <motion.button
        initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.2, type: 'spring' }}
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-5 right-5 z-50 flex h-14 items-center gap-2 px-5 font-semibold shadow-[0_18px_40px_-12px_rgba(0,0,0,0.45)]"
        style={{ background: 'var(--s-ink)', color: 'var(--s-bg)', borderRadius: '999px', fontFamily: 'var(--s-font-b)' }}
        aria-label="Chat with us"
      >
        {open ? <X size={20} /> : <MessageCircle size={20} />} <span className="text-[15px]">{open ? 'Close' : 'Ask us'}</span>
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.97 }}
            className="fixed bottom-24 right-3 z-50 flex h-[min(560px,calc(100vh-130px))] w-[calc(100vw-24px)] max-w-[380px] flex-col overflow-hidden bg-[var(--s-bg)] text-[var(--s-ink)] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45)] ring-1 ring-[var(--s-line)] sm:right-5"
            style={{ borderRadius: 'calc(var(--s-radius) + 6px)', fontFamily: 'var(--s-font-b)' }}
          >
            <div className="flex items-center gap-3 px-5 py-4" style={{ background: 'var(--s-deep)', color: 'var(--s-on-deep)' }}>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--s-accent)] text-[16px] font-bold text-[var(--s-accent-ink)]">{doc.data.business.name[0]}</div>
              <div><div className="font-semibold">{doc.data.business.name}</div><div className="text-[12px] opacity-70">Usually replies instantly</div></div>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {msgs.map((m, i) => (
                <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`max-w-[85%] px-4 py-2.5 text-[14.5px] leading-relaxed ${m.role === 'user' ? 'bg-[var(--s-accent)] text-[var(--s-accent-ink)]' : 'bg-[var(--s-raised)]'}`} style={{ borderRadius: 18 }}>{m.content}</div>
                  {m.actions?.map((a) => (
                    <button key={a.label} onClick={() => act(a)} className="mt-2 px-4 py-2 text-[13.5px] font-semibold ring-1 ring-[var(--s-accent)] text-[var(--s-accent)]" style={{ borderRadius: 999 }}>{a.label}</button>
                  ))}
                </div>
              ))}
              {busy && <div className="flex w-fit items-center gap-2 rounded-2xl bg-[var(--s-raised)] px-4 py-2.5 text-[13px] text-[var(--s-muted)]"><Loader2 size={14} className="animate-spin" /> Typing…</div>}
              {msgs.length === 1 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {SUGGESTED.map((s) => <button key={s} onClick={() => send(s)} className="px-3 py-1.5 text-[13px] ring-1 ring-[var(--s-line)] hover:ring-[var(--s-accent)]" style={{ borderRadius: 999 }}>{s}</button>)}
                </div>
              )}
              <div ref={end} />
            </div>
            <form onSubmit={(e) => { e.preventDefault(); send(text) }} className="flex items-center gap-2 border-t border-[var(--s-line)] p-3">
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your question…" className="h-11 flex-1 rounded-full bg-[var(--s-raised)] px-4 text-[14.5px] outline-none" />
              <button disabled={!text.trim() || busy} className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--s-accent)] text-[var(--s-accent-ink)] disabled:opacity-40" aria-label="Send"><ArrowUp size={18} /></button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
