import { motion } from 'framer-motion'
import { ArrowRight, CalendarDays, Gift, Sparkle } from 'lucide-react'
import { useSite } from '../context'
import { activeOffers, fmtDate, price } from '../format'
import { Btn, Eyebrow, fluid, H, Photo, Reveal, Wrap } from '../ui'

export function Highlights({ variant }: { variant: string }) {
  const { doc } = useSite()
  const items: string[] = doc.content.highlights?.items ?? []
  if (!items.length) return null
  if (variant === 'row') {
    return (
      <Wrap className="py-10">
        <div className="grid gap-6 border-y border-[var(--s-line)] py-8 @3xl:grid-cols-3">
          {items.slice(0, 3).map((t, i) => (
            <Reveal key={t} delay={i * 0.08} className="flex gap-4">
              <span className="text-[34px] leading-none text-[var(--s-accent)]" style={{ fontFamily: 'var(--s-font-h)' }}>0{i + 1}</span>
              <p className="text-[16px] font-medium leading-snug">{t}</p>
            </Reveal>
          ))}
        </div>
      </Wrap>
    )
  }
  const loop = [...items, ...items, ...items, ...items]
  return (
    <div className="overflow-hidden border-y border-[var(--s-line)] bg-[var(--s-accent)] py-4 text-[var(--s-accent-ink)]">
      <motion.div className="flex w-max gap-10" animate={{ x: ['0%', '-50%'] }} transition={{ duration: 38, ease: 'linear', repeat: Infinity }}>
        {loop.map((t, i) => (
          <span key={i} className="flex items-center gap-10 whitespace-nowrap text-[15px] font-semibold tracking-wide @3xl:text-[17px]">
            {t} <Sparkle size={14} fill="currentColor" />
          </span>
        ))}
      </motion.div>
    </div>
  )
}

