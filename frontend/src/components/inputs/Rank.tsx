import { Reorder } from 'framer-motion'
import { ChevronDown, ChevronUp, GripVertical } from 'lucide-react'
import type { InputProps } from '.'

export function RankInput({ value, onChange }: InputProps<string[]>) {
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= value.length) return
    const next = [...value]
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
  }
  return (
    <Reorder.Group axis="y" values={value} onReorder={onChange} className="space-y-2">
      {value.map((item, i) => (
        <Reorder.Item
          key={item}
          value={item}
          whileDrag={{ scale: 1.02, boxShadow: '0 20px 40px -16px rgba(0,0,0,0.3)' }}
          className="flex cursor-grab items-center gap-3 rounded-xl border border-line bg-white px-3 py-3 shadow-card active:cursor-grabbing"
        >
          <GripVertical size={17} className="text-ink-faint" />
          <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[13px] font-semibold ${i < 3 ? 'bg-ember-soft text-ember-deep' : 'bg-paper text-ink-mute'}`}>{i + 1}</span>
          <span className="flex-1 text-[15px] font-medium">{item}</span>
          {i < 3 && <span className="hidden text-[12px] text-ink-faint sm:inline">{['Top of the page', 'Second', 'Third'][i]}</span>}
          <div className="flex">
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="rounded-md p-1 text-ink-faint hover:bg-black/5 hover:text-ink disabled:opacity-30"><ChevronUp size={16} /></button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="Move down" className="rounded-md p-1 text-ink-faint hover:bg-black/5 hover:text-ink disabled:opacity-30"><ChevronDown size={16} /></button>
          </div>
        </Reorder.Item>
      ))}
    </Reorder.Group>
  )
}
