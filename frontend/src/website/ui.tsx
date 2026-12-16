import { motion } from 'framer-motion'
import type { CSSProperties, ReactNode } from 'react'
import { imgSrc } from './format'
import type { Img } from './types'

export const fluid = (min: number, cqi: number, max: number): CSSProperties => ({ fontSize: `clamp(${min}rem, ${cqi}cqi, ${max}rem)` })

export function H({ as = 'h2', children, className = '', style }: { as?: 'h1' | 'h2' | 'h3'; children: ReactNode; className?: string; style?: CSSProperties }) {
  const Tag = as
  return (
    <Tag
      className={`text-balance leading-[1.02] ${className}`}
      style={{ fontFamily: 'var(--s-font-h)', textTransform: 'var(--s-h-case)' as never, letterSpacing: 'var(--s-h-track)', fontWeight: 'var(--s-h-weight)' as never, ...style }}
    >
      {children}
    </Tag>
  )
}

export function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <div className={`mb-4 flex items-center gap-2.5 text-[12px] font-semibold uppercase tracking-[0.2em] ${light ? 'text-white/85' : 'text-[var(--s-accent)]'}`}>
      <span className="h-px w-6 bg-current opacity-60" />
      {children}
    </div>
  )
}

export function Btn({ children, onClick, href, variant = 'accent', className = '', size = 'md' }: {
  children: ReactNode; onClick?: () => void; href?: string; variant?: 'accent' | 'ghost' | 'light' | 'ink'; className?: string; size?: 'md' | 'lg' | 'sm'
}) {
  const styles: Record<string, CSSProperties> = {
    accent: { background: 'var(--s-accent)', color: 'var(--s-accent-ink)' },
    ink: { background: 'var(--s-ink)', color: 'var(--s-bg)' },
    ghost: { boxShadow: 'inset 0 0 0 1.5px var(--s-line)', color: 'var(--s-ink)' },
    light: { background: '#fff', color: '#1a1410' },
  }
  const pad = size === 'lg' ? 'h-[54px] px-7 text-[15.5px]' : size === 'sm' ? 'h-9 px-4 text-[13px]' : 'h-12 px-6 text-[15px]'
  const cls = `inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-12px_rgba(0,0,0,0.35)] active:translate-y-0 ${pad} ${className}`
  const style = { ...styles[variant], borderRadius: 'var(--s-btn-radius)' }
  return href ? (
    <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className={cls} style={style}>{children}</a>
  ) : (
    <button type="button" onClick={onClick} className={cls} style={style}>{children}</button>
  )
}

export function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.7, delay, ease: [0.2, 0.75, 0.2, 1] }}
    >
      {children}
    </motion.div>
  )
}

export function Photo({ img, w = 1200, className = '', style, eager = false }: { img: Img | null | undefined; w?: number; className?: string; style?: CSSProperties; eager?: boolean }) {
  if (!img?.src) return <div className={`bg-[var(--s-raised)] ${className}`} style={style} />
  return (
    <img
      src={imgSrc(img, w)}
      alt={img.alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={`bg-[var(--s-raised)] object-cover ${className}`}
      style={style}
    />
  )
}

export const Wrap = ({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) => (
  <section id={id} className={`mx-auto w-full max-w-[1240px] px-5 @3xl:px-10 ${className}`}>{children}</section>
)

export const TAG_LABEL: Record<string, string> = { bestseller: 'Best seller', eggless: 'Eggless', new: 'New', signature: 'Signature', vegan: 'Vegan', seasonal: 'Seasonal' }
