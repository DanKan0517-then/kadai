export interface Img { src: string; alt: string; source?: 'library' | 'upload' | 'url'; id?: string | null }

export interface Theme {
  mode: 'light' | 'dark'
  hue: number
  sat: number
  font_heading: string
  font_body: string
  radius: 'sharp' | 'soft' | 'round'
  texture: 'none' | 'grain'
}

export interface Section { id: string; type: string; variant: string; hidden?: boolean }

export interface MenuItem {
  id: string
  name: string
  price: number | null
  description: string
  category: string
  tags: string[]
  image: Img | null
  available: boolean
  featured: boolean
}

export interface DayHours { open: boolean; from: string; to: string }
export interface SpecialHours { id: string; date: string; closed: boolean; from: string | null; to: string | null; note: string }
export interface Offer { id: string; title: string; description: string; badge: string; ends_on: string | null; active: boolean }
export interface Contact { phone: string; whatsapp: boolean; address: string; instagram: string; email: string }

export interface SiteDoc {
  version: number
  theme: Theme
  sections: Section[]
  content: Record<string, any>
  data: {
    business: { name: string; location?: string | null; archetype: string; archetype_label: string; one_liner?: string; action: string }
    menu: MenuItem[]
    categories: string[]
    hours: Record<string, DayHours>
    special_hours: SpecialHours[]
    offers: Offer[]
    contact: Contact
    delivery: { available: boolean; note: string }
    custom_orders: { available: boolean; notice: string }
    faqs: { id: string; q: string; a: string }[]
  }
}

export interface SiteState {
  business_id: string
  slug: string
  url: string
  doc: SiteDoc
  published: boolean
  published_at: string | null
  unpublished_changes: boolean
  can_undo: boolean
  archetype: string
  went_live?: boolean
  changes?: Change[]
  undone?: string
  report?: Record<string, string>
}

export interface Change { area: string; label: string; before: any; after: any; target: string | null }

export interface Proposal {
  id: number
  kind: 'update' | 'design'
  summary: string
  changes: Change[]
  status: 'pending' | 'applied' | 'discarded'
  source: 'groq' | 'offline'
  data_only: boolean
  preview?: SiteDoc
}

export interface AssistantResult {
  reply: string
  clarify: string | null
  proposal: Proposal | null
  open_images?: boolean
  source?: string
}

export interface Insight { id: string; kind: 'missing' | 'opportunity' | 'customer'; title: string; body: string; prompt: string | null; action: string | null }
export interface Insights { score: number; items: Insight[]; suggestions: { title: string; why: string; instruction: string }[]; source: string; leads_new: number }
export interface OfferIdea { title: string; description: string; badge: string; ends_on: string; why: string }
export interface Promo { whatsapp: string; instagram: string; hashtags: string[]; google_post: string; whatsapp_share: string; url: string; source: string }
export interface Lead {
  id: number; kind: 'order' | 'custom_cake' | 'enquiry'; name: string; phone: string; items: { name: string; qty: number; price: number | null }[]
  total: number; fulfilment: string; preferred_date: string; message: string; source: string; status: 'new' | 'contacted' | 'done'
  created_at: string; whatsapp: string | null
}
export interface Inbox { leads: Lead[]; questions: { id: number; question: string; created_at: string }[] }
