import { AnimatePresence, motion } from 'framer-motion'
import { ImagePlus, Loader2, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { imgSrc } from '../website/format'
import type { Img } from '../website/types'
import { useStudio } from './state'

/** Resize in the browser so uploads stay small (max 1600px, JPEG). */
async function resize(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k)
  c.height = Math.round(bmp.height * k)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((res) => c.toBlob((b) => res(b!), 'image/jpeg', 0.84))
}

export function ImagePicker({ open, onClose, target, query, title }: { open: boolean; onClose: () => void; target: string; query: string; title: string }) {
  const { site, direct } = useStudio()
  const [q, setQ] = useState(query)
  const [lib, setLib] = useState<(Img & { full?: string })[]>([])
  const [uploads, setUploads] = useState<Img[]>([])
  const [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)

  useEffect(() => { if (open) setQ(query) }, [open, query])
  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => api.images(site.business_id, q).then((r) => { setLib(r.library); setUploads(r.uploads) }).catch(() => {}), 200)
    return () => clearTimeout(t)
  }, [open, q, site.business_id])

  const choose = async (img: Img & { full?: string }) => {
    const ok = await direct([{ op: 'image.set', target, image: { src: img.full ?? img.src, alt: img.alt, source: img.source ?? 'library', id: img.id } }], `New photo: ${title}`)
    if (ok) onClose()
  }
  const upload = async (f: File) => {
    setBusy(true)
    try {
      const img = await api.upload(site.business_id, await resize(f))
      await choose(img)
    } catch (e) {
      useStudio.getState().notify((e as Error).message, { tone: 'error' })
    }
    setBusy(false)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm" onClick={onClose}>
          <motion.div initial={{ scale: 0.96, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 10 }} onClick={(e) => e.stopPropagation()} className="flex max-h-[86vh] w-full max-w-[760px] flex-col overflow-hidden rounded-3xl bg-white shadow-lift">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div><div className="text-[12px] text-ink-mute">Photo for</div><div className="font-semibold">{title}</div></div>
              <button onClick={onClose} className="rounded-full p-2 hover:bg-paper"><X size={18} /></button>
            </div>
            <div className="flex items-center gap-3 border-b border-line px-6 py-3">
              <div className="relative flex-1">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search photos: croissant, cake, coffee…" className="field h-10 pl-9" />
              </div>
              <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
              <button onClick={() => file.current?.click()} disabled={busy} className="btn-primary h-10 px-4 text-[13px]">{busy ? <Loader2 size={15} className="animate-spin" /> : <ImagePlus size={15} />} Upload yours</button>
            </div>
            <div className="overflow-y-auto p-6">
              {uploads.length > 0 && (
                <>
                  <div className="mb-2 text-[12.5px] font-medium text-ink-mute">Your photos</div>
                  <div className="mb-6 grid grid-cols-4 gap-3">
                    {uploads.map((im) => <button key={im.src} onClick={() => choose(im)} className="overflow-hidden rounded-xl ring-ember transition hover:ring-2"><img src={imgSrc(im, 400)} alt="" className="aspect-square w-full object-cover" /></button>)}
                  </div>
                </>
              )}
              <div className="mb-2 text-[12.5px] font-medium text-ink-mute">Suggested for “{q || 'bakery'}” · free to use</div>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {lib.map((im) => (
                  <button key={im.id} onClick={() => choose(im)} className="group overflow-hidden rounded-xl ring-ember transition hover:ring-2">
                    <img src={imgSrc(im, 400)} alt={im.alt} className="aspect-square w-full object-cover transition group-hover:scale-105" />
                  </button>
                ))}
              </div>
              <p className="mt-4 text-[12px] text-ink-faint">Stock photos are from Unsplash (free licence). Real photos of your own bakes always work better.</p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
