import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronLeft, Copy, ExternalLink, Inbox, Lightbulb, Loader2, Megaphone, Monitor, MousePointerClick, Rocket, Smartphone, Sparkles, Undo2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AiBadge, Logo } from '../components/TopBar'
import { api } from '../lib/api'
import { useStore } from '../store'
import { SECTION_LABELS } from '../website/SiteView'
import type { SiteState } from '../website/types'
import { Canvas } from './Canvas'
import { AssistantPanel } from './panels/AssistantPanel'
import { InboxPanel } from './panels/InboxPanel'
import { InsightsPanel } from './panels/InsightsPanel'
import { MarketingPanel } from './panels/MarketingPanel'
import { SectionPanel } from './panels/SectionPanel'
import { useStudio, type Tab } from './state'

function liveUrl(site: SiteState) {
  return `${window.location.origin}/s/${site.slug}`
}

function PublishDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { site } = useStudio()
  const [copied, setCopied] = useState(false)
  const url = liveUrl(site)
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm" onClick={onClose}>
          <motion.div initial={{ scale: 0.94, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.94 }} onClick={(e) => e.stopPropagation()} className="w-full max-w-[460px] rounded-3xl bg-white p-7 text-center shadow-lift">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.1 }} className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-moss text-white"><Rocket size={28} /></motion.div>
            <h2 className="mt-5 font-serif text-[34px] leading-tight">You're live!</h2>
            <p className="mt-1 text-[14.5px] text-ink-mute">Share this link on WhatsApp, Instagram and Google Maps.</p>
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-line bg-paper p-1.5 pl-3.5">
              <span className="flex-1 truncate text-left text-[14px]">{url.replace(/^https?:\/\//, '')}</span>
              <button onClick={() => { navigator.clipboard.writeText(url); setCopied(true) }} className="btn-outline h-9 px-3 text-[13px]">{copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}</button>
            </div>
            <div className="mt-4 flex gap-2">
              <a href={`https://wa.me/?text=${encodeURIComponent(`Our new website is live! Order and see the menu here: ${url}`)}`} target="_blank" rel="noreferrer" className="btn flex-1 h-11 bg-[#25D366] text-white">Share on WhatsApp</a>
              <a href={url} target="_blank" rel="noreferrer" className="btn-primary h-11 flex-1"><ExternalLink size={15} /> Open site</a>
            </div>
            <p className="mt-4 rounded-xl bg-paper px-3 py-2 text-left text-[12px] text-ink-mute">
              Your private studio link (bookmark it to edit from any device):<br />
              <span className="break-all font-medium text-ink">{`${window.location.origin}/?owner=${site.business_id}`}</span>
            </p>
            <p className="mt-3 text-[12.5px] text-ink-faint">Daily updates you approve (prices, stock, holidays, offers) go live instantly. Design changes wait for Publish.</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Studio({ initial }: { initial: SiteState }) {
  const s = useStudio()
  const openReview = useStore((x) => x.openReview)
  const [publishing, setPublishing] = useState(false)
  const [celebrate, setCelebrate] = useState(false)
  const [newLeads, setNewLeads] = useState(0)

  useEffect(() => { useStudio.getState().init(initial) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!s.site) return
    const t = setInterval(() => api.inbox(s.site.business_id).then((d) => setNewLeads(d.leads.filter((l) => l.status === 'new').length)).catch(() => {}), 20000)
    api.inbox(s.site.business_id).then((d) => setNewLeads(d.leads.filter((l) => l.status === 'new').length)).catch(() => {})
    return () => clearInterval(t)
  }, [s.site?.business_id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !(e.target as HTMLElement).closest('input,textarea')) { e.preventDefault(); useStudio.getState().undo() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  if (!s.site) return null
  const site = s.site

  const publish = async () => {
    setPublishing(true)
    const first = !site.published
    await s.publish()
    setPublishing(false)
    if (first) setCelebrate(true)
  }

  const TABS: { id: Tab; label: string; icon: typeof Sparkles; badge?: number }[] = [
    { id: 'assistant', label: 'Assistant', icon: Sparkles },
    ...(s.selected ? [{ id: 'section' as Tab, label: SECTION_LABELS[site.doc.sections.find((x) => x.id === s.selected)?.type ?? ''] ?? 'Section', icon: MousePointerClick }] : []),
    { id: 'insights', label: 'Insights', icon: Lightbulb },
    { id: 'marketing', label: 'Marketing', icon: Megaphone },
    { id: 'inbox', label: 'Inbox', icon: Inbox, badge: newLeads },
  ]

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-paper">
      <header className="z-30 flex h-[60px] shrink-0 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur">
        <Logo />
        <span className="mx-1 h-6 w-px bg-line" />
        <button onClick={openReview} className="hidden items-center gap-1 rounded-lg px-2 py-1 text-[13px] text-ink-mute hover:bg-paper hover:text-ink md:flex" title="Back to your answers"><ChevronLeft size={15} /> Answers</button>
        <div className="min-w-0">
          <div className="truncate text-[14px] font-semibold">{site.doc.data.business.name}</div>
          <div className="flex items-center gap-1.5 text-[11.5px] text-ink-mute">
            <span className={`h-1.5 w-1.5 rounded-full ${site.published ? 'bg-moss' : 'bg-ink-faint'}`} />
            {site.published ? (site.unpublished_changes ? 'Live · unpublished design changes' : 'Live') : 'Draft · not published yet'}
          </div>
        </div>
        <div className="mx-auto hidden items-center rounded-full bg-paper p-1 ring-1 ring-line lg:flex">
          {(['desktop', 'mobile'] as const).map((d) => (
            <button key={d} onClick={() => s.setDevice(d)} className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] capitalize transition ${s.device === d ? 'bg-white font-medium shadow-card' : 'text-ink-mute'}`}>
              {d === 'desktop' ? <Monitor size={14} /> : <Smartphone size={14} />} {d}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <AiBadge />
          <button onClick={() => s.undo()} disabled={!site.can_undo} className="btn-ghost h-9 px-3 text-[13px]" title="Undo (Ctrl+Z)"><Undo2 size={15} /> <span className="hidden sm:inline">Undo</span></button>
          {site.published && <a href={liveUrl(site)} target="_blank" rel="noreferrer" className="btn-outline hidden h-9 px-3 text-[13px] sm:inline-flex"><ExternalLink size={14} /> View live</a>}
          <button onClick={publish} disabled={publishing || (site.published && !site.unpublished_changes)} className="btn-primary h-9 px-4 text-[13px]">
            {publishing ? <Loader2 size={14} className="animate-spin" /> : <Rocket size={14} />} {site.published ? (site.unpublished_changes ? 'Publish changes' : 'Published') : 'Publish'}
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <main className="min-w-0 flex-1"><Canvas /></main>
        <aside className="flex w-[420px] shrink-0 flex-col border-l border-line bg-[#FCFBF9] max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-40 max-lg:h-[55vh] max-lg:w-full max-lg:rounded-t-3xl max-lg:shadow-lift">
          <nav className="flex shrink-0 gap-1 overflow-x-auto border-b border-line px-2 py-2 [scrollbar-width:none]">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => s.setTab(t.id)} className={`relative flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[13px] transition ${s.tab === t.id ? 'bg-white font-medium text-ink shadow-card ring-1 ring-line' : 'text-ink-mute hover:text-ink'}`}>
                <t.icon size={14} className={s.tab === t.id ? 'text-ember' : ''} /> {t.label}
                {!!t.badge && <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-ember px-1 text-[10px] font-bold text-white">{t.badge}</span>}
              </button>
            ))}
          </nav>
          <div className="min-h-0 flex-1">
            {s.tab === 'assistant' && <AssistantPanel />}
            {s.tab === 'section' && <SectionPanel />}
            {s.tab === 'insights' && <InsightsPanel />}
            {s.tab === 'marketing' && <MarketingPanel />}
            {s.tab === 'inbox' && <InboxPanel />}
          </div>
        </aside>
      </div>

      <AnimatePresence>
        {s.toast && (
          <motion.div key={s.toast.id} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}
            className={`fixed bottom-6 left-6 z-[90] flex items-center gap-3 rounded-2xl px-4 py-3 text-[13.5px] text-white shadow-lift ${s.toast.tone === 'error' ? 'bg-ember-deep' : 'bg-ink'}`}>
            {s.toast.tone !== 'error' && <Check size={15} className="text-moss" />}
            {s.toast.text}
            {s.toast.undo && <button onClick={() => s.undo()} className="ml-1 flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 font-medium hover:bg-white/20"><Undo2 size={13} /> Undo</button>}
            <button onClick={() => useStudio.setState({ toast: null })} className="text-white/50 hover:text-white"><X size={14} /></button>
          </motion.div>
        )}
      </AnimatePresence>
      <PublishDialog open={celebrate} onClose={() => setCelebrate(false)} />
    </div>
  )
}
