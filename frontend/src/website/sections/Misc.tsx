import { AnimatePresence, motion } from 'framer-motion'
import { AtSign, Menu as MenuIcon, MessageCircle, Minus, Plus, ShoppingBag, X } from 'lucide-react'
import { useState } from 'react'
import { useSite } from '../context'
import { upcomingNotice, activeOffers, waLink } from '../format'
import { Btn, Eyebrow, fluid, H, Reveal, Wrap } from '../ui'

export function Announcement() {
  const { doc } = useSite()
  const notice = upcomingNotice(doc)
  const offer = activeOffers(doc)[0]
  const text = notice ?? (offer ? `${offer.badge ? offer.badge + ' · ' : ''}${offer.title}` : null)
  if (!text) return null
  return (
    <div className="bg-[var(--s-deep)] px-4 py-2.5 text-center text-[13px] font-medium text-[var(--s-on-deep)]">
      {notice ? '⚠︎ ' : '✦ '}{text}
    </div>
  )
}

export function Nav({ cartCount }: { cartCount: number }) {
  const { doc, openOrder, mode } = useSite()
  const [open, setOpen] = useState(false)
  const ids = doc.sections.filter((s) => !s.hidden).map((s) => s.type)
  const links = [
    ['menu', 'Menu', '#menu'], ['custom_cakes', 'Cakes', '#cakes'], ['story', 'About', '#about'], ['gallery', 'Gallery', '#gallery'], ['visit', 'Visit', '#visit'],
  ].filter(([t]) => ids.includes(t))
  return (
    <header className={`${mode === 'edit' ? 'relative' : 'sticky top-0'} z-40 border-b border-[var(--s-line)]/70 bg-[var(--s-bg)]/85 backdrop-blur-xl`}>
      <div className="mx-auto flex h-[68px] max-w-[1240px] items-center justify-between px-5 @3xl:h-[76px] @3xl:px-10">
        <a href="#top" className="text-[22px] @3xl:text-[25px]" style={{ fontFamily: 'var(--s-font-h)', fontWeight: 'var(--s-h-weight)' as never, textTransform: 'var(--s-h-case)' as never, letterSpacing: 'var(--s-h-track)' }}>
          {doc.data.business.name}
        </a>
        <nav className="hidden items-center gap-8 text-[14.5px] text-[var(--s-muted)] @3xl:flex">
          {links.map(([, label, href]) => <a key={href} href={href} className="transition hover:text-[var(--s-ink)]">{label}</a>)}
        </nav>
        <div className="flex items-center gap-2">
          <button type="button" onClick={openOrder} className="relative flex h-11 items-center gap-2 px-4 text-[14px] font-semibold" style={{ background: 'var(--s-ink)', color: 'var(--s-bg)', borderRadius: 'var(--s-btn-radius)' }}>
            <ShoppingBag size={16} /> <span className="hidden @md:inline">Order</span>
            {cartCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--s-accent)] px-1 text-[11px] text-[var(--s-accent-ink)]">{cartCount}</span>}
          </button>
          <button type="button" onClick={() => setOpen(true)} className="flex h-11 w-11 items-center justify-center @3xl:hidden" aria-label="Open menu"><MenuIcon size={22} /></button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-[var(--s-bg)] p-5 @3xl:hidden">
            <div className="flex items-center justify-between"><span className="text-[22px]" style={{ fontFamily: 'var(--s-font-h)' }}>{doc.data.business.name}</span><button onClick={() => setOpen(false)} className="p-2" aria-label="Close"><X /></button></div>
            <div className="mt-10 space-y-2">
              {links.map(([, label, href], i) => (
                <motion.a key={href} href={href} onClick={() => setOpen(false)} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                  className="block border-b border-[var(--s-line)] py-4 text-[30px]" style={{ fontFamily: 'var(--s-font-h)' }}>{label}</motion.a>
              ))}
            </div>
            <div className="mt-8"><Btn size="lg" onClick={() => { setOpen(false); openOrder() }}>Start an order</Btn></div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

export function Faq() {
  const { doc } = useSite()
  const [open, setOpen] = useState<string | null>(doc.data.faqs[0]?.id ?? null)
  if (!doc.data.faqs.length) return null
  return (
    <Wrap id="faq" className="py-16 @3xl:py-24">
      <div className="grid gap-10 @3xl:grid-cols-[1fr_1.6fr]">
        <Reveal><Eyebrow>FAQ</Eyebrow><H style={fluid(2.1, 4.6, 3.6)}>{doc.content.faq?.title ?? 'Good to know'}</H></Reveal>
        <div className="divide-y divide-[var(--s-line)] border-y border-[var(--s-line)]">
          {doc.data.faqs.map((f) => (
            <div key={f.id}>
              <button type="button" onClick={() => setOpen(open === f.id ? null : f.id)} className="flex w-full items-center justify-between gap-4 py-5 text-left text-[17px] font-semibold">
                {f.q}
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--s-raised)]">{open === f.id ? <Minus size={15} /> : <Plus size={15} />}</span>
              </button>
              <AnimatePresence initial={false}>
                {open === f.id && (
                  <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden pb-5 pr-12 text-[15.5px] leading-relaxed text-[var(--s-muted)]">
                    {f.a}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </Wrap>
  )
}

export function CtaBand({ variant }: { variant: string }) {
  const { doc, openOrder } = useSite()
  const c = doc.content.cta_band
  const dark = variant !== 'accent'
  return (
    <Wrap className="py-10 @3xl:py-16">
      <Reveal>
        <div className="relative overflow-hidden px-7 py-14 text-center @3xl:px-16 @3xl:py-20" style={{ background: dark ? 'var(--s-deep)' : 'var(--s-accent)', color: dark ? 'var(--s-on-deep)' : 'var(--s-accent-ink)', borderRadius: 'calc(var(--s-radius) * 1.6)' }}>
          <div className="absolute -left-16 -top-16 h-56 w-56 rounded-full opacity-20" style={{ background: dark ? 'var(--s-accent)' : '#fff' }} />
          <div className="absolute -bottom-20 -right-10 h-64 w-64 rounded-full opacity-10" style={{ background: dark ? 'var(--s-accent)' : '#fff' }} />
          <H className="relative mx-auto max-w-[760px]" style={fluid(2.1, 5.4, 4.4)}>{c.title}</H>
          <p className="relative mx-auto mt-4 max-w-[520px] text-[17px] opacity-80">{c.body}</p>
          <div className="relative mt-8 flex justify-center"><Btn size="lg" variant={dark ? 'accent' : 'ink'} onClick={openOrder}>{c.cta}</Btn></div>
        </div>
      </Reveal>
    </Wrap>
  )
}

export function Footer() {
  const { doc } = useSite()
  const ct = doc.data.contact
  const wa = waLink(doc, `Hi ${doc.data.business.name}!`)
  return (
    <footer className="mt-8 border-t border-[var(--s-line)]">
      <div className="mx-auto flex max-w-[1240px] flex-col justify-between gap-6 px-5 py-12 @3xl:flex-row @3xl:items-end @3xl:px-10">
        <div>
          <div className="text-[30px]" style={{ fontFamily: 'var(--s-font-h)', fontWeight: 'var(--s-h-weight)' as never, textTransform: 'var(--s-h-case)' as never }}>{doc.data.business.name}</div>
          <p className="mt-2 max-w-[360px] text-[14.5px] text-[var(--s-muted)]">{doc.content.footer?.tagline}</p>
        </div>
        <div className="flex flex-wrap gap-3 text-[14px]">
          {wa && <a href={wa} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-full bg-[var(--s-raised)] px-4 py-2"><MessageCircle size={15} /> WhatsApp</a>}
          {ct.instagram && <a href={`https://instagram.com/${ct.instagram}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-full bg-[var(--s-raised)] px-4 py-2"><AtSign size={15} /> Instagram</a>}
        </div>
      </div>
      <div className="mx-auto max-w-[1240px] px-5 pb-8 text-[12.5px] text-[var(--s-muted)] @3xl:px-10">© {new Date().getFullYear()} {doc.data.business.name} · Website by Kadai</div>
    </footer>
  )
}
