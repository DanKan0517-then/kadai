import { AtSign, Clock, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react'
import { useSite } from '../context'
import { DAY_KEYS, DAY_NAMES, dayKey, fmtDate, isoDate, openNow, time12, waLink } from '../format'
import { Btn, Eyebrow, fluid, H, Reveal, Wrap } from '../ui'

export function Visit({ variant }: { variant: string }) {
  const { doc, mode } = useSite()
  const c = doc.content.visit
  const ct = doc.data.contact
  const today = dayKey(new Date())
  const status = openNow(doc)
  const todayIso = isoDate(new Date())
  const specials = doc.data.special_hours.filter((s) => s.date >= todayIso).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3)
  const maps = ct.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ct.address)}` : ''
  const wa = waLink(doc, `Hi ${doc.data.business.name}!`)

  const hours = (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-[15px] font-semibold"><Clock size={17} /> Opening hours</h3>
        <span className={`px-2.5 py-1 text-[12px] font-semibold ${status.open ? 'bg-emerald-500/15 text-emerald-700' : 'bg-amber-500/15 text-amber-700'}`} style={{ borderRadius: 'var(--s-btn-radius)' }}>{status.label}</span>
      </div>
      <div className="divide-y divide-[var(--s-line)]">
        {DAY_KEYS.map((k) => {
          const h = doc.data.hours[k]
          return (
            <div key={k} className={`flex justify-between py-2.5 text-[15px] ${k === today ? 'font-semibold' : ''}`}>
              <span className={k === today ? '' : 'text-[var(--s-muted)]'}>{DAY_NAMES[k]}{k === today && <span className="ml-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--s-accent)]">Today</span>}</span>
              <span className="tabular-nums">{h?.open ? `${time12(h.from)} – ${time12(h.to)}` : 'Closed'}</span>
            </div>
          )
        })}
      </div>
      {specials.length > 0 && (
        <div className="mt-4 space-y-2">
          {specials.map((s) => (
            <div key={s.id} className="px-3.5 py-2.5 text-[14px]" style={{ background: 'var(--s-accent-soft)', borderRadius: 'var(--s-radius-sm)' }}>
              <b>{fmtDate(s.date)}:</b> {s.closed ? 'Closed' : `${time12(s.from)} – ${time12(s.to)}`}{s.note ? ` · ${s.note}` : ''}
            </div>
          ))}
        </div>
      )}
    </div>
  )

  const contact = (
    <div className="space-y-4 text-[15.5px]">
      {ct.address && <p className="flex gap-3"><MapPin size={19} className="mt-0.5 shrink-0 text-[var(--s-accent)]" /> {ct.address}</p>}
      {ct.phone && <p className="flex gap-3"><Phone size={19} className="mt-0.5 shrink-0 text-[var(--s-accent)]" /> <a href={`tel:${ct.phone.replace(/\s/g, '')}`}>{ct.phone}</a></p>}
      {ct.instagram && <p className="flex gap-3"><AtSign size={19} className="mt-0.5 shrink-0 text-[var(--s-accent)]" /> <a href={`https://instagram.com/${ct.instagram}`} target="_blank" rel="noreferrer">@{ct.instagram}</a></p>}
      <div className="flex flex-wrap gap-3 pt-2">
        {wa && <Btn href={wa}><MessageCircle size={17} /> WhatsApp us</Btn>}
        {maps && <Btn variant="ghost" href={maps}><Navigation size={16} /> Directions</Btn>}
      </div>
    </div>
  )

  const map = ct.address ? (
    <div className="relative h-full min-h-[280px] overflow-hidden" style={{ borderRadius: 'var(--s-radius)' }}>
      <iframe
        title="Map"
        src={`https://maps.google.com/maps?q=${encodeURIComponent(ct.address)}&z=15&output=embed`}
        className="absolute inset-0 h-full w-full border-0 grayscale-[30%]"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      {mode === 'edit' && <div className="absolute inset-0" />}
    </div>
  ) : (
    <div className="flex h-full min-h-[240px] items-center justify-center border-2 border-dashed border-[var(--s-line)] p-6 text-center text-[14px] text-[var(--s-muted)]" style={{ borderRadius: 'var(--s-radius)' }}>
      Add your address and a map appears here.
    </div>
  )

  return (
    <Wrap id="visit" className="py-16 @3xl:py-24">
      <Reveal className="mb-10"><Eyebrow>Visit</Eyebrow><H style={fluid(2.1, 4.8, 3.9)}>{c.title}</H>{c.note && <p className="mt-4 text-[16.5px] text-[var(--s-muted)]">{c.note}</p>}</Reveal>
      {variant === 'cards' ? (
        <div className="grid gap-5 @3xl:grid-cols-3">
          <div className="bg-[var(--s-surface)] p-6 ring-1 ring-[var(--s-line)]" style={{ borderRadius: 'var(--s-radius)' }}>{hours}</div>
          <div className="bg-[var(--s-surface)] p-6 ring-1 ring-[var(--s-line)]" style={{ borderRadius: 'var(--s-radius)' }}>{contact}</div>
          {map}
        </div>
      ) : (
        <div className="grid gap-6 @3xl:grid-cols-[1fr_1.2fr]">
          <div className="space-y-8 bg-[var(--s-surface)] p-6 ring-1 ring-[var(--s-line)] @3xl:p-8" style={{ borderRadius: 'calc(var(--s-radius) * 1.2)' }}>
            {hours}
            {contact}
          </div>
          {map}
        </div>
      )}
    </Wrap>
  )
}
