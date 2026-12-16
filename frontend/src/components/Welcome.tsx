import { motion } from 'framer-motion'
import { ArrowRight, Loader2 } from 'lucide-react'
import { useState } from 'react'
import type { BrandStyle } from '../lib/types'
import { useStore } from '../store'
import { BrandMock } from './BrandMock'
import { VoiceButton } from './VoiceButton'

const EXAMPLES = [
  { tag: 'Bakery', text: "We're called Butter & Bloom, a home bakery in Anna Nagar. Croissants, brownies and custom birthday cakes." },
  { tag: 'Gym', text: 'I run Iron Republic, a strength gym in Velachery with personal trainers and evening CrossFit batches.' },
  { tag: 'Salon', text: 'My salon is called Glow Studio in Adyar. Haircuts, hair colour and bridal makeup.' },
  { tag: 'Electricals', text: 'Sri Jayasakthi Electricals sells wires, switches, fans and lights in Thuvarankurichy.' },
]

const SHOWCASE: { name: string; line: string; cta: string; style: BrandStyle; rot: number; x: string; y: string }[] = [
  { name: 'Butter & Bloom', line: 'Baked at dawn, gone by noon.', cta: 'Order on WhatsApp', style: { mode: 'light', hue: 26, sat: 55, font_heading: 'Fraunces', font_body: 'DM Sans', radius: 'soft' }, rot: -6, x: '0%', y: '6%' },
  { name: 'IRON REPUBLIC', line: 'Lift heavy. Show up.', cta: 'Free trial', style: { mode: 'dark', hue: 14, sat: 90, font_heading: 'Bebas Neue', font_body: 'Inter', radius: 'sharp' }, rot: 5, x: '34%', y: '0%' },
  { name: 'Glow Studio', line: 'Quietly, beautifully you.', cta: 'Book a slot', style: { mode: 'light', hue: 36, sat: 45, font_heading: 'Cormorant Garamond', font_body: 'Manrope', radius: 'soft' }, rot: -3, x: '14%', y: '46%' },
  { name: 'SmileCare Dental', line: 'Gentle care for the whole family.', cta: 'Book a visit', style: { mode: 'light', hue: 202, sat: 60, font_heading: 'Manrope', font_body: 'Manrope', radius: 'soft' }, rot: 7, x: '48%', y: '40%' },
]

export function Welcome() {
  const start = useStore((s) => s.start)
  const busy = useStore((s) => s.busy)
  const error = useStore((s) => s.error)
  const [text, setText] = useState('')
  const ok = text.trim().length >= 8

  const go = () => ok && !busy && start(text.trim())

  return (
    <div className="relative mx-auto grid min-h-[calc(100vh-64px)] max-w-[1400px] items-center gap-10 px-5 py-12 lg:grid-cols-[1.05fr_1fr] lg:px-10">
      <div className="pointer-events-none absolute inset-0 -z-10 grain opacity-60 [mask-image:radial-gradient(ellipse_at_30%_40%,black,transparent_70%)]" />
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}>
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[12.5px] text-ink-soft shadow-card">
          <span className="h-1.5 w-1.5 rounded-full bg-ember" /> No templates. No forms. About 3 minutes.
        </div>
        <h1 className="font-serif text-[52px] leading-[0.98] tracking-[-0.01em] sm:text-[72px]">
          Your website,<br />built from a <em className="text-ember">conversation.</em>
        </h1>
        <p className="mt-6 max-w-[520px] text-[17px] leading-relaxed text-ink-mute">
          Tell me about your business like you'd tell a friend. I'll ask the questions that matter for your kind of business, and design a site that actually looks like yours.
        </p>

        <div className="mt-9 max-w-[600px] rounded-[22px] border border-line bg-white p-2 shadow-lift transition focus-within:border-ember/40 focus-within:shadow-[0_0_0_5px_rgba(255,91,46,0.10),0_24px_48px_-20px_rgba(20,20,19,0.25)]">
          <textarea
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey || !e.shiftKey)) { e.preventDefault(); go() } }}
            rows={3}
            placeholder="What's your business called, and what do you do?"
            className="w-full resize-none bg-transparent px-4 pt-3.5 text-[17px] leading-relaxed outline-none placeholder:text-ink-faint"
          />
          <div className="flex items-center justify-between gap-3 px-2 pb-1">
            <VoiceButton size="lg" onText={(t) => setText((v) => (v ? `${v} ${t}` : t))} />
            <button onClick={go} disabled={!ok || busy} className="btn-primary h-11 pl-5 pr-4">
              {busy ? <><Loader2 size={16} className="animate-spin" /> Reading your business…</> : <>Start building <ArrowRight size={16} /></>}
            </button>
          </div>
        </div>
        {error && <div className="mt-3 text-[14px] text-ember-deep">{error}</div>}

        <div className="mt-6 max-w-[600px]">
          <div className="mb-2.5 text-[12.5px] font-medium text-ink-faint">Or try an example</div>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((e) => (
              <button key={e.tag} onClick={() => setText(e.text)} className="rounded-full border border-line bg-white/70 px-3.5 py-1.5 text-[13px] text-ink-soft transition hover:border-ink/30 hover:bg-white hover:text-ink">
                {e.tag}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      <div className="relative hidden h-[560px] lg:block">
        {SHOWCASE.map((s, i) => (
          <motion.div
            key={s.name}
            initial={{ opacity: 0, y: 40, rotate: 0 }}
            animate={{ opacity: 1, y: 0, rotate: s.rot }}
            transition={{ delay: 0.15 + i * 0.12, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
            whileHover={{ rotate: 0, scale: 1.04, zIndex: 10 }}
            className="absolute w-[330px] overflow-hidden rounded-2xl border border-black/5 shadow-lift"
            style={{ left: s.x, top: s.y }}
          >
            <BrandMock style={s.style} name={s.name} line={s.line} cta={s.cta} className="h-[210px]" />
          </motion.div>
        ))}
        <div className="absolute bottom-0 right-4 text-[12.5px] text-ink-faint">Four businesses. Four completely different sites.</div>
      </div>
    </div>
  )
}
