import type { InputProps } from '.'

export function SlidersInput({ q, value, onChange }: InputProps<Record<string, number>>) {
  const sliders = q.config.sliders ?? []
  return (
    <div className="card divide-y divide-line">
      {sliders.map((s) => {
        const v = value[s.id] ?? s.default
        const lean = v <= 35 ? s.left : v >= 65 ? s.right : 'Right in the middle'
        return (
          <div key={s.id} className="px-6 py-5">
            <div className="mb-3 flex items-baseline justify-between text-[15px]">
              <span className={v <= 35 ? 'font-semibold text-ink' : 'text-ink-mute'}>{s.left}</span>
              <span className="rounded-full bg-paper px-2.5 py-0.5 text-[12px] font-medium text-ink-soft">{lean}</span>
              <span className={v >= 65 ? 'font-semibold text-ink' : 'text-ink-mute'}>{s.right}</span>
            </div>
            <div className="relative h-7">
              <div className="absolute left-0 right-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-line" />
              <div className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-ink" style={{ left: `${Math.min(v, 50)}%`, width: `${Math.abs(v - 50)}%` }} />
              <div className="absolute left-1/2 top-1/2 h-3 w-px -translate-y-1/2 bg-ink-faint" />
              <input
                type="range"
                min={0}
                max={100}
                value={v}
                aria-label={`${s.left} to ${s.right}`}
                onChange={(e) => onChange({ ...value, [s.id]: Number(e.target.value) })}
                className="absolute inset-0 w-full cursor-pointer"
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}
