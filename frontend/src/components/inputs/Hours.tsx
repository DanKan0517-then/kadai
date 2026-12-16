import { useEffect } from 'react'
import type { HoursValue } from '../../lib/types'
import { useStore } from '../../store'
import type { InputProps } from '.'

const DAYS: [string, string][] = [['mon', 'Mon'], ['tue', 'Tue'], ['wed', 'Wed'], ['thu', 'Thu'], ['fri', 'Fri'], ['sat', 'Sat'], ['sun', 'Sun']]

const preset = (open: string[], from: string, to: string): HoursValue =>
  Object.fromEntries(DAYS.map(([k]) => [k, { open: open.includes(k), from, to }]))

export const defaultHours = () => preset(['mon', 'tue', 'wed', 'thu', 'fri', 'sat'], '09:00', '21:00')

const PRESETS: { label: string; v: () => HoursValue }[] = [
  { label: 'Mon–Sat · 9 to 9', v: defaultHours },
  { label: 'Every day · 7 to 10', v: () => preset(DAYS.map(([k]) => k), '07:00', '22:00') },
  { label: 'Weekdays · 10 to 7', v: () => preset(['mon', 'tue', 'wed', 'thu', 'fri'], '10:00', '19:00') },
  { label: 'Tue–Sun · 11 to 8', v: () => preset(['tue', 'wed', 'thu', 'fri', 'sat', 'sun'], '11:00', '20:00') },
]

export function HoursInput({ q, value, onChange }: InputProps<HoursValue>) {
  const setDraftAnswer = useStore((s) => s.setDraftAnswer)
  useEffect(() => setDraftAnswer({ key: q.key, value }), [value, q.key, setDraftAnswer])
  const set = (k: string, patch: Partial<HoursValue[string]>) => onChange({ ...value, [k]: { ...value[k], ...patch } })
  const same = (a: HoursValue, b: HoursValue) => JSON.stringify(a) === JSON.stringify(b)

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        {PRESETS.map((p) => {
          const on = same(p.v(), value)
          return (
            <button key={p.label} type="button" onClick={() => onChange(p.v())}
              className={`h-9 rounded-full border px-3.5 text-[13.5px] transition ${on ? 'border-ink bg-ink text-white' : 'border-line-strong bg-white hover:border-ink/40'}`}>
              {p.label}
            </button>
          )
        })}
      </div>
      <div className="card divide-y divide-line">
        {DAYS.map(([k, label]) => {
          const d = value[k]
          return (
            <div key={k} className="flex items-center gap-4 px-4 py-2.5">
              <span className="w-10 text-[14.5px] font-medium">{label}</span>
              <button
                type="button"
                role="switch"
                aria-checked={d.open}
                aria-label={`${label} open`}
                onClick={() => set(k, { open: !d.open })}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${d.open ? 'bg-moss' : 'bg-line-strong'}`}
              >
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${d.open ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
              {d.open ? (
                <div className="flex items-center gap-2 text-[14px]">
                  <input type="time" value={d.from} onChange={(e) => set(k, { from: e.target.value })} className="field h-9 w-[140px] px-2.5 tabular-nums" />
                  <span className="text-ink-faint">to</span>
                  <input type="time" value={d.to} onChange={(e) => set(k, { to: e.target.value })} className="field h-9 w-[140px] px-2.5 tabular-nums" />
                </div>
              ) : <span className="text-[14px] text-ink-faint">Closed</span>}
            </div>
          )
        })}
      </div>
    </div>
  )
}
