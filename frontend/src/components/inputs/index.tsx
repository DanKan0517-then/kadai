import type { Question } from '../../lib/types'
import { ChipsInput } from './Chips'
import { ContactInput } from './Contact'
import { HoursInput, defaultHours } from './Hours'
import { QuickListInput } from './QuickList'
import { RankInput } from './Rank'
import { SlidersInput } from './Sliders'
import { TextInput } from './Text'
import { ThisOrThat } from './ThisOrThat'

export interface InputProps<T = any> {
  q: Question
  value: T
  onChange: (v: T) => void
  onSubmit: () => void
}

export function initialValue(q: Question): any {
  if (q.previous_answer != null) return q.previous_answer
  const c = q.config
  switch (q.ui) {
    case 'text': return ''
    case 'this_or_that': return null
    case 'chips': return []
    case 'quick_list': {
      const keys = (c.columns ?? []).map((x) => x.key)
      const blank = () => Object.fromEntries(keys.map((k) => [k, '']))
      const pre = (c.prefill ?? []).map((r) => ({ ...blank(), ...r }))
      return pre.length ? pre : [blank(), blank()]
    }
    case 'sliders': return Object.fromEntries((c.sliders ?? []).map((s) => [s.id, s.default]))
    case 'rank': return [...(c.items ?? [])]
    case 'hours': return defaultHours()
    case 'contact': return { phone: '', whatsapp: true, address: '', instagram: '', email: '' }
  }
}

export function isComplete(q: Question, v: any): boolean {
  switch (q.ui) {
    case 'text': return typeof v === 'string' && v.trim().length > 1
    case 'this_or_that': return !!v
    case 'chips': return Array.isArray(v) && v.length > 0
    case 'quick_list': return Array.isArray(v) && v.some((r) => String(r[q.config.columns?.[0]?.key ?? 'name'] ?? '').trim())
    case 'contact': return !!(v.phone || v.address || v.instagram || v.email)
    default: return true
  }
}

/** Strip empty rows before sending. */
export function cleanValue(q: Question, v: any): any {
  if (q.ui === 'quick_list') {
    const first = q.config.columns?.[0]?.key ?? 'name'
    return v.filter((r: any) => String(r[first] ?? '').trim())
  }
  if (q.ui === 'text') return v.trim()
  return v
}

export function AnswerInput(props: InputProps) {
  switch (props.q.ui) {
    case 'text': return <TextInput {...props} />
    case 'this_or_that': return <ThisOrThat {...props} />
    case 'chips': return <ChipsInput {...props} />
    case 'quick_list': return <QuickListInput {...props} />
    case 'sliders': return <SlidersInput {...props} />
    case 'rank': return <RankInput {...props} />
    case 'hours': return <HoursInput {...props} />
    case 'contact': return <ContactInput {...props} />
  }
}
