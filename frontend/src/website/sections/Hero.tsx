import { motion } from 'framer-motion'
import { ArrowRight, MapPin, Star } from 'lucide-react'
import { useSite } from '../context'
import { openNow, price } from '../format'
import { Btn, Eyebrow, fluid, H, Photo } from '../ui'

export function Hero({ variant }: { variant: string }) {
  const { doc, openOrder } = useSite()
  const c = doc.content.hero
  const star = doc.data.menu.find((i) => i.featured) ?? doc.data.menu[0]
  const status = openNow(doc)
  const loc = doc.data.business.location
  const ctas = (light = false) => (
    <div className="mt-8 flex flex-wrap gap-3">
      <Btn size="lg" variant={light ? 'light' : 'accent'} onClick={openOrder}>{c.cta_primary} <ArrowRight size={17} /></Btn>
      <Btn size="lg" variant="ghost" href="#menu" className={light ? '!text-white [box-shadow:inset_0_0_0_1.5px_rgba(255,255,255,0.5)!important]' : ''}>{c.cta_secondary}</Btn>
    </div>
  )
  const facts = (light = false) => (
    <div className={`mt-9 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13.5px] ${light ? 'text-white/85' : 'text-[var(--s-muted)]'}`}>
      <span className="flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full ${status.open ? 'bg-emerald-500' : 'bg-amber-500'}`} /> {status.label}
      </span>
      {loc && <span className="flex items-center gap-1.5"><MapPin size={14} /> {loc}</span>}
    </div>
  )

  if (variant === 'fullbleed') {
    return (
      <section className="relative isolate flex min-h-[640px] items-end overflow-hidden @3xl:min-h-[760px]">
        <motion.div className="absolute inset-0 -z-10" initial={{ scale: 1.12 }} animate={{ scale: 1 }} transition={{ duration: 1.8, ease: [0.2, 0.7, 0.2, 1] }}>
          <Photo img={c.image} w={2000} eager className="h-full w-full" />
        </motion.div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/35 to-black/10" />
        <div className="mx-auto w-full max-w-[1240px] px-5 pb-14 @3xl:px-10 @3xl:pb-20">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.2 }} className="max-w-[760px] text-white">
            <Eyebrow light>{c.eyebrow}</Eyebrow>
            <H as="h1" style={fluid(2.7, 8, 6.4)}>{c.headline}</H>
            <p className="mt-6 max-w-[560px] text-[17px] leading-relaxed text-white/85 @3xl:text-[19px]">{c.subheadline}</p>
            {ctas(true)}
            {facts(true)}
          </motion.div>
        </div>
      </section>
    )
  }

  if (variant === 'editorial') {
    const side = doc.data.menu.filter((i) => i.image && i.image.id !== c.image?.id).slice(0, 2)
    return (
      <section className="overflow-hidden pb-16 pt-10 @3xl:pb-24 @3xl:pt-16">
        <div className="mx-auto max-w-[1240px] px-5 text-center @3xl:px-10">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9 }}>
            <div className="flex justify-center"><Eyebrow>{c.eyebrow}</Eyebrow></div>
            <H as="h1" className="mx-auto max-w-[1000px]" style={fluid(2.9, 9.2, 7.6)}>{c.headline}</H>
            <p className="mx-auto mt-6 max-w-[620px] text-[17px] leading-relaxed text-[var(--s-muted)] @3xl:text-[19px]">{c.subheadline}</p>
            <div className="flex justify-center">{ctas()}</div>
          </motion.div>
        </div>
        <div className="relative mx-auto mt-14 grid max-w-[1240px] grid-cols-12 items-end gap-3 px-5 @3xl:mt-20 @3xl:gap-5 @3xl:px-10">
          {[side[0], null, side[1]].map((it, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 60 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.25 + i * 0.12, ease: [0.2, 0.7, 0.2, 1] }}
              className={i === 1 ? 'col-span-6' : 'col-span-3'}
            >
              {i === 1 ? (
                <Photo img={c.image} w={1600} eager className="aspect-[4/5] w-full" style={{ borderRadius: 'calc(var(--s-radius) * 1.4)' }} />
              ) : (
                <div className={i === 0 ? '-mb-0 @3xl:mb-16' : '@3xl:mb-28'}>
                  <Photo img={it?.image} w={700} className="aspect-[3/4] w-full" style={{ borderRadius: 'var(--s-radius)' }} />
                  {it && <div className="mt-3 hidden text-left text-[13px] @3xl:block"><span className="font-semibold">{it.name}</span> <span className="text-[var(--s-muted)]">{price(it.price)}</span></div>}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </section>
    )
  }

  // split (default)
  return (
    <section className="mx-auto grid max-w-[1240px] items-center gap-10 px-5 pb-16 pt-8 @3xl:grid-cols-[1.05fr_1fr] @3xl:gap-14 @3xl:px-10 @3xl:pb-24 @3xl:pt-14">
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9 }}>
        <Eyebrow>{c.eyebrow}</Eyebrow>
        <H as="h1" style={fluid(2.7, 6.6, 5.6)}>{c.headline}</H>
        <p className="mt-6 max-w-[520px] text-[17px] leading-relaxed text-[var(--s-muted)] @3xl:text-[18.5px]">{c.subheadline}</p>
        {ctas()}
        {facts()}
      </motion.div>
      <motion.div className="relative" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.1, ease: [0.2, 0.7, 0.2, 1] }}>
        <div className="absolute -right-6 -top-6 h-40 w-40 rounded-full bg-[var(--s-accent-soft)] @3xl:h-56 @3xl:w-56" />
        <Photo img={c.image} w={1400} eager className="relative aspect-[4/5] w-full shadow-[0_40px_80px_-40px_rgba(0,0,0,0.45)]" style={{ borderRadius: 'calc(var(--s-radius) * 1.6)' }} />
        {star && (
          <motion.div
            initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.7, duration: 0.7 }}
            className="absolute -left-3 bottom-8 flex items-center gap-3 bg-[var(--s-surface)] p-2.5 pr-5 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.4)] @3xl:-left-10"
            style={{ borderRadius: 'var(--s-radius)' }}
          >
            <Photo img={star.image} w={200} className="h-14 w-14" style={{ borderRadius: 'var(--s-radius-sm)' }} />
            <div>
              <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--s-accent)]"><Star size={11} fill="currentColor" /> {star.tags.includes('bestseller') ? 'Best seller' : 'Top pick'}</div>
              <div className="text-[15px] font-semibold">{star.name}</div>
              <div className="text-[13px] text-[var(--s-muted)]">{price(star.price)}</div>
            </div>
          </motion.div>
        )}
      </motion.div>
    </section>
  )
}
