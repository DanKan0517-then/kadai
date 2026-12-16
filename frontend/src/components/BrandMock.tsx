import { brandVars } from '../lib/theme'
import type { BrandStyle } from '../lib/types'

/** A tiny "website in this style" card. Used for look choices and on the welcome screen. */
export function BrandMock({ style, name, line, cta = 'Visit us', className = '' }: {
  style: BrandStyle
  name: string
  line?: string
  cta?: string
  className?: string
}) {
  return (
    <div
      style={brandVars(style)}
      className={`relative overflow-hidden bg-[var(--b-bg)] text-[var(--b-text)] ${className}`}
    >
      <div className="flex items-center justify-between px-4 pt-3.5">
        <span className="text-[13px] font-semibold" style={{ fontFamily: 'var(--b-font-heading)', textTransform: 'var(--b-heading-case)' as never }}>
          {name}
        </span>
        <div className="flex gap-1.5">
          <span className="h-1.5 w-6 rounded-full bg-[var(--b-muted)] opacity-30" />
          <span className="h-1.5 w-6 rounded-full bg-[var(--b-muted)] opacity-30" />
        </div>
      </div>
      <div className="grid grid-cols-[1.2fr_1fr] items-center gap-3 px-4 pb-4 pt-4">
        <div>
          <div
            className="text-[26px] leading-[1.02]"
            style={{ fontFamily: 'var(--b-font-heading)', textTransform: 'var(--b-heading-case)' as never, letterSpacing: 'var(--b-heading-track)' }}
          >
            {line ?? 'Made with love, daily.'}
          </div>
          <div className="mt-2.5 space-y-1">
            <div className="h-1.5 w-[90%] rounded-full bg-[var(--b-muted)] opacity-25" />
            <div className="h-1.5 w-[70%] rounded-full bg-[var(--b-muted)] opacity-25" />
          </div>
          <span
            className="mt-3 inline-block px-3 py-1.5 text-[11px] font-semibold"
            style={{ background: 'var(--b-accent)', color: 'var(--b-on-accent)', borderRadius: 'var(--b-btn-radius)', fontFamily: 'var(--b-font-body)' }}
          >
            {cta}
          </span>
        </div>
        <div className="relative aspect-[4/5] overflow-hidden" style={{ borderRadius: 'var(--b-radius)', background: 'var(--b-accent-soft)' }}>
          <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-80" style={{ background: 'var(--b-accent)' }} />
          <div className="absolute bottom-3 left-3 h-10 w-10 opacity-40" style={{ background: 'var(--b-accent)', borderRadius: 'var(--b-radius)' }} />
        </div>
      </div>
    </div>
  )
}
