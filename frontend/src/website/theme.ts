import type { CSSProperties } from 'react'
import type { Theme } from './types'

/** Full palette computed from hue + mood. The AI never picks raw colours, so contrast stays readable. */
export function siteVars(t: Theme): CSSProperties {
  const { hue: h, sat: s, mode } = t
  const dark = mode === 'dark'
  const v: Record<string, string> = dark
    ? {
        '--s-bg': `hsl(${h} 12% 7%)`,
        '--s-surface': `hsl(${h} 11% 11%)`,
        '--s-raised': `hsl(${h} 10% 15%)`,
        '--s-line': `hsl(${h} 9% 20%)`,
        '--s-ink': `hsl(${h} 15% 94%)`,
        '--s-muted': `hsl(${h} 8% 66%)`,
        '--s-accent': `hsl(${h} ${s}% 58%)`,
        '--s-accent-ink': `hsl(${h} 40% 8%)`,
        '--s-accent-soft': `hsl(${h} ${Math.round(s * 0.5)}% 17%)`,
        '--s-deep': `hsl(${h} 14% 4%)`,
        '--s-on-deep': `hsl(${h} 15% 94%)`,
      }
    : {
        '--s-bg': `hsl(${h} ${Math.min(s, 40)}% 97%)`,
        '--s-surface': `hsl(${h} ${Math.min(s, 30)}% 99.3%)`,
        '--s-raised': `hsl(${h} ${Math.min(s, 35)}% 94%)`,
        '--s-line': `hsl(${h} ${Math.min(s, 22)}% 87%)`,
        '--s-ink': `hsl(${h} 25% 11%)`,
        '--s-muted': `hsl(${h} 10% 38%)`,
        '--s-accent': `hsl(${h} ${s}% ${s < 20 ? 20 : 42}%)`,
        '--s-accent-ink': '#ffffff',
        '--s-accent-soft': `hsl(${h} ${Math.min(s + 10, 90)}% 91%)`,
        '--s-deep': `hsl(${h} 28% 12%)`,
        '--s-on-deep': `hsl(${h} 30% 96%)`,
      }
  v['--s-radius'] = { sharp: '2px', soft: '14px', round: '26px' }[t.radius]
  v['--s-radius-sm'] = { sharp: '2px', soft: '10px', round: '18px' }[t.radius]
  v['--s-btn-radius'] = { sharp: '2px', soft: '12px', round: '999px' }[t.radius]
  v['--s-font-h'] = `"${t.font_heading}", Georgia, serif`
  v['--s-font-b'] = `"${t.font_body}", system-ui, sans-serif`
  v['--s-h-case'] = t.font_heading === 'Bebas Neue' ? 'uppercase' : 'none'
  v['--s-h-track'] = t.font_heading === 'Bebas Neue' ? '0.01em' : t.font_heading.includes('Cormorant') ? '-0.005em' : '-0.02em'
  v['--s-h-weight'] = ['Bebas Neue', 'Cormorant Garamond'].includes(t.font_heading) ? '500' : t.font_heading === 'Fraunces' ? '500' : '650'
  return v as CSSProperties
}
