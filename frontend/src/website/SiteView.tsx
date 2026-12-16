import { Eye, EyeOff, MousePointerClick } from 'lucide-react'
import type { MouseEvent, ReactNode } from 'react'
import { SiteContext, type SiteCtx } from './context'
import { CustomCakes, Gallery, Highlights, Offers, Story } from './sections/Blocks'
import { Hero } from './sections/Hero'
import { Menu } from './sections/Menu'
import { Announcement, CtaBand, Faq, Footer, Nav } from './sections/Misc'
import { Visit } from './sections/Visit'
import { siteVars } from './theme'
import type { Section, SiteDoc } from './types'

export const SECTION_LABELS: Record<string, string> = {
  hero: 'Hero', highlights: 'Highlights', menu: 'Menu', custom_cakes: 'Custom cakes', story: 'About', gallery: 'Gallery',
  offers: 'Offers', visit: 'Visit us', faq: 'FAQ', cta_band: 'Order banner',
}

const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E")`

function renderSection(s: Section) {
  switch (s.type) {
    case 'hero': return <Hero variant={s.variant} />
    case 'highlights': return <Highlights variant={s.variant} />
    case 'menu': return <Menu variant={s.variant} />
    case 'custom_cakes': return <CustomCakes variant={s.variant} />
    case 'story': return <Story variant={s.variant} />
    case 'gallery': return <Gallery variant={s.variant} />
    case 'offers': return <Offers />
    case 'visit': return <Visit variant={s.variant} />
    case 'faq': return <Faq />
    case 'cta_band': return <CtaBand variant={s.variant} />
    default: return null
  }
}

function EditFrame({ s, selected, changed, onSelect, children }: { s: Section; selected: boolean; changed: boolean; onSelect: (id: string) => void; children: ReactNode }) {
  const pick = (e: MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    onSelect(s.id)
  }
  if (s.hidden) {
    return (
      <div onClickCapture={pick} className={`mx-4 my-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed py-4 font-sans text-[13px] ${selected ? 'border-[#FF5B2E] text-[#E2411A]' : 'border-black/15 text-black/45 hover:border-black/30'}`}>
        <EyeOff size={14} /> {SECTION_LABELS[s.type]} is hidden. Click to edit or show it.
      </div>
    )
  }
  return (
    <div onClickCapture={pick} data-section={s.id} className="group/sec relative cursor-pointer">
      {children}
      <div className={`pointer-events-none absolute inset-0 z-30 transition ${selected ? 'shadow-[inset_0_0_0_3px_#FF5B2E]' : changed ? 'shadow-[inset_0_0_0_3px_#2F9E6B] bg-[#2F9E6B]/[0.04]' : 'group-hover/sec:shadow-[inset_0_0_0_2px_rgba(255,91,46,0.55)]'}`} />
      <div className={`pointer-events-none absolute left-3 top-3 z-30 flex items-center gap-1.5 rounded-full px-2.5 py-1 font-sans text-[11.5px] font-semibold text-white shadow-lg transition ${selected ? 'bg-[#FF5B2E] opacity-100' : changed ? 'bg-[#2F9E6B] opacity-100' : 'bg-[#141413] opacity-0 group-hover/sec:opacity-100'}`}>
        {changed && !selected ? <Eye size={12} /> : <MousePointerClick size={12} />}
        {SECTION_LABELS[s.type]} {changed && !selected ? '· changed' : `· ${s.variant}`}
      </div>
    </div>
  )
}

export function SiteView({ doc, ctx, cartCount = 0, selected, onSelect, changed = [] }: {
  doc: SiteDoc
  ctx: Omit<SiteCtx, 'doc'>
  cartCount?: number
  selected?: string | null
  onSelect?: (id: string) => void
  changed?: string[]
}) {
  const edit = ctx.mode === 'edit'
  return (
    <SiteContext.Provider value={{ ...ctx, doc }}>
      <div id="top" style={{ ...siteVars(doc.theme), fontFamily: 'var(--s-font-b)' }} className="@container relative min-h-full bg-[var(--s-bg)] text-[var(--s-ink)] antialiased transition-colors duration-500">
        {doc.theme.texture === 'grain' && <div className="pointer-events-none absolute inset-0 z-0 opacity-[0.035] mix-blend-multiply" style={{ backgroundImage: GRAIN }} />}
        <div className="relative z-10">
          <Announcement />
          <Nav cartCount={cartCount} />
          {doc.sections.map((s) => {
            if (s.hidden && !edit) return null
            const node = renderSection(s)
            if (!edit) return <div key={s.id}>{node}</div>
            return (
              <EditFrame key={s.id} s={s} selected={selected === s.id} changed={changed.includes(s.id)} onSelect={onSelect ?? (() => {})}>
                {node}
              </EditFrame>
            )
          })}
          <Footer />
        </div>
      </div>
    </SiteContext.Provider>
  )
}
