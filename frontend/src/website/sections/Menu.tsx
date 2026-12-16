import { AnimatePresence, motion } from 'framer-motion'
import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSite } from '../context'
import { price } from '../format'
import type { MenuItem } from '../types'
import { Btn, Eyebrow, fluid, H, Photo, Reveal, TAG_LABEL, Wrap } from '../ui'

function Tags({ item, overlay = false }: { item: MenuItem; overlay?: boolean }) {
  if (!item.tags.length && item.available) return null
  return (
    <div className={`flex flex-wrap gap-1.5 ${overlay ? 'absolute left-3 top-3' : ''}`}>
      {!item.available && <span className="rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-white">Sold out today</span>}
      {item.tags.slice(0, 2).map((t) => (
        <span key={t} className="rounded-full bg-[var(--s-surface)]/95 px-2.5 py-1 text-[11px] font-semibold text-[var(--s-ink)] shadow-sm backdrop-blur">
          {TAG_LABEL[t] ?? t}
        </span>
      ))}
    </div>
  )
}

function AddBtn({ item }: { item: MenuItem }) {
  const { add } = useSite()
  if (!item.available) return null
  return (
    <button
      type="button"
      onClick={() => add(item)}
      aria-label={`Add ${item.name}`}
      className="flex h-9 w-9 shrink-0 items-center @3xl:h-10 @3xl:w-10 justify-center transition hover:scale-105 active:scale-95"
      style={{ background: 'var(--s-ink)', color: 'var(--s-bg)', borderRadius: 'var(--s-btn-radius)' }}
    >
      <Plus size={18} />
    </button>
  )
}

