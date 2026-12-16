import type { BrandStyle } from './types'
import type { CSSProperties } from 'react'

/** Turn a brand style (hue + mood) into a full, readable palette. Colours are computed, never picked by the AI. */
export function brandVars(style: BrandStyle | null): CSSProperties {
  const s: BrandStyle = style ?? { mode: 'light', hue: 40, sat: 0, font_heading: 'Geist', font_body: 'Geist', radius: 'soft' }
  const h = s.hue
  const sat = s.sat
  const dark = s.mode === 'dark'
  const radius = { sharp: '3px', soft: '12px', round: '22px' }[s.radius]
  const btnRadius = { sharp: '3px', soft: '10px', round: '999px' }[s.radius]
  const vars: Record<string, string> = dark
    ? {
        '--b-bg': `hsl(${h} 14% 7%)`,
        '--b-surface': `hsl(${h} 12% 11%)`,
        '--b-line': `hsl(${h} 10% 18%)`,
        '--b-text': `hsl(${h} 12% 94%)`,
        '--b-muted': `hsl(${h} 8% 64%)`,
        '--b-accent': `hsl(${h} ${sat}% 56%)`,
        '--b-accent-soft': `hsl(${h} ${Math.round(sat * 0.6)}% 16%)`,
        '--b-on-accent': `hsl(${h} 30% 8%)`,
      }
    : {
        '--b-bg': `hsl(${h} ${Math.min(sat, 45)}% 97%)`,
        '--b-surface': `hsl(${h} ${Math.min(sat, 30)}% 99.5%)`,
        '--b-line': `hsl(${h} ${Math.min(sat, 25)}% 88%)`,
        '--b-text': `hsl(${h} 22% 12%)`,
        '--b-muted': `hsl(${h} 10% 40%)`,
        '--b-accent': `hsl(${h} ${sat}% ${sat < 20 ? 18 : 44}%)`,
        '--b-accent-soft': `hsl(${h} ${sat}% 92%)`,
        '--b-on-accent': '#ffffff',
      }
  vars['--b-radius'] = radius
  vars['--b-btn-radius'] = btnRadius
  vars['--b-font-heading'] = `"${s.font_heading}", Georgia, serif`
  vars['--b-font-body'] = `"${s.font_body}", system-ui, sans-serif`
  vars['--b-heading-case'] = s.font_heading === 'Bebas Neue' ? 'uppercase' : 'none'
  vars['--b-heading-track'] = s.font_heading === 'Bebas Neue' ? '0.02em' : '-0.01em'
  return vars as CSSProperties
}

export function slugify(name: string) {
  return name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'your-business'
}
