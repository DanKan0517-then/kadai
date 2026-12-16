import { ArrowDown, ArrowUp, ArrowUpRight, Eye, EyeOff, ImageIcon, LayoutTemplate, Loader2, Sparkles, Wand2, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { VoiceButton } from '../../components/VoiceButton'
import { imgSrc } from '../../website/format'
import { SECTION_LABELS } from '../../website/SiteView'
import type { MenuItem } from '../../website/types'
import { ImagePicker } from '../ImagePicker'
import { ProposalCard } from '../ProposalCard'
import { useStudio } from '../state'

const EDITABLE: Record<string, string[]> = {
  hero: ['eyebrow', 'headline', 'subheadline', 'cta_secondary'],
  story: ['eyebrow', 'title', 'body'],
  menu: ['eyebrow', 'title', 'intro'],
  custom_cakes: ['eyebrow', 'title', 'body', 'cta'],
  gallery: ['title', 'subtitle'],
  offers: ['title'],
  visit: ['title', 'note'],
  faq: ['title'],
  cta_band: ['title', 'body'],
}
const PHOTO_QUERY: Record<string, string> = { hero: 'croissant bakery', story: 'baker hands dough', custom_cakes: 'birthday cake custom', gallery: 'bakery' }
const QUICK = [
  { label: 'Rewrite', prompt: 'Rewrite the words, keep the facts', icon: Wand2 },
  { label: 'Shorter', prompt: 'Make the words shorter and punchier', icon: Wand2 },
  { label: 'Warmer', prompt: 'Make it warmer and more personal', icon: Wand2 },
  { label: 'More premium', prompt: 'Make this section feel more premium', icon: Sparkles },
]

function ItemRow({ item }: { item: MenuItem }) {
  const { direct } = useStudio()
  const [p, setP] = useState(item.price?.toString() ?? '')
  const [pick, setPick] = useState(false)
  useEffect(() => setP(item.price?.toString() ?? ''), [item.price])
  const savePrice = () => { if (p && Number(p) !== item.price) direct([{ op: 'menu.update', item: item.id, fields: { price: Number(p) } }], `${item.name} → ₹${p}`) }
  return (
    <div className="flex items-center gap-2.5 py-2">
      <button onClick={() => setPick(true)} className="group relative h-11 w-11 shrink-0 overflow-hidden rounded-lg" title="Change photo">
        {item.image && <img src={imgSrc(item.image, 120)} alt="" className="h-full w-full object-cover" />}
        <span className="absolute inset-0 hidden items-center justify-center bg-black/40 text-white group-hover:flex"><ImageIcon size={14} /></span>
      </button>
      <div className="min-w-0 flex-1">
        <div className={`truncate text-[13.5px] font-medium ${item.available ? '' : 'text-ink-faint line-through'}`}>{item.name}</div>
        <div className="text-[11.5px] text-ink-faint">{item.category}</div>
      </div>
      <div className="relative">
        <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[12px] text-ink-faint">₹</span>
        <input value={p} onChange={(e) => setP(e.target.value.replace(/[^\d]/g, ''))} onBlur={savePrice} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} className="h-8 w-[70px] rounded-lg border border-line pl-5 pr-1.5 text-[13px] tabular-nums outline-none focus:border-ember/60" />
      </div>
      <button
        onClick={() => direct([{ op: 'menu.update', item: item.id, fields: { available: !item.available } }], `${item.name}: ${item.available ? 'sold out' : 'back in stock'}`)}
        title={item.available ? 'Mark sold out' : 'Mark available'}
        className={`relative h-5 w-9 shrink-0 rounded-full transition ${item.available ? 'bg-moss' : 'bg-line-strong'}`}
      >
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${item.available ? 'left-[18px]' : 'left-0.5'}`} />
      </button>
      <ImagePicker open={pick} onClose={() => setPick(false)} target={`menu:${item.id}`} query={item.name} title={item.name} />
    </div>
  )
}

export function SectionPanel() {
  const { site, selected, select, editSection, thinking, thread, direct } = useStudio()
  const section = site.doc.sections.find((s) => s.id === selected)
  const content = (selected && site.doc.content[selected]) || {}
  const fields = EDITABLE[selected ?? ''] ?? []
  const [text, setText] = useState('')
  const [vals, setVals] = useState<Record<string, string>>({})
  const [picker, setPicker] = useState<{ target: string; title: string; query: string } | null>(null)
  useEffect(() => setVals(Object.fromEntries(fields.map((f) => [f, content[f] ?? '']))), [selected, site.doc]) // eslint-disable-line react-hooks/exhaustive-deps
  const last = useMemo(() => [...thread].reverse().find((m) => m.scope === selected && m.role === 'ai'), [thread, selected])
  const dirty = fields.some((f) => (vals[f] ?? '') !== (content[f] ?? ''))

  if (!section) return <div className="p-6 text-[14px] text-ink-mute">Click any section of your website to edit it.</div>
  const label = SECTION_LABELS[section.type]
  const idx = site.doc.sections.findIndex((s) => s.id === section.id)
  const ask = (p: string) => { setText(''); editSection(section.id, p) }
  const hasPhoto = ['hero', 'story', 'custom_cakes'].includes(section.id)

  return (
    <div className="h-full overflow-y-auto">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white/90 px-5 py-3.5 backdrop-blur">
        <div>
          <div className="text-[11.5px] uppercase tracking-wider text-ink-faint">Section</div>
          <div className="text-[16px] font-semibold">{label} <span className="font-normal text-ink-mute">· {section.variant}</span></div>
        </div>
        <button onClick={() => select(null)} className="rounded-full p-2 hover:bg-paper"><X size={17} /></button>
      </div>

      <div className="space-y-6 p-5">
        {/* Ask AI */}
        <div className="rounded-2xl bg-ink p-4 text-white">
          <div className="mb-2.5 flex items-center gap-2 text-[13px] font-medium"><Sparkles size={14} className="text-ember" /> Ask the design assistant</div>
          <div className="flex items-end gap-2">
            <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); text.trim() && ask(text) } }}
              rows={2} placeholder={`e.g. "Make the ${label.toLowerCase()} feel cosier"`} className="min-h-[52px] flex-1 resize-none rounded-xl bg-white/10 px-3 py-2.5 text-[13.5px] outline-none placeholder:text-white/40 focus:bg-white/15" />
            <VoiceButton dark onText={(t) => ask(t)} />
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button onClick={() => ask('layout')} className="flex items-center gap-1.5 rounded-full bg-ember px-3 py-1.5 text-[12.5px] font-medium hover:bg-ember-deep"><LayoutTemplate size={13} /> Try another layout</button>
            {fields.length > 0 && QUICK.map((q) => (
              <button key={q.label} onClick={() => ask(q.prompt)} className="rounded-full bg-white/10 px-3 py-1.5 text-[12.5px] hover:bg-white/20">{q.label}</button>
            ))}
          </div>
        </div>

        {thinking === section.id && <div className="flex items-center gap-2 text-[13px] text-ink-mute"><Loader2 size={14} className="animate-spin" /> Designing…</div>}
        {last && thinking !== section.id && (
          <div className="space-y-2.5">
            {last.text && <p className="flex gap-2 text-[13.5px] text-ink-soft"><Sparkles size={14} className="mt-[3px] shrink-0 text-ember" />{last.text}</p>}
            {last.proposal && <ProposalCard p={last.proposal} />}
          </div>
        )}

        {/* Photos */}
        {hasPhoto && (
          <div>
            <div className="mb-2 text-[12.5px] font-medium text-ink-mute">Photo</div>
            <button onClick={() => setPicker({ target: section.id, title: label, query: PHOTO_QUERY[section.id] })} className="group relative block w-full overflow-hidden rounded-xl">
              <img src={imgSrc(content.image, 600)} alt="" className="aspect-[16/9] w-full object-cover" />
              <span className="absolute inset-0 flex items-center justify-center gap-2 bg-black/0 text-[13px] font-medium text-white opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100"><ImageIcon size={15} /> Change photo</span>
            </button>
          </div>
        )}
        {section.id === 'gallery' && (
          <div>
            <div className="mb-2 text-[12.5px] font-medium text-ink-mute">Photos · click to replace</div>
            <div className="grid grid-cols-3 gap-2">
              {(content.images ?? []).map((im: any, i: number) => (
                <button key={i} onClick={() => setPicker({ target: `gallery:${i}`, title: `Gallery photo ${i + 1}`, query: 'bakery' })} className="overflow-hidden rounded-lg ring-ember hover:ring-2">
                  <img src={imgSrc(im, 240)} alt="" className="aspect-square w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Menu items */}
        {section.id === 'menu' && (
          <div>
            <div className="mb-1 flex items-center justify-between text-[12.5px] font-medium text-ink-mute"><span>Items · edit price, stock, photo</span><span>{site.doc.data.menu.length}</span></div>
            <div className="divide-y divide-line">{site.doc.data.menu.map((it) => <ItemRow key={it.id} item={it} />)}</div>
            <p className="mt-2 text-[12px] text-ink-faint">To add items, tell the assistant: “Add plum cake for 450”.</p>
          </div>
        )}

        {/* Text */}
        {fields.length > 0 && (
          <div>
            <div className="mb-2 text-[12.5px] font-medium text-ink-mute">Text · edit directly</div>
            <div className="space-y-2.5">
              {fields.map((f) => (
                <label key={f} className="block">
                  <span className="mb-1 block text-[11.5px] capitalize text-ink-faint">{f.replace('_', ' ')}</span>
                  {(vals[f] ?? '').length > 70 || f === 'body' ? (
                    <textarea value={vals[f] ?? ''} onChange={(e) => setVals({ ...vals, [f]: e.target.value })} rows={f === 'body' ? 6 : 3} className="field h-auto resize-y py-2 text-[13.5px] leading-relaxed" />
                  ) : (
                    <input value={vals[f] ?? ''} onChange={(e) => setVals({ ...vals, [f]: e.target.value })} className="field h-10 text-[13.5px]" />
                  )}
                </label>
              ))}
            </div>
            {dirty && (
              <button onClick={() => direct([{ op: 'content.update', section: section.id, fields: vals }], `${label} text updated`)} className="btn-primary mt-3 h-9 w-full text-[13px]">Save text</button>
            )}
          </div>
        )}

        {/* Arrange */}
        <div>
          <div className="mb-2 text-[12.5px] font-medium text-ink-mute">Arrange</div>
          <div className="grid grid-cols-3 gap-2">
            <button disabled={idx <= 1 || section.type === 'hero'} onClick={() => direct([{ op: 'section.move', section: section.id, direction: 'up' }], `${label} moved up`)} className="btn-outline h-9 px-2 text-[12.5px]"><ArrowUp size={14} /> Up</button>
            <button disabled={section.type === 'hero' || idx >= site.doc.sections.length - 1} onClick={() => direct([{ op: 'section.move', section: section.id, direction: 'down' }], `${label} moved down`)} className="btn-outline h-9 px-2 text-[12.5px]"><ArrowDown size={14} /> Down</button>
            {section.type !== 'hero' && (
              <button onClick={() => direct([{ op: 'section.toggle', section: section.id, hidden: !section.hidden }], `${label} ${section.hidden ? 'shown' : 'hidden'}`)} className="btn-outline h-9 px-2 text-[12.5px]">
                {section.hidden ? <><Eye size={14} /> Show</> : <><EyeOff size={14} /> Hide</>}
              </button>
            )}
          </div>
        </div>
        {site.published && (
          <a href={`/s/${site.slug}#${section.id === 'custom_cakes' ? 'cakes' : section.id === 'story' ? 'about' : section.id}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[12.5px] text-ink-mute hover:text-ink">See it on the live site <ArrowUpRight size={13} /></a>
        )}
      </div>
      {picker && <ImagePicker open onClose={() => setPicker(null)} target={picker.target} query={picker.query} title={picker.title} />}
    </div>
  )
}

