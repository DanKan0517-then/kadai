import { AnimatePresence, motion } from 'framer-motion'
import { Loader2, ShoppingBag } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { ChatWidget } from './ChatWidget'
import { price } from './format'
import { CustomCakeSheet, OrderSheet, type Cart } from './Order'
import { SiteView } from './SiteView'
import { siteVars } from './theme'
import type { SiteDoc } from './types'

/** The live, published website at /s/:slug */
export function PublicSite({ slug }: { slug: string }) {
  const [doc, setDoc] = useState<SiteDoc | null>(null)
  const [err, setErr] = useState('')
  const [cart, setCart] = useState<Cart>({})
  const [order, setOrder] = useState(false)
  const [custom, setCustom] = useState(false)

  useEffect(() => {
    api.publicSite(slug).then((r) => {
      setDoc(r.doc)
      document.title = `${r.doc.data.business.name} · ${r.doc.data.business.one_liner || r.doc.data.business.archetype_label}`
    }).catch((e) => setErr(e.message))
  }, [slug])

  if (err) return <div className="flex min-h-screen items-center justify-center p-6 text-center text-ink-mute">{err}</div>
  if (!doc) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="animate-spin text-ink-mute" /></div>

  const count = Object.values(cart).reduce((a, b) => a + b, 0)
  const total = doc.data.menu.reduce((s, i) => s + (cart[i.id] ? (i.price ?? 0) * cart[i.id] : 0), 0)

  return (
    <div style={siteVars(doc.theme)}>
      <SiteView
        doc={doc}
        cartCount={count}
        ctx={{ mode: 'public', slug, add: (i) => setCart((c) => ({ ...c, [i.id]: (c[i.id] ?? 0) + 1 })), openOrder: () => setOrder(true), openCustom: () => setCustom(true) }}
      />
      <AnimatePresence>
        {count > 0 && !order && (
          <motion.button
            initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}
            onClick={() => setOrder(true)}
            className="fixed bottom-5 left-1/2 z-50 flex h-14 -translate-x-1/2 items-center gap-3 px-6 text-[15px] font-semibold shadow-[0_18px_40px_-12px_rgba(0,0,0,0.5)] max-sm:left-5 max-sm:translate-x-0"
            style={{ background: 'var(--s-accent)', color: 'var(--s-accent-ink)', borderRadius: 999, fontFamily: 'var(--s-font-b)' }}
          >
            <ShoppingBag size={18} /> {count} item{count > 1 ? 's' : ''} · {price(total)} <span className="opacity-80">→ Review</span>
          </motion.button>
        )}
      </AnimatePresence>
      <OrderSheet doc={doc} slug={slug} open={order} onClose={() => setOrder(false)} cart={cart} setCart={setCart} />
      <CustomCakeSheet doc={doc} slug={slug} open={custom} onClose={() => setCustom(false)} />
      <ChatWidget doc={doc} slug={slug} onOrder={() => setOrder(true)} onCustom={() => setCustom(true)} />
    </div>
  )
}
