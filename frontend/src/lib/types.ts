export type UIType = 'text' | 'this_or_that' | 'chips' | 'quick_list' | 'sliders' | 'rank' | 'hours' | 'contact'

export interface BrandStyle {
  mode: 'light' | 'dark'
  hue: number
  sat: number
  font_heading: string
  font_body: string
  radius: 'sharp' | 'soft' | 'round'
}

export interface VibeOption { id: string; label: string; description: string; style: BrandStyle }
export interface Column { key: string; label: string; placeholder?: string; type?: 'number' }
export interface SliderDef { id: string; left: string; right: string; default: number }

export interface QuestionConfig {
  options?: any[]
  single?: boolean
  allow_custom?: boolean
  columns?: Column[]
  min_rows?: number
  prefill?: Record<string, string>[]
  sliders?: SliderDef[]
  items?: string[]
  placeholder?: string
  short?: boolean
}

export interface Question {
  key: string
  title: string
  ui: UIType
  question: string
  helper: string
  lead_in?: string
  config: QuestionConfig
  turn_id: number
  source: 'groq' | 'offline'
  previous_answer?: any
}

export interface Archetype { id: string; label: string; icon: string; tone: string; confidence?: number }
export interface ProgressItem { key: string; title: string; status: 'answered' | 'skipped' | 'current' | 'upcoming' }
export interface Fact { key: string; title: string; ui: UIType; summary: string }

export interface InterviewState {
  business_id: string
  status: 'interviewing' | 'review' | 'site' | 'live'
  ai_mode: 'groq' | 'offline'
  archetype: Archetype
  identity: { name?: string; one_liner?: string; location?: string | null; mentioned_items?: string[] }
  answers: Record<string, any>
  facts: Fact[]
  insights: { selling_points?: string[]; tagline?: string | null }
  style: BrandStyle | null
  offerings_columns: Column[]
  progress: ProgressItem[]
  answered_count: number
  total: number
  question: Question | null
  has_site?: boolean
}

export type HoursValue = Record<string, { open: boolean; from: string; to: string }>
export interface ContactValue { phone: string; whatsapp: boolean; address: string; instagram: string; email: string }
