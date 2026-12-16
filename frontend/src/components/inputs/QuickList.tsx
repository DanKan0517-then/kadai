import { AnimatePresence, motion } from 'framer-motion'
import { Plus, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useStore } from '../../store'
import type { InputProps } from '.'

type Row = Record<string, string>

export function QuickListInput({ q, value, onChange }: InputProps<Row[]>) {
  const cols = q.config.columns ?? []
  const setDraftAnswer = useStore((s) => s.setDraftAnswer)
  const lastRef = useRef<HTMLInputElement>(null)
  const focusNew = useRef(false)

  useEffect(() => {
    setDraftAnswer({ key: q.key, value })
  }, [value, q.key, setDraftAnswer])

  useEffect(() => {
    if (focusNew.current) { lastRef.current?.focus(); focusNew.current = false }
  }, [value.length])

  const blank = () => Object.fromEntries(cols.map((c) => [c.key, '']))
  const set = (i: number, k: string, v: string) => onChange(value.map((r, j) => (j === i ? { ...r, [k]: v } : r)))
  const addRow = () => { focusNew.current = true; onChange([...value, blank()]) }
  const remove = (i: number) => onChange(value.length > 1 ? value.filter((_, j) => j !== i) : [blank()])
  const tpl = cols.map((c, i) => (i === 0 ? 'minmax(0,1.5fr)' : c.type === 'number' ? '120px' : 'minmax(0,1fr)')).join(' ') + ' 36px'

  return (
    <div className="card overflow-hidden">
      <div className="grid gap-3 border-b border-line bg-[#FBFAF8] px-4 py-2.5 text-[12px] font-medium uppercase tracking-wide text-ink-mute" style={{ gridTemplateColumns: tpl }}>
        {cols.map((c) => <div key={c.key}>{c.label}</div>)}
        <div />
      </div>
      <div className="divide-y divide-line">
        <AnimatePresence initial={false}>
          {value.map((row, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="group grid items-center gap-3 px-4 py-2"
              style={{ gridTemplateColumns: tpl }}
            >
              {cols.map((c, ci) => (
                <div key={c.key} className="relative">
                  {c.type === 'number' && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[14px] text-ink-faint">₹</span>}
                  <input
                    ref={i === value.length - 1 && ci === 0 ? lastRef : undefined}
                    value={row[c.key] ?? ''}
                    inputMode={c.type === 'number' ? 'decimal' : undefined}
                    onChange={(e) => set(i, c.key, c.type === 'number' ? e.target.value.replace(/[^\d.]/g, '') : e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !(e.metaKey || e.ctrlKey)) {
                        e.preventDefault()
                        e.stopPropagation()
                        if (i === value.length - 1) addRow()
                      }
                    }}
                    placeholder={i === 0 ? c.placeholder : ''}
                    className={`h-10 w-full rounded-lg border border-transparent bg-transparent text-[15px] outline-none transition placeholder:text-ink-faint hover:bg-black/[0.025] focus:border-ember/50 focus:bg-white focus:shadow-ring ${c.type === 'number' ? 'pl-7 pr-2 tabular-nums' : 'px-2.5'} ${ci === 0 ? 'font-medium' : ''}`}
                  />
                </div>
              ))}
              <button type="button" onClick={() => remove(i)} aria-label="Remove row" className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-faint opacity-0 transition hover:bg-black/5 hover:text-ink group-hover:opacity-100 focus:opacity-100">
                <X size={15} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <button type="button" onClick={addRow} className="flex w-full items-center gap-2 border-t border-line px-5 py-3 text-[14px] text-ink-mute transition hover:bg-black/[0.02] hover:text-ink">
        <Plus size={15} /> Add another
        <span className="ml-auto text-[12px] text-ink-faint">Enter on the last row adds one</span>
      </button>
    </div>
  )
}