function Card({ item }: { item: MenuItem }) {
  return (
    <motion.article layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="group">
      <div className="relative overflow-hidden" style={{ borderRadius: 'var(--s-radius)' }}>
        <Photo img={item.image} w={800} className={`aspect-[4/3.4] w-full transition duration-700 group-hover:scale-[1.06] ${item.available ? '' : 'grayscale-[60%] opacity-70'}`} />
        <Tags item={item} overlay />
      </div>
      <div className="mt-3 flex items-start justify-between gap-2 @3xl:mt-4 @3xl:gap-4">
        <div className="min-w-0">
          <h3 className="text-[15.5px] font-semibold leading-snug @3xl:text-[18px]" style={{ fontFamily: 'var(--s-font-h)', textTransform: 'var(--s-h-case)' as never }}>{item.name}</h3>
          {item.description && <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-[var(--s-muted)] @3xl:text-[14px]">{item.description}</p>}
          <div className="mt-1.5 text-[15px] font-semibold text-[var(--s-accent)] @3xl:text-[16px]">{price(item.price)}</div>
        </div>
        <AddBtn item={item} />
      </div>
    </motion.article>
  )
}

function BoardRow({ item }: { item: MenuItem }) {
  return (
    <motion.div layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={`flex gap-4 py-5 ${item.available ? '' : 'opacity-55'}`}>
      <Photo img={item.image} w={240} className="h-16 w-16 shrink-0 rounded-full @3xl:h-[72px] @3xl:w-[72px]" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-3">
          <h3 className="shrink-0 text-[19px] font-semibold" style={{ fontFamily: 'var(--s-font-h)', textTransform: 'var(--s-h-case)' as never }}>{item.name}</h3>
          <span className="min-w-6 flex-1 translate-y-[-4px] border-b-2 border-dotted border-[var(--s-line)]" />
          <span className="shrink-0 text-[17px] font-semibold">{price(item.price)}</span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-3">
          <p className="text-[14px] text-[var(--s-muted)]">{item.description}</p>
          <div className="flex shrink-0 items-center gap-2"><Tags item={item} /><AddBtn item={item} /></div>
        </div>
      </div>
    </motion.div>
  )
}

export function Menu({ variant }: { variant: string }) {
  const { doc, openOrder } = useSite()
  const c = doc.content.menu
  const cats = doc.data.categories.filter((cat) => doc.data.menu.some((i) => i.category === cat))
  const [cat, setCat] = useState<string>('All')
  const items = useMemo(() => doc.data.menu.filter((i) => cat === 'All' || i.category === cat), [doc.data.menu, cat])

  const tabs = cats.length > 1 && (
    <div className="-mx-5 mb-10 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] @3xl:mx-0 @3xl:flex-wrap @3xl:px-0">
      {['All', ...cats].map((x) => (
        <button
          key={x}
          type="button"
          onClick={() => setCat(x)}
          className="relative h-10 shrink-0 px-4 text-[14px] font-medium transition"
          style={{ borderRadius: 'var(--s-btn-radius)', color: cat === x ? 'var(--s-bg)' : 'var(--s-ink)', boxShadow: cat === x ? 'none' : 'inset 0 0 0 1.5px var(--s-line)' }}
        >
          {cat === x && <motion.span layoutId={`tab-${doc.data.business.name}`} className="absolute inset-0 -z-0" style={{ background: 'var(--s-ink)', borderRadius: 'var(--s-btn-radius)' }} />}
          <span className="relative">{x}</span>
        </button>
      ))}
    </div>
  )

  const head = (
    <Reveal className="mb-10 flex flex-col justify-between gap-5 @3xl:flex-row @3xl:items-end">
      <div className="max-w-[640px]">
        <Eyebrow>{c.eyebrow}</Eyebrow>
        <H style={fluid(2.2, 5, 4)}>{c.title}</H>
        {c.intro && <p className="mt-4 text-[16.5px] leading-relaxed text-[var(--s-muted)]">{c.intro}</p>}
      </div>
      <Btn variant="ghost" onClick={openOrder}>Start an order</Btn>
    </Reveal>
  )

  if (variant === 'board') {
    const half = Math.ceil(items.length / 2)
    return (
      <Wrap id="menu" className="py-16 @3xl:py-24">
        {head}
        {tabs}
        <div className="border-y-2 border-[var(--s-ink)] px-1 py-3 @3xl:px-8 @3xl:py-6" style={{ borderRadius: 2 }}>
          <div className="grid @3xl:grid-cols-2 @3xl:gap-x-14">
            {[items.slice(0, half), items.slice(half)].map((col, i) => (
              <div key={i} className="divide-y divide-[var(--s-line)]">{col.map((it) => <BoardRow key={it.id} item={it} />)}</div>
            ))}
          </div>
        </div>
      </Wrap>
    )
  }

  if (variant === 'showcase' && items.length >= 3) {
    const [lead, ...rest] = [...items].sort((a, b) => Number(b.featured) - Number(a.featured))
    return (
      <Wrap id="menu" className="py-16 @3xl:py-24">
        {head}
        {tabs}
        <div className="grid gap-8 @3xl:grid-cols-[1.1fr_1fr] @3xl:gap-10">
          <Reveal className="group relative overflow-hidden" >
            <div className="relative overflow-hidden" style={{ borderRadius: 'calc(var(--s-radius) * 1.3)' }}>
              <Photo img={lead.image} w={1400} className="aspect-[4/4.4] w-full transition duration-1000 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <Tags item={lead} overlay />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 text-white @3xl:p-8">
                <div>
                  <div className="text-[12px] font-semibold uppercase tracking-[0.18em] text-white/75">Featured</div>
                  <H as="h3" style={fluid(1.8, 3.6, 2.8)}>{lead.name}</H>
                  {lead.description && <p className="mt-2 max-w-[400px] text-[15px] text-white/85">{lead.description}</p>}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-3">
                  <span className="text-[22px] font-semibold">{price(lead.price)}</span>
                  <AddBtn item={lead} />
                </div>
              </div>
            </div>
          </Reveal>
          <div className="grid grid-cols-2 gap-x-5 gap-y-8">
            <AnimatePresence>{rest.slice(0, 4).map((it) => <Card key={it.id} item={it} />)}</AnimatePresence>
          </div>
        </div>
        {rest.length > 4 && (
          <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-8 @3xl:grid-cols-4">{rest.slice(4).map((it) => <Card key={it.id} item={it} />)}</div>
        )}
      </Wrap>
    )
  }

  return (
    <Wrap id="menu" className="py-16 @3xl:py-24">
      {head}
      {tabs}
      <div className="grid grid-cols-2 gap-x-4 gap-y-9 @3xl:gap-x-6 @3xl:gap-y-12 @4xl:grid-cols-3">
        <AnimatePresence mode="popLayout">{items.map((it) => <Card key={it.id} item={it} />)}</AnimatePresence>
      </div>
    </Wrap>
  )
}
