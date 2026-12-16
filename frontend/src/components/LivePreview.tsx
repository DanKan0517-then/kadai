import { AnimatePresence, motion } from 'framer-motion'
import { AtSign, Clock, MapPin, Phone } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { brandVars, slugify } from '../lib/theme'
import type { ContactValue, HoursValue, InterviewState } from '../lib/types'
import { useStore } from '../store'

const SITE_W = 960
const DAYS: [string, string][] = [['mon', 'Monday'], ['tue', 'Tuesday'], ['wed', 'Wednesday'], ['thu', 'Thursday'], ['fri', 'Friday'], ['sat', 'Saturday'], ['sun', 'Sunday']]

/** The owner's website, building itself as they answer. Rendered at desktop width, then scaled to fit. */
export function LivePreview({ state, tall = false }: { state: InterviewState; tall?: boolean }) {
  const draftStyle = useStore((s) => s.draftStyle)
  const draft = useStore((s) => s.draftAnswer)
  const wrap = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.4)
  const [h, setH] = useState(600)

  useEffect(() => {
    const ro = new ResizeObserver(() => {
      if (wrap.current) setScale(wrap.current.clientWidth / SITE_W)
      if (inner.current) setH(inner.current.offsetHeight)
    })
    if (wrap.current) ro.observe(wrap.current)
    if (inner.current) ro.observe(inner.current)
    return () => ro.disconnect()
  }, [])

  const answers = useMemo(() => {
    const a = { ...state.answers }
    if (draft) a[draft.key] = draft.value
    return a
  }, [state.answers, draft])

  const style = draftStyle ?? state.style
  const name = state.identity.name || 'Your business'
  const offTitle = state.progress.find((p) => p.key === 'offerings')?.title ?? 'Offerings'

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-lift">
      <div className="flex items-center gap-3 border-b border-line bg-[#FBFAF8] px-3.5 py-2.5">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FF6159]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28C941]" />
        </div>
        <div className="flex-1 truncate rounded-md bg-white px-3 py-1 text-center text-[11.5px] text-ink-mute ring-1 ring-line">
          {slugify(name)}.kadai.site
        </div>
        <span className="flex items-center gap-1.5 text-[11px] font-medium text-moss">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-pulseRing rounded-full bg-moss" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-moss" />
          </span>
          Live
        </span>
      </div>
      <div ref={wrap} className={`relative overflow-y-auto overflow-x-hidden ${tall ? 'max-h-[calc(100vh-180px)]' : 'max-h-[calc(100vh-210px)]'}`}>
        <div style={{ height: h * scale }}>
          <div
            ref={inner}
            style={{ ...brandVars(style), width: SITE_W, transform: `scale(${scale})`, transformOrigin: 'top left', fontFamily: 'var(--b-font-body)' }}
            className="bg-[var(--b-bg)] text-[var(--b-text)] transition-colors duration-500"
          >
            <Site state={state} answers={answers} name={name} offTitle={offTitle} styled={!!style} />
          </div>
        </div>
      </div>
    </div>
  )
}

const H = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={className} style={{ fontFamily: 'var(--b-font-heading)', textTransform: 'var(--b-heading-case)' as never, letterSpacing: 'var(--b-heading-track)' }}>
    {children}
  </div>
)

const Btn = ({ children, ghost = false }: { children: ReactNode; ghost?: boolean }) => (
  <span
    className="inline-flex items-center px-5 py-3 text-[15px] font-semibold"
    style={ghost
      ? { border: '1.5px solid var(--b-line)', borderRadius: 'var(--b-btn-radius)' }
      : { background: 'var(--b-accent)', color: 'var(--b-on-accent)', borderRadius: 'var(--b-btn-radius)' }}
  >
    {children}
  </span>
)

