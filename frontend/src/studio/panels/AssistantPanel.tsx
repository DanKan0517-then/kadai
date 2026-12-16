import { motion } from 'framer-motion'
import { ArrowUp, Loader2, Mic, Sparkles } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { VoiceButton } from '../../components/VoiceButton'
import { ProposalCard } from '../ProposalCard'
import { useStudio } from '../state'

function examplesFor(menu: { name: string; price: number | null }[]) {
  const [a, b] = menu
  const names = menu.map((m) => m.name.toLowerCase())
  const add = [['Chocolate truffle cake', 650], ['Plum cake', 450], ['Blueberry cheesecake', 180]].find(([n]) => !names.includes(String(n).toLowerCase()))!
  return [
    `Add ${String(add[0]).toLowerCase()} for ${add[1]} rupees`,
    "We're closed tomorrow",
    a ? `${a.name} is ${(a.price ?? 80) + 10} now` : null,
    b ? `${b.name} is sold out` : null,
    '15% off on cakes till Sunday',
    'We now do home delivery within 5 km',
  ].filter(Boolean) as string[]
}

export function AssistantPanel() {
  const { thread, thinking, send, draft, setDraft, site } = useStudio()
  const msgs = thread.filter((m) => m.scope === 'assistant')
  const end = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs.length, thinking])
  useEffect(() => { if (draft) input.current?.focus() }, [draft])
  const examples = examplesFor(site.doc.data.menu)

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {msgs.length === 0 && (
          <div>
            <div className="mb-1 flex items-center gap-2 text-[13px] font-medium text-ember-deep"><Sparkles size={14} /> Business assistant</div>
            <h3 className="font-serif text-[30px] leading-tight">What changed today?</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-mute">Type or speak like you'd text a friend. I'll update only what's needed, show you a preview, and you approve it.</p>
            <div className="mt-5 flex flex-col gap-2">
              {examples.map((e) => (
                <button key={e} onClick={() => send(e)} className="rounded-xl border border-line bg-white px-3.5 py-2.5 text-left text-[13.5px] text-ink-soft transition hover:border-ink/30 hover:text-ink">
                  “{e}”
                </button>
              ))}
            </div>
            <div className="mt-5 flex items-center gap-2 rounded-xl bg-ember-soft px-3.5 py-3 text-[13px] text-ember-deep"><Mic size={15} /> Tip: tap the mic and just say the update.</div>
          </div>
        )}
        {msgs.map((m) => (
          <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={m.role === 'owner' ? 'flex justify-end' : ''}>
            {m.role === 'owner' ? (
              <div className="max-w-[85%] rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-[14px] text-white">
                {m.voice && <Mic size={12} className="mb-0.5 mr-1.5 inline text-ember" />}{m.text}
              </div>
            ) : (
              <div className="space-y-2.5">
                {m.text && <p className="flex gap-2 text-[14px] leading-relaxed text-ink-soft"><Sparkles size={14} className="mt-[3px] shrink-0 text-ember" />{m.text}</p>}
                {m.proposal && <ProposalCard p={m.proposal} />}
              </div>
            )}
          </motion.div>
        ))}
        {thinking === 'assistant' && <div className="flex items-center gap-2 text-[13px] text-ink-mute"><Loader2 size={14} className="animate-spin" /> Working out the change…</div>}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(draft) }} className="border-t border-line bg-white p-3">
        <div className="flex items-end gap-2 rounded-2xl border border-line bg-paper/60 p-1.5 pl-3 focus-within:border-ember/50 focus-within:shadow-ring">
          <textarea
            ref={input}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(draft) } }}
            rows={1}
            placeholder="e.g. Add plum cake for 450"
            className="max-h-32 min-h-[40px] flex-1 resize-none bg-transparent py-2.5 text-[14.5px] outline-none placeholder:text-ink-faint"
          />
          <VoiceButton onText={(t) => send(t, { voice: true })} />
          <button disabled={!draft.trim() || !!thinking} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-white disabled:opacity-30" aria-label="Send"><ArrowUp size={18} /></button>
        </div>
      </form>
    </div>
  )
}