export function Offers() {
  const { doc, mode, openOrder } = useSite()
  const offers = activeOffers(doc)
  if (!offers.length) {
    if (mode !== 'edit') return null
    return (
      <Wrap className="py-6">
        <div className="flex items-center justify-center gap-2 border-2 border-dashed border-[var(--s-line)] py-6 text-[14px] text-[var(--s-muted)]" style={{ borderRadius: 'var(--s-radius)' }}>
          <Gift size={16} /> No offers running. Ask the assistant to create one; this block appears automatically.
        </div>
      </Wrap>
    )
  }
  return (
    <Wrap id="offers" className="py-12 @3xl:py-16">
      <Reveal className="mb-8"><Eyebrow>Right now</Eyebrow><H style={fluid(1.9, 4, 3)}>{doc.content.offers?.title ?? 'Offers'}</H></Reveal>
      <div className="grid gap-5 @3xl:grid-cols-2">
        {offers.map((o, i) => (
          <Reveal key={o.id} delay={i * 0.08}>
            <div className="relative flex h-full flex-col justify-between overflow-hidden p-7 @3xl:p-9" style={{ background: i % 2 ? 'var(--s-raised)' : 'var(--s-accent-soft)', borderRadius: 'calc(var(--s-radius) * 1.3)' }}>
              <Gift className="absolute -right-4 -top-4 h-28 w-28 rotate-12 text-[var(--s-accent)] opacity-[0.12]" />
              <div>
                {o.badge && <span className="mb-4 inline-block px-3 py-1 text-[12px] font-bold uppercase tracking-wider" style={{ background: 'var(--s-accent)', color: 'var(--s-accent-ink)', borderRadius: 'var(--s-btn-radius)' }}>{o.badge}</span>}
                <H as="h3" style={fluid(1.5, 3, 2.1)}>{o.title}</H>
                {o.description && <p className="mt-3 text-[15.5px] leading-relaxed text-[var(--s-muted)]">{o.description}</p>}
              </div>
              <div className="mt-6 flex items-center justify-between gap-4">
                {o.ends_on ? <span className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--s-muted)]"><CalendarDays size={14} /> Until {fmtDate(o.ends_on)}</span> : <span />}
                <button type="button" onClick={openOrder} className="flex items-center gap-1.5 text-[14px] font-semibold text-[var(--s-accent)] hover:gap-2.5 transition-all">Order now <ArrowRight size={15} /></button>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </Wrap>
  )
}

export function CustomCakes({ variant }: { variant: string }) {
  const { doc, openCustom } = useSite()
  const c = doc.content.custom_cakes
  const cakes = doc.data.menu.filter((i) => i.category === 'Cakes' && i.price)
  const from = cakes.length ? Math.min(...cakes.map((i) => i.price as number)) : null
  const body = (light = false) => (
    <>
      <Eyebrow light={light}>{c.eyebrow}</Eyebrow>
      <H style={fluid(2.2, 5.2, 4.2)}>{c.title}</H>
      <p className={`mt-5 text-[16.5px] leading-relaxed ${light ? 'text-white/85' : 'text-[var(--s-muted)]'}`}>{c.body}</p>
      {c.flavours?.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {c.flavours.map((f: string) => (
            <span key={f} className={`px-3.5 py-1.5 text-[13.5px] font-medium ${light ? 'bg-white/15 text-white' : 'bg-[var(--s-raised)]'}`} style={{ borderRadius: 'var(--s-btn-radius)' }}>{f}</span>
          ))}
        </div>
      )}
      <div className="mt-8 flex flex-wrap items-center gap-5">
        <Btn size="lg" variant={light ? 'light' : 'accent'} onClick={openCustom}>{c.cta} <ArrowRight size={17} /></Btn>
        {from && <span className={`text-[14px] ${light ? 'text-white/80' : 'text-[var(--s-muted)]'}`}>Cakes from <b className={light ? 'text-white' : 'text-[var(--s-ink)]'}>{price(from)}</b></span>}
      </div>
    </>
  )
  if (variant === 'banner') {
    return (
      <section id="cakes" className="relative isolate my-8 overflow-hidden">
        <Photo img={c.image} w={2000} className="absolute inset-0 -z-10 h-full w-full" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/80 via-black/55 to-black/10" />
        <Wrap className="py-24 text-white @3xl:py-32"><Reveal className="max-w-[560px]">{body(true)}</Reveal></Wrap>
      </section>
    )
  }
  return (
    <Wrap id="cakes" className="py-16 @3xl:py-24">
      <div className="grid items-center gap-10 @3xl:grid-cols-2 @3xl:gap-16">
        <Reveal className="relative">
          <Photo img={c.image} w={1300} className="aspect-[4/5] w-full" style={{ borderRadius: 'calc(var(--s-radius) * 1.5)' }} />
          <div className="absolute -bottom-5 -right-3 hidden rotate-[-4deg] px-5 py-4 text-center shadow-xl @3xl:block" style={{ background: 'var(--s-accent)', color: 'var(--s-accent-ink)', borderRadius: 'var(--s-radius)' }}>
            <div className="text-[12px] font-semibold uppercase tracking-wider opacity-85">Made to order</div>
            <div className="text-[20px] font-semibold" style={{ fontFamily: 'var(--s-font-h)' }}>Your design</div>
          </div>
        </Reveal>
        <Reveal delay={0.1}>{body()}</Reveal>
      </div>
    </Wrap>
  )
}

export function Story({ variant }: { variant: string }) {
  const { doc } = useSite()
  const c = doc.content.story
  const paras = String(c.body || '').split(/\n\n+/)
  const allPoints: string[] = doc.content.highlights?.items ?? []
  // Don't repeat the owner's sentences twice: only list points the story text doesn't already say.
  const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]/g, '')
  const points = allPoints.filter((p) => !norm(String(c.body || '')).includes(norm(p)))
  if (variant === 'centered') {
    return (
      <section id="about" className="bg-[var(--s-raised)] py-20 @3xl:py-28">
        <Wrap className="text-center">
          <Reveal>
            <div className="flex justify-center"><Eyebrow>{c.eyebrow}</Eyebrow></div>
            <H className="mx-auto max-w-[900px]" style={fluid(2, 4.6, 3.8)}>{c.title}</H>
            <div className="mx-auto mt-7 max-w-[680px] space-y-4 text-[17.5px] leading-relaxed text-[var(--s-muted)]">{paras.map((p, i) => <p key={i}>{p}</p>)}</div>
            <Photo img={c.image} w={1600} className="mx-auto mt-12 aspect-[16/7] w-full" style={{ borderRadius: 'calc(var(--s-radius) * 1.4)' }} />
          </Reveal>
        </Wrap>
      </section>
    )
  }
  return (
    <Wrap id="about" className="py-16 @3xl:py-24">
      <div className="grid items-center gap-10 @3xl:grid-cols-[1fr_1.1fr] @3xl:gap-16">
        <Reveal className="@3xl:order-2">
          <Eyebrow>{c.eyebrow}</Eyebrow>
          <H style={fluid(2.1, 4.8, 3.9)}>{c.title}</H>
          <div className="mt-6 space-y-4 text-[17px] leading-relaxed text-[var(--s-muted)]">{paras.map((p, i) => <p key={i}>{p}</p>)}</div>
          {points.length > 0 && (
            <ul className="mt-8 space-y-3">
              {points.slice(0, 3).map((p, i) => (
                <li key={p} className="flex items-start gap-4 border-t border-[var(--s-line)] pt-3 text-[15.5px] font-medium">
                  <span className="text-[13px] font-semibold text-[var(--s-accent)]">0{i + 1}</span>{p}
                </li>
              ))}
            </ul>
          )}
        </Reveal>
        <Reveal className="@3xl:order-1">
          <Photo img={c.image} w={1300} className="aspect-[5/6] w-full" style={{ borderRadius: 'calc(var(--s-radius) * 1.5)' }} />
        </Reveal>
      </div>
    </Wrap>
  )
}

