import { AnimatePresence, motion } from 'framer-motion'
import { Check, Eye, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { SiteView } from '../website/SiteView'
import { useStudio } from './state'

const DESKTOP_W = 1280

const noop = () => {}

/** The owner's site, rendered with the real components. Shows a pending proposal as a live preview. */
export function Canvas() {
  const { site, pending, selected, select, device, apply, discard } = useStudio()
  const doc = pending?.preview ?? site.doc
  const changed = pending ? [...new Set(pending.changes.map((c) => c.target).filter(Boolean) as string[])] : []
  const wrap = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(900)
  const [h, setH] = useState(2000)

  useLayoutEffect(() => {
    const ro = new ResizeObserver(() => {
      if (wrap.current) setW(wrap.current.clientWidth)
      if (inner.current) setH(inner.current.offsetHeight)
    })
    if (wrap.current) ro.observe(wrap.current)
    if (inner.current) ro.observe(inner.current)
    return () => ro.disconnect()
  }, [device])

  // Scroll the first changed section into view when a preview arrives.
  useEffect(() => {
    if (!changed.length || !inner.current) return
    const el = inner.current.querySelector(`[data-section="${changed[0]}"]`) as HTMLElement | null
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [pending?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const scale = Math.min(1, (w - 48) / DESKTOP_W)
  const ctx = { mode: 'edit' as const, slug: site.slug, add: noop, openOrder: noop, openCustom: noop }

  return (
    <div className="relative flex h-full flex-col">
      <AnimatePresence>
        {pending && (
          <motion.div initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }}
            className="absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-3 rounded-full bg-ink py-1.5 pl-4 pr-1.5 text-[13px] text-white shadow-lift">
            <Eye size={14} className="text-ember" /> <span className="max-w-[340px] truncate">Previewing: {pending.summary}</span>
            <button onClick={discard} className="flex h-8 items-center gap-1 rounded-full px-3 text-white/80 hover:bg-white/10"><X size={14} /> Discard</button>
            <button onClick={apply} className="flex h-8 items-center gap-1 rounded-full bg-ember px-3.5 font-medium hover:bg-ember-deep"><Check size={14} /> Apply</button>
          </motion.div>
        )}
      </AnimatePresence>

      <div ref={wrap} className="grain relative flex-1 overflow-y-auto overflow-x-hidden bg-[#EDEBE6]" onClick={() => select(null)}>
        {device === 'desktop' ? (
          <div className="px-6 py-6" style={{ height: h * scale + 48 }}>
            <div className="overflow-hidden rounded-xl bg-white shadow-lift ring-1 ring-black/5" style={{ width: DESKTOP_W * scale, height: h * scale }} onClick={(e) => e.stopPropagation()}>
              <div ref={inner} style={{ width: DESKTOP_W, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
                <SiteView doc={doc} ctx={ctx} selected={selected} onSelect={select} changed={changed} />
              </div>
            </div>
          </div>
        ) : (
          <div className="flex justify-center py-8">
            <div className="rounded-[46px] bg-[#141413] p-3 shadow-lift" onClick={(e) => e.stopPropagation()}>
              <div className="relative h-[780px] w-[390px] overflow-y-auto overflow-x-hidden rounded-[36px] bg-white [scrollbar-width:none]">
                <div ref={inner}>
                  <SiteView doc={doc} ctx={ctx} selected={selected} onSelect={select} changed={changed} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
