import { ArrowRight, Check, Eye, Radio, Undo2, X } from 'lucide-react'
import type { Change, Proposal } from '../website/types'
import { useStudio } from './state'

const show = (v: any) => (v === null || v === undefined || v === '' ? '—' : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v))

function Row({ c }: { c: Change }) {
  const long = String(c.after ?? '').length > 40 || String(c.before ?? '').length > 40
  return (
    <li className="py-2.5">
      <div className="mb-1 flex items-center gap-2 text-[12px]">
        <span className="rounded bg-paper px-1.5 py-0.5 font-medium text-ink-mute">{c.area}</span>
        <span className="font-medium text-ink">{c.label}</span>
      </div>
      <div className={`flex gap-2 text-[13px] ${long ? 'flex-col' : 'items-center'}`}>
        {c.before != null && c.before !== '' && <span className="text-ink-faint line-through decoration-ember/50">{show(c.before)}</span>}
        {c.before != null && c.before !== '' && !long && <ArrowRight size={12} className="shrink-0 text-ink-faint" />}
        <span className={c.after == null ? 'text-ember-deep' : 'font-medium text-moss'}>{c.after == null ? 'Removed' : show(c.after)}</span>
      </div>
    </li>
  )
}

export function ProposalCard({ p }: { p: Proposal }) {
  const { pending, apply, discard, undo, site } = useStudio()
  const isPending = pending?.id === p.id && p.status === 'pending'
  return (
    <div className={`overflow-hidden rounded-2xl border bg-white ${isPending ? 'border-ember/40 shadow-ring' : 'border-line'}`}>
      <div className="flex items-center justify-between gap-2 border-b border-line bg-[#FBFAF8] px-4 py-2.5">
        <span className="truncate text-[13.5px] font-semibold">{p.summary}</span>
        {p.status === 'applied' && <span className="flex shrink-0 items-center gap-1 text-[12px] font-medium text-moss"><Check size={13} /> Applied</span>}
        {p.status === 'discarded' && <span className="shrink-0 text-[12px] text-ink-faint">Discarded</span>}
        {isPending && <span className="flex shrink-0 items-center gap-1 text-[12px] font-medium text-ember-deep"><Eye size={13} /> Previewing</span>}
      </div>
      <ul className="divide-y divide-line px-4">{p.changes.map((c, i) => <Row key={i} c={c} />)}</ul>
      {isPending && (
        <div className="flex items-center gap-2 border-t border-line px-3 py-2.5">
          <button onClick={apply} className="btn-primary h-9 flex-1 text-[13px]"><Check size={14} /> Apply{p.data_only && site.published ? ' & go live' : ''}</button>
          <button onClick={discard} className="btn-ghost h-9 px-3 text-[13px]"><X size={14} /> Discard</button>
        </div>
      )}
      {p.status === 'applied' && (
        <div className="flex items-center justify-between border-t border-line px-4 py-2 text-[12px] text-ink-mute">
          <span className="flex items-center gap-1.5">{p.data_only && site.published ? <><Radio size={12} className="text-moss" /> Live on your website</> : 'In your draft'}</span>
          <button onClick={undo} className="flex items-center gap-1 font-medium text-ink hover:text-ember-deep"><Undo2 size={12} /> Undo</button>
        </div>
      )}
    </div>
  )
}
