import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { useEffect } from 'react'
import type { VibeOption } from '../../lib/types'
import { useStore } from '../../store'
import { BrandMock } from '../BrandMock'
import type { InputProps } from '.'

export function ThisOrThat({ q, value, onChange }: InputProps<string | null>) {
  const options = (q.config.options ?? []) as VibeOption[]
  const name = useStore((s) => s.state?.identity.name) || 'Your business'
  const action = useStore((s) => s.state?.answers.primary_action?.[0])
  const setDraftStyle = useStore((s) => s.setDraftStyle)

  const pick = (o: VibeOption) => {
    onChange(o.id)
    setDraftStyle(o.style)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return
      const i = ['1', '2'].indexOf(e.key)
      if (i >= 0 && options[i]) pick(options[i])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {options.map((o, i) => {
        const on = value === o.id
        return (
          <motion.button
            key={o.id}
            type="button"
            onClick={() => pick(o)}
            onMouseEnter={() => setDraftStyle(o.style)}
            onMouseLeave={() => setDraftStyle(options.find((x) => x.id === value)?.style ?? null)}
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.985 }}
            className={`group relative overflow-hidden rounded-2xl border bg-white text-left transition-shadow ${on ? 'border-ink shadow-lift ring-1 ring-ink' : 'border-line shadow-card hover:shadow-lift'}`}
          >
            <BrandMock style={o.style} name={name} line={o.label} cta={action ?? 'Visit us'} className="h-[188px] border-b border-line" />
            <div className="flex items-start justify-between gap-3 p-4">
              <div>
                <div className="font-medium">{o.label}</div>
                <div className="mt-0.5 text-[13.5px] leading-snug text-ink-mute">{o.description}</div>
              </div>
              <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold transition ${on ? 'border-ink bg-ink text-white' : 'border-line-strong text-ink-mute'}`}>
                {on ? <Check size={13} strokeWidth={3} /> : i + 1}
              </span>
            </div>
          </motion.button>
        )
      })}
    </div>
  )
}
