import { API_BASE } from '../lib/api'
import type { Img, SiteDoc } from './types'

export const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const
export const DAY_NAMES: Record<string, string> = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' }

export const price = (p: number | null | undefined) => (p == null ? '' : `₹${Number.isInteger(p) ? p : p.toFixed(0)}`)

export function imgSrc(img: Img | null | undefined, w = 1200): string {
  if (!img?.src) return ''
  if (img.src.startsWith('/api/')) return API_BASE + img.src
  if (img.src.includes('images.unsplash.com')) return img.src.replace(/([?&])w=\d+/, `$1w=${w}`)
  return img.src
}

export function time12(t: string | null | undefined) {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  const s = h < 12 ? 'am' : 'pm'
  return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''}${s}`
}

/** Local date as YYYY-MM-DD in India time (where the business is). */
export function isoDate(d: Date) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
}

export function dayKey(d: Date) {
  const wd = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', weekday: 'short' }).format(d).toLowerCase().slice(0, 3)
  return wd as (typeof DAY_KEYS)[number]
}

export function statusOn(doc: SiteDoc, d: Date) {
  const iso = isoDate(d)
  const sp = doc.data.special_hours.find((s) => s.date === iso)
  if (sp) return { open: !sp.closed, from: sp.from, to: sp.to, note: sp.note, special: true }
  const h = doc.data.hours[dayKey(d)]
  return { open: !!h?.open, from: h?.from ?? null, to: h?.to ?? null, note: '', special: false }
}

export function openNow(doc: SiteDoc) {
  const now = new Date()
  const s = statusOn(doc, now)
  if (!s.open || !s.from || !s.to) return { open: false, label: s.note ? `Closed today · ${s.note}` : 'Closed today' }
  const hm = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }).format(now)
  if (hm < s.from) return { open: false, label: `Opens at ${time12(s.from)}` }
  if (hm >= s.to) return { open: false, label: 'Closed now' }
  return { open: true, label: `Open now · till ${time12(s.to)}` }
}

/** Upcoming closures / special hours in the next few days, for the announcement bar. */
export function upcomingNotice(doc: SiteDoc): string | null {
  const now = new Date()
  for (let k = 0; k < 4; k++) {
    const d = new Date(now.getTime() + k * 864e5)
    const iso = isoDate(d)
    const sp = doc.data.special_hours.find((s) => s.date === iso)
    if (sp) {
      const when = k === 0 ? 'today' : k === 1 ? 'tomorrow' : new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'short' }).format(d)
      return (sp.closed ? `We're closed ${when}` : `Special hours ${when}: ${time12(sp.from)}–${time12(sp.to)}`) + (sp.note ? ` for ${sp.note}` : '')
    }
  }
  return null
}

export function waDigits(phone: string) {
  let d = (phone || '').replace(/\D/g, '')
  if (d.length === 10) d = '91' + d
  return d.length >= 11 ? d : ''
}

export function waLink(doc: SiteDoc, text: string) {
  const d = waDigits(doc.data.contact.phone)
  return d && doc.data.contact.whatsapp ? `https://wa.me/${d}?text=${encodeURIComponent(text)}` : ''
}

export function fmtDate(iso: string | null) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export const activeOffers = (doc: SiteDoc) => {
  const today = isoDate(new Date())
  return doc.data.offers.filter((o) => o.active && (!o.ends_on || o.ends_on >= today))
}
