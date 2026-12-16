import { AnimatePresence, motion } from 'framer-motion'
import { Check, Plus } from 'lucide-react'
import { useState } from 'react'
import type { InputProps } from '.'

export function ChipsInput({ q, value, onChange }: InputProps<string[]>) {
  const single = !!q.config.single
  const [custom, setCustom] = useState<string[]>(() => value.filter((v) => !(q.config.options ?? []).includes(v)))
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState('')
  const options: string[] = [...(q.config.options ?? []), ...custom]

  const toggle = (o: string) => {
    if (single) return onChange([o])
    onChange(value.includes(o) ? value.filter((v) => v !== o) : [...value, o])
  }
  const add = () => {
    const t = draft.trim()
    if (!t) return setAdding(false)
    if (!options.includes(t)) setCustom([...custom, t])
    onChange(single ? [t] : [...value.filter((v) => v !== t), t])
    setDraft('')
    setAdding(false)
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2.5">
        {options.map((o) => {
          const on = value.includes(o)
          return (
            <motion.button
              layout
              key={o}
              type="button"
              onClick={() => toggle(o)}
              whileTap={{ scale: 0.96 }}
              className={`flex h-11 items-center gap-2 rounded-full border px-4 text-[14.5px] transition-colors ${on ? 'border-ink bg-ink text-white' : 'border-line-strong bg-white text-ink hover:border-ink/40'}`}
            >
              <AnimatePresence initial={false}>
                {on && (
                  <motion.span initial={{ width: 0, opacity: 0 }} animate={{ width: 'auto', opacity: 1 }} exit={{ width: 0, opacity: 0 }} className="overflow-hidden">
                    <Check size={15} strokeWidth={2.5} />
                  </motion.span>
                )}
              </AnimatePresence>
              {o}
            </motion.button>
          )
        })}
        {q.config.allow_custom !== false && (
          adding ? (
            <input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={add}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); add() } if (e.key === 'Escape') setAdding(false) }}
              placeholder="Type and press Enter"
              className="h-11 w-56 rounded-full border border-ember/50 bg-white px-4 text-[14.5px] outline-none shadow-ring"
            />
          ) : (
            <button type="button" onClick={() => setAdding(true)} className="flex h-11 items-center gap-1.5 rounded-full border border-dashed border-line-strong px-4 text-[14.5px] text-ink-mute hover:border-ink/40 hover:text-ink">
              <Plus size={15} /> Add your own
            </button>
          )
        )}
      </div>
      <div className="mt-3 text-[12.5px] text-ink-faint">{single ? 'Pick one' : `${value.length} selected`}</div>
    </div>
  )
}
