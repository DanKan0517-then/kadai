import { useEffect, useRef } from 'react'
import { VoiceButton } from '../VoiceButton'
import type { InputProps } from '.'

export function TextInput({ q, value, onChange }: InputProps<string>) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const short = !!q.config.short

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(el.scrollHeight, short ? 72 : 128)}px`
  }, [value, short])

  useEffect(() => { ref.current?.focus() }, [])

  return (
    <div className="card p-2 transition focus-within:border-ember/50 focus-within:shadow-ring">
      <textarea
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={q.config.placeholder ?? 'Type your answer…'}
        rows={short ? 2 : 4}
        className="w-full resize-none bg-transparent px-3.5 py-3 text-[17px] leading-relaxed outline-none placeholder:text-ink-faint"
      />
      <div className="flex items-center justify-between px-2 pb-1">
        <span className="text-[12px] text-ink-faint">{value.trim() ? `${value.trim().split(/\s+/).length} words` : 'Rough notes are fine. I’ll tidy it up.'}</span>
        <VoiceButton onText={(t) => onChange(value ? `${value.trimEnd()} ${t}` : t)} />
      </div>
    </div>
  )
}
