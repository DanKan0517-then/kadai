import { AnimatePresence, motion } from 'framer-motion'
import { Check, Loader2, MessageCircle, Minus, Plus, ShoppingBag, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { api } from '../lib/api'
import { price } from './format'
import type { MenuItem, SiteDoc } from './types'
import { Photo } from './ui'

export type Cart = Record<string, number>

function Sheet({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title: string }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] flex justify-end bg-black/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.aside
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-[460px] flex-col bg-[var(--s-bg)] text-[var(--s-ink)] shadow-2xl"
            style={{ fontFamily: 'var(--s-font-b)' }}
          >
            <div className="flex items-center justify-between border-b border-[var(--s-line)] px-6 py-5">
              <h2 className="text-[22px]" style={{ fontFamily: 'var(--s-font-h)', fontWeight: 'var(--s-h-weight)' as never }}>{title}</h2>
              <button onClick={onClose} className="rounded-full p-2 hover:bg-[var(--s-raised)]" aria-label="Close"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

const field = 'w-full h-12 px-4 text-[15px] bg-[var(--s-surface)] ring-1 ring-[var(--s-line)] outline-none focus:ring-2 focus:ring-[var(--s-accent)] transition'

function Done({ wa, kind, onClose }: { wa: string | null; kind: string; onClose: () => void }) {
  return (
    <div className="py-10 text-center">
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white"><Check size={30} /></motion.div>
      <h3 className="mt-5 text-[24px]" style={{ fontFamily: 'var(--s-font-h)' }}>{kind === 'custom_cake' ? 'Enquiry sent!' : 'Order sent!'}</h3>
      <p className="mx-auto mt-2 max-w-[320px] text-[15px] text-[var(--s-muted)]">The bakery has your details and will confirm with you shortly.</p>
      {wa && (
        <a href={wa} target="_blank" rel="noreferrer" className="mx-auto mt-6 flex h-12 w-fit items-center gap-2 bg-[#25D366] px-6 text-[15px] font-semibold text-white" style={{ borderRadius: 'var(--s-btn-radius)' }}>
          <MessageCircle size={18} /> Also send on WhatsApp
        </a>
      )}
      <button onClick={onClose} className="mt-4 text-[14px] text-[var(--s-muted)] underline">Back to the site</button>
    </div>
  )
}

export function OrderSheet({ doc, slug, open, onClose, cart, setCart }: { doc: SiteDoc; slug: string; open: boolean; onClose: () => void; cart: Cart; setCart: (c: Cart) => void }) {
  const items = doc.data.menu.filter((i) => cart[i.id])
  const total = items.reduce((s, i) => s + (i.price ?? 0) * cart[i.id], 0)
  const [form, setForm] = useState({ name: '', phone: '', fulfilment: 'pickup', date: '', message: '' })
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [wa, setWa] = useState<string | null>(null)
  const [err, setErr] = useState('')
  const setQty = (id: string, q: number) => {
    const next = { ...cart }
    if (q <= 0) delete next[id]
    else next[id] = q
    setCart(next)
  }
  const submit = async () => {
    setErr('')
    if (!form.name.trim() || form.phone.replace(/\D/g, '').length < 10) return setErr('Please add your name and a 10-digit phone number.')
    setState('busy')
    try {
      const r = await api.lead(slug, { kind: 'order', name: form.name, phone: form.phone, fulfilment: form.fulfilment, preferred_date: form.date, message: form.message,
        items: items.map((i) => ({ name: i.name, qty: cart[i.id] })) })
      setWa(r.whatsapp_url)
      setState('done')
      setCart({})
    } catch (e) {
      setErr((e as Error).message)
      setState('idle')
    }
  }
  const close = () => { onClose(); setTimeout(() => setState('idle'), 400) }
  const add = doc.data.menu.filter((i) => i.available && !cart[i.id]).slice(0, 4)

  return (
    <Sheet open={open} onClose={close} title="Your order">
      {state === 'done' ? <Done wa={wa} kind="order" onClose={close} /> : (
        <div className="space-y-6">
          {items.length === 0 ? (
            <div className="py-6 text-center text-[15px] text-[var(--s-muted)]"><ShoppingBag className="mx-auto mb-3 opacity-50" />Your bag is empty. Add something tasty:</div>
          ) : (
            <div className="divide-y divide-[var(--s-line)]">
              {items.map((i) => (
                <div key={i.id} className="flex items-center gap-3 py-3">
                  <Photo img={i.image} w={160} className="h-14 w-14 shrink-0" style={{ borderRadius: 'var(--s-radius-sm)' }} />
                  <div className="min-w-0 flex-1"><div className="truncate font-semibold">{i.name}</div><div className="text-[14px] text-[var(--s-muted)]">{price(i.price)}</div></div>
                  <div className="flex items-center gap-1 rounded-full bg-[var(--s-raised)] p-1">
                    <button onClick={() => setQty(i.id, cart[i.id] - 1)} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[var(--s-bg)]" aria-label="Less"><Minus size={14} /></button>
                    <span className="w-6 text-center text-[14px] font-semibold tabular-nums">{cart[i.id]}</span>
                    <button onClick={() => setQty(i.id, cart[i.id] + 1)} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[var(--s-bg)]" aria-label="More"><Plus size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
          {add.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {add.map((i: MenuItem) => (
                <button key={i.id} onClick={() => setQty(i.id, 1)} className="flex items-center gap-1.5 px-3 py-1.5 text-[13px] ring-1 ring-[var(--s-line)] hover:ring-[var(--s-accent)]" style={{ borderRadius: 'var(--s-btn-radius)' }}>
                  <Plus size={13} /> {i.name} <span className="text-[var(--s-muted)]">{price(i.price)}</span>
                </button>
              ))}
            </div>
          )}
          {items.length > 0 && (
            <>
              <div className="flex items-baseline justify-between border-t border-[var(--s-line)] pt-4 text-[17px] font-semibold"><span>Total</span><span>{price(total)}</span></div>
              <div className="space-y-3">
                <input className={field} style={{ borderRadius: 'var(--s-radius-sm)' }} placeholder="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                <input className={field} style={{ borderRadius: 'var(--s-radius-sm)' }} placeholder="Phone (WhatsApp)" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                <div className="grid grid-cols-2 gap-2">
                  {['pickup', ...(doc.data.delivery.available ? ['delivery'] : [])].map((f) => (
                    <button key={f} onClick={() => setForm({ ...form, fulfilment: f })} className={`h-11 text-[14px] font-semibold capitalize ring-1 ${form.fulfilment === f ? 'ring-2 ring-[var(--s-accent)]' : 'ring-[var(--s-line)]'}`} style={{ borderRadius: 'var(--s-radius-sm)' }}>{f}</button>
                  ))}
                </div>
                <input className={field} style={{ borderRadius: 'var(--s-radius-sm)' }} placeholder="When? (e.g. Saturday 5pm)" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                <textarea className={`${field} h-20 py-3`} style={{ borderRadius: 'var(--s-radius-sm)' }} placeholder="Anything else? (optional)" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
              </div>
              {err && <div className="text-[14px] text-red-600">{err}</div>}
              <button onClick={submit} disabled={state === 'busy'} className="flex h-14 w-full items-center justify-center gap-2 text-[16px] font-semibold disabled:opacity-60" style={{ background: 'var(--s-accent)', color: 'var(--s-accent-ink)', borderRadius: 'var(--s-btn-radius)' }}>
                {state === 'busy' ? <Loader2 className="animate-spin" size={18} /> : null} Send order · {price(total)}
              </button>
              <p className="text-center text-[12.5px] text-[var(--s-muted)]">No payment now. The bakery confirms availability with you first.</p>
            </>
          )}
        </div>
      )}
    </Sheet>
  )
}

export function CustomCakeSheet({ doc, slug, open, onClose }: { doc: SiteDoc; slug: string; open: boolean; onClose: () => void }) {
  const flavours: string[] = doc.content.custom_cakes?.flavours ?? []
  const [form, setForm] = useState({ name: '', phone: '', date: '', flavour: flavours[0] ?? '', size: '1 kg', message: '' })
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [wa, setWa] = useState<string | null>(null)
  const [err, setErr] = useState('')
  const submit = async () => {
    setErr('')
    if (!form.name.trim() || form.phone.replace(/\D/g, '').length < 10) return setErr('Please add your name and a 10-digit phone number.')
    setState('busy')
    try {
      const r = await api.lead(slug, { kind: 'custom_cake', name: form.name, phone: form.phone, preferred_date: form.date,
        message: `Custom cake · ${form.flavour || 'flavour TBD'} · ${form.size}${form.message ? ' · ' + form.message : ''}` })
      setWa(r.whatsapp_url)
      setState('done')
    } catch (e) {
      setErr((e as Error).message)
      setState('idle')
    }
  }
  const close = () => { onClose(); setTimeout(() => setState('idle'), 400) }
  return (
    <Sheet open={open} onClose={close} title="Custom cake enquiry">
      {state === 'done' ? <Done wa={wa} kind="custom_cake" onClose={close} /> : (
        <div className="space-y-3">
          {doc.data.custom_orders.notice && <p className="mb-2 px-4 py-3 text-[14px]" style={{ background: 'var(--s-accent-soft)', borderRadius: 'var(--s-radius-sm)' }}>{doc.data.custom_orders.notice}</p>}
          <input className={field} style={{ borderRadius: 'var(--s-radius-sm)' }} placeholder="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className={field} style={{ borderRadius: 'var(--s-radius-sm)' }} placeholder="Phone (WhatsApp)" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <input className={field} style={{ borderRadius: 'var(--s-radius-sm)' }} placeholder="Date of the occasion" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          {flavours.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {flavours.map((f) => (
                <button key={f} onClick={() => setForm({ ...form, flavour: f })} className={`px-3.5 py-2 text-[13.5px] ring-1 ${form.flavour === f ? 'ring-2 ring-[var(--s-accent)] font-semibold' : 'ring-[var(--s-line)]'}`} style={{ borderRadius: 'var(--s-btn-radius)' }}>{f}</button>
              ))}
            </div>
          )}
          <div className="grid grid-cols-4 gap-2 pt-1">
            {['½ kg', '1 kg', '2 kg', '3 kg+'].map((s) => (
              <button key={s} onClick={() => setForm({ ...form, size: s })} className={`h-11 text-[14px] ring-1 ${form.size === s ? 'ring-2 ring-[var(--s-accent)] font-semibold' : 'ring-[var(--s-line)]'}`} style={{ borderRadius: 'var(--s-radius-sm)' }}>{s}</button>
            ))}
          </div>
          <textarea className={`${field} h-24 py-3`} style={{ borderRadius: 'var(--s-radius-sm)' }} placeholder="Theme, message on the cake, eggless?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          {err && <div className="text-[14px] text-red-600">{err}</div>}
          <button onClick={submit} disabled={state === 'busy'} className="flex h-14 w-full items-center justify-center gap-2 text-[16px] font-semibold disabled:opacity-60" style={{ background: 'var(--s-accent)', color: 'var(--s-accent-ink)', borderRadius: 'var(--s-btn-radius)' }}>
            {state === 'busy' && <Loader2 className="animate-spin" size={18} />} Send enquiry
          </button>
        </div>
      )}
    </Sheet>
  )
}
