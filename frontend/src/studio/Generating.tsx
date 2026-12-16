import { motion } from 'framer-motion'
import { Check, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { InterviewState } from '../lib/types'

const STEPS = [
  ['Reading your Business DNA', 'name, customers, what makes you different'],
  ['Art direction', 'choosing layouts and the order of your sections'],
  ['Building your palette & type', 'from the look you picked'],
  ['Writing your copy', 'each section separately, in your voice'],
  ['Laying out the menu', 'categories, labels, descriptions'],
  ['Picking photos', 'matched to every item, no repeats'],
]

export function Generating({ state }: { state: InterviewState }) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 850)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="mx-auto flex min-h-[calc(100vh-64px)] max-w-[620px] flex-col justify-center px-5 py-16">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="mb-3 text-[13px] font-medium uppercase tracking-[0.14em] text-ember">Building</div>
        <h1 className="font-serif text-[46px] leading-[1.02]">{state.identity.name}</h1>
        <p className="mt-2 text-[16px] text-ink-mute">Designing a website that's actually yours.</p>
      </motion.div>
      <ol className="mt-10 space-y-1">
        {STEPS.map(([title, sub], i) => (
          <motion.li key={title} initial={{ opacity: 0, x: -10 }} animate={{ opacity: i <= step ? 1 : 0.35, x: 0 }} transition={{ delay: i * 0.05 }}
            className="flex items-center gap-4 rounded-xl px-3 py-3">
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${i < step ? 'bg-moss text-white' : i === step ? 'bg-ink text-white' : 'bg-line'}`}>
              {i < step ? <Check size={15} strokeWidth={3} /> : i === step ? <Loader2 size={15} className="animate-spin" /> : <span className="text-[12px] text-ink-mute">{i + 1}</span>}
            </span>
            <div><div className="text-[15.5px] font-medium">{title}</div><div className="text-[13px] text-ink-mute">{sub}</div></div>
          </motion.li>
        ))}
      </ol>
      <div className="mt-8 h-1 overflow-hidden rounded-full bg-line"><motion.div className="h-full bg-ember" animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }} transition={{ duration: 0.8 }} /></div>
    </div>
  )
}