function Pending({ label, rows = 3 }: { label: string; rows?: number }) {
  return (
    <div className="rounded-[var(--b-radius)] border-2 border-dashed border-[var(--b-line)] p-8">
      <div className="mb-5 text-[13px] font-medium uppercase tracking-[0.14em] text-[var(--b-muted)] opacity-80">Coming up · {label}</div>
      <div className="grid grid-cols-3 gap-5">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="space-y-3">
            <div className="skeleton h-28 w-full" />
            <div className="skeleton h-3 w-3/4" />
            <div className="skeleton h-3 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  )
}

function Reveal({ id, children }: { id: string; children: ReactNode }) {
  return (
    <motion.div key={id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}>
      {children}
    </motion.div>
  )
}

function Site({ state, answers, name, offTitle, styled }: {
  state: InterviewState
  answers: Record<string, any>
  name: string
  offTitle: string
  styled: boolean
}) {
  const offerings: Record<string, string>[] = (answers.offerings ?? []).filter((r: any) => r?.name)
  const cols = state.offerings_columns
  const priceKey = cols.find((c) => c.type === 'number')?.key
  const noteKey = cols[2]?.key
  const action: string = answers.primary_action?.[0] ?? 'Get in touch'
  const points = state.insights.selling_points ?? []
  const tagline = state.insights.tagline || name
  const hours: HoursValue | undefined = answers.hours
  const contact: ContactValue | undefined = answers.contact
  const special = answers.custom_orders?.[0] ?? answers.delivery?.[0]
  const team: Record<string, string>[] | undefined = answers.trainers ?? answers.doctors
  const initials = name.split(/\s+/).filter((w) => /[A-Za-z]/.test(w[0] ?? '')).slice(0, 2).map((w) => w[0]).join('')

  return (
    <div className="pb-2">
      {/* Nav */}
      <div className="flex items-center justify-between px-14 py-7">
        <H className="text-[26px] font-semibold">{name}</H>
        <div className="flex items-center gap-9 text-[15px] text-[var(--b-muted)]">
          <span>{offTitle}</span><span>About</span><span>Visit</span>
          <Btn>{action}</Btn>
        </div>
      </div>

      {/* Hero */}
      <div className="grid grid-cols-[1.15fr_1fr] items-center gap-14 px-14 pb-20 pt-10">
        <div>
          {!styled && <div className="mb-5 inline-block rounded-full bg-black/5 px-3 py-1 text-[13px] text-[var(--b-muted)]">Pick a look to see your style</div>}
          <div className="mb-5 flex items-center gap-2 text-[14px] font-medium uppercase tracking-[0.16em] text-[var(--b-accent)]">
            {state.identity.location ? <><MapPin size={15} /> {state.identity.location}</> : state.archetype.label}
          </div>
          <H className="text-[64px] font-semibold leading-[1.02]">{tagline}</H>
          <p className="mt-6 max-w-[460px] text-[18px] leading-relaxed text-[var(--b-muted)]">
            {state.identity.one_liner || `${name} · ${state.archetype.label}`}
          </p>
          <div className="mt-9 flex gap-3">
            <Btn>{action}</Btn>
            <Btn ghost>See {offTitle.toLowerCase()}</Btn>
          </div>
        </div>
        <div className="relative aspect-[5/6] overflow-hidden" style={{ borderRadius: 'calc(var(--b-radius) * 2)', background: 'var(--b-accent-soft)' }}>
          <div className="absolute -right-16 -top-16 h-72 w-72 rounded-full opacity-90" style={{ background: 'var(--b-accent)' }} />
          <div className="absolute -bottom-10 left-10 h-40 w-40 opacity-50" style={{ background: 'var(--b-accent)', borderRadius: 'var(--b-radius)' }} />
          <H className="absolute bottom-8 right-10 text-[120px] font-bold leading-none opacity-90">{initials || 'K'}</H>
          {special && (
            <div className="absolute left-8 top-8 max-w-[220px] bg-[var(--b-surface)] px-4 py-3 text-[14px] shadow-lg" style={{ borderRadius: 'var(--b-radius)' }}>
              {special}
            </div>
          )}
        </div>
      </div>

      {/* Offerings */}
      <div className="px-14 pb-20">
        <H className="mb-8 text-[40px] font-semibold">{offTitle}</H>
        <AnimatePresence mode="wait">
          {offerings.length ? (
            <Reveal id="off">
              <div className="grid grid-cols-3 gap-5">
                {offerings.slice(0, 6).map((r, i) => (
                  <motion.div layout key={i} className="border border-[var(--b-line)] bg-[var(--b-surface)] p-6" style={{ borderRadius: 'var(--b-radius)' }}>
                    <div className="mb-5 h-28 w-full" style={{ borderRadius: 'calc(var(--b-radius) * 0.7)', background: `linear-gradient(135deg, var(--b-accent-soft), var(--b-bg))` }} />
                    <div className="flex items-start justify-between gap-3">
                      <H className="text-[22px] font-semibold leading-tight">{r.name}</H>
                      {priceKey && r[priceKey] && <span className="text-[18px] font-semibold text-[var(--b-accent)]">{/^\d/.test(r[priceKey]) ? `₹${r[priceKey]}` : r[priceKey]}</span>}
                    </div>
                    {noteKey && r[noteKey] && <div className="mt-2 text-[15px] text-[var(--b-muted)]">{r[noteKey]}</div>}
                  </motion.div>
                ))}
              </div>
            </Reveal>
          ) : <Pending label={offTitle} />}
        </AnimatePresence>
      </div>

      {/* Edge */}
      <div className="mx-14 mb-20 px-12 py-14" style={{ background: 'var(--b-accent-soft)', borderRadius: 'calc(var(--b-radius) * 1.5)' }}>
        <H className="mb-8 text-[40px] font-semibold">Why people choose {name}</H>
        {points.length ? (
          <Reveal id={points.join()}>
            <div className="grid grid-cols-3 gap-8">
              {points.map((p, i) => (
                <div key={i}>
                  <H className="mb-3 text-[44px] font-bold text-[var(--b-accent)]">0{i + 1}</H>
                  <div className="text-[19px] leading-snug">{p}</div>
                </div>
              ))}
            </div>
          </Reveal>
        ) : (
          <div className="grid grid-cols-3 gap-8">
            {[0, 1, 2].map((i) => <div key={i} className="space-y-3"><div className="skeleton h-10 w-14" /><div className="skeleton h-3 w-full" /><div className="skeleton h-3 w-2/3" /></div>)}
          </div>
        )}
      </div>

      {/* Team */}
      {team?.length ? (
        <Reveal id="team">
          <div className="px-14 pb-20">
            <H className="mb-8 text-[40px] font-semibold">{answers.trainers ? 'Your coaches' : 'Our doctors'}</H>
            <div className="grid grid-cols-4 gap-5">
              {team.slice(0, 4).map((t, i) => (
                <div key={i}>
                  <div className="mb-4 flex aspect-square items-center justify-center text-[42px] font-bold" style={{ borderRadius: 'var(--b-radius)', background: 'var(--b-accent-soft)', color: 'var(--b-accent)', fontFamily: 'var(--b-font-heading)' }}>
                    {t.name?.[0]}
                  </div>
                  <div className="text-[18px] font-semibold">{t.name}</div>
                  <div className="text-[15px] text-[var(--b-muted)]">{t.speciality}</div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      ) : null}

      {/* Visit */}
      <div className="grid grid-cols-2 gap-6 px-14 pb-14">
        <div className="border border-[var(--b-line)] bg-[var(--b-surface)] p-8" style={{ borderRadius: 'var(--b-radius)' }}>
          <H className="mb-5 flex items-center gap-3 text-[28px] font-semibold"><Clock size={24} /> Opening hours</H>
          {hours ? (
            <div className="space-y-2 text-[16px]">
              {DAYS.map(([k, label]) => (
                <div key={k} className="flex justify-between border-b border-[var(--b-line)] pb-2 last:border-0">
                  <span className="text-[var(--b-muted)]">{label}</span>
                  <span className="font-medium">{hours[k]?.open ? `${hours[k].from} – ${hours[k].to}` : 'Closed'}</span>
                </div>
              ))}
            </div>
          ) : <div className="space-y-3">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-3 w-full" />)}</div>}
        </div>
        <div className="flex flex-col justify-between bg-[var(--b-text)] p-8 text-[var(--b-bg)]" style={{ borderRadius: 'var(--b-radius)' }}>
          <H className="text-[34px] font-semibold leading-tight">Come say hello.</H>
          {contact ? (
            <div className="mt-6 space-y-3 text-[16px] opacity-90">
              {contact.phone && <div className="flex items-center gap-3"><Phone size={18} /> {contact.phone}{contact.whatsapp ? ' · WhatsApp' : ''}</div>}
              {contact.address && <div className="flex items-center gap-3"><MapPin size={18} /> {contact.address}</div>}
              {contact.instagram && <div className="flex items-center gap-3"><AtSign size={18} /> @{contact.instagram}</div>}
            </div>
          ) : <div className="mt-6 space-y-3 opacity-30">{[0, 1, 2].map((i) => <div key={i} className="h-3 w-3/4 rounded bg-current" />)}</div>}
          <div className="mt-8"><Btn>{action}</Btn></div>
        </div>
      </div>
      <div className="px-14 pb-8 text-[13px] text-[var(--b-muted)]">© {name} · Made with Kadai</div>
    </div>
  )
}
