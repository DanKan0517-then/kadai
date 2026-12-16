import { AtSign, Mail, MapPin, Phone } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import type { ContactValue } from '../../lib/types'
import { useStore } from '../../store'
import type { InputProps } from '.'

const Field = ({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) => (
  <label className="block">
    <span className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-ink-soft">{icon}{label}</span>
    {children}
  </label>
)

export function ContactInput({ q, value, onChange }: InputProps<ContactValue>) {
  const setDraftAnswer = useStore((s) => s.setDraftAnswer)
  useEffect(() => setDraftAnswer({ key: q.key, value }), [value, q.key, setDraftAnswer])
  const set = (k: keyof ContactValue, v: string | boolean) => onChange({ ...value, [k]: v })

  return (
    <div className="card grid gap-5 p-6 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field icon={<Phone size={14} />} label="Phone">
          <input className="field" inputMode="tel" placeholder="+91 98765 43210" value={value.phone} onChange={(e) => set('phone', e.target.value)} />
        </Field>
        <label className="mt-2.5 flex cursor-pointer items-center gap-2.5 text-[14px] text-ink-soft">
          <input type="checkbox" checked={value.whatsapp} onChange={(e) => set('whatsapp', e.target.checked)} className="h-4 w-4 accent-[#2F9E6B]" />
          Customers can WhatsApp this number
        </label>
      </div>
      <div className="sm:col-span-2">
        <Field icon={<MapPin size={14} />} label="Address">
          <input className="field" placeholder="12, 2nd Avenue, Anna Nagar, Chennai" value={value.address} onChange={(e) => set('address', e.target.value)} />
        </Field>
      </div>
      <Field icon={<AtSign size={14} />} label="Instagram">
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint">@</span>
          <input className="field pl-8" placeholder="yourhandle" value={value.instagram} onChange={(e) => set('instagram', e.target.value.replace(/^@/, ''))} />
        </div>
      </Field>
      <Field icon={<Mail size={14} />} label="Email (optional)">
        <input className="field" inputMode="email" placeholder="hello@yourshop.in" value={value.email} onChange={(e) => set('email', e.target.value)} />
      </Field>
    </div>
  )
}