export function Gallery({ variant }: { variant: string }) {
  const { doc } = useSite()
  const c = doc.content.gallery
  const imgs = (c.images ?? []).filter(Boolean)
  if (!imgs.length) return null
  return (
    <section id="gallery" className="py-16 @3xl:py-24">
      <Wrap><Reveal className="mb-10 max-w-[620px]"><Eyebrow>Gallery</Eyebrow><H style={fluid(2.1, 4.8, 3.9)}>{c.title}</H>{c.subtitle && <p className="mt-4 text-[16.5px] text-[var(--s-muted)]">{c.subtitle}</p>}</Reveal></Wrap>
      {variant === 'strip' ? (
        <div className="flex snap-x gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] @3xl:px-10">
          {imgs.map((im: any, i: number) => (
            <Photo key={i} img={im} w={900} className="aspect-[3/4] w-[70%] shrink-0 snap-start @3xl:w-[30%]" style={{ borderRadius: 'var(--s-radius)' }} />
          ))}
        </div>
      ) : (
        <Wrap>
          <div className="columns-2 gap-3 @3xl:columns-3 @3xl:gap-5">
            {imgs.map((im: any, i: number) => (
              <Reveal key={i} delay={(i % 3) * 0.07} className="mb-3 break-inside-avoid @3xl:mb-5">
                <div className="group overflow-hidden" style={{ borderRadius: 'var(--s-radius)' }}>
                  <Photo img={im} w={900} className={`w-full transition duration-700 group-hover:scale-105 ${['aspect-[4/5]', 'aspect-square', 'aspect-[4/3]'][i % 3]}`} />
                </div>
              </Reveal>
            ))}
          </div>
        </Wrap>
      )}
    </section>
  )
}
