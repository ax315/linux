export type LayoutMode = 'timeline' | 'card_deck' | 'calendar' | 'masonry' | 'motion'

export type MediaType = 'image' | 'gif_video' | 'video'

export type ParticleKind = 'none' | 'snow' | 'petals' | 'embers' | 'fireflies'

export type ProcessState = 'pending' | 'processing' | 'ready' | 'failed'

export interface SiteSettings {
  site_name: string
  site_subtitle: string
  gate_enabled: boolean
  gate_epigraph: string
  categories: string[]
}

export interface Character {
  id: number
  name: string
  class_name: string // 逆水寒手游流派
  theme_color: string // #RRGGBB
  avatar_path: string
  avatar_thumbhash: string
  signature_line: string
  sort_order: number
}

export interface AudioTrack {
  id: number
  title: string
  artist: string
  file_path: string
  duration: number // seconds
  created_at: string
}

export interface Album {
  id: number
  slug: string
  title: string
  subtitle: string
  category: string // 新春 | 端午 | 中秋 | 圣诞 | 周年 | 日常 | 典藏 | 月历 | 动影
  layout_mode: LayoutMode
  accent_color: string
  particle: ParticleKind
  bgm_id: number | null
  cover_id: number | null
  cover_path: string
  cover_thumbhash: string
  cover_width: number
  cover_height: number
  is_featured: boolean
  taken_at: string // YYYY-MM-DD
  sort_order: number
  created_at: string
  image_count: number
  video_count: number
  member_count: number
}

export interface MediaCharacterPin {
  media_id: number
  character_id: number
  pos_x: number // 0 - 100 percentage
  pos_y: number // 0 - 100 percentage
}

export interface MediaExtraMeta {
  before_path?: string // Raw ungraded game screenshot for Before/After comparison
  before_thumbhash?: string
  calendar_year?: number
  calendar_month?: number // 1 - 12
  lunar_label?: string // e.g. 拾贰月 · 冬至
  solar_note?: string
  card_theme?: string
  card_outfit?: string
  card_quote?: string
  card_character_id?: number
  accent_color?: string
  bgm_id?: number
}

export interface MediaItem {
  id: number
  album_id: number
  album_slug: string
  album_title: string
  album_category: string
  media_type: MediaType
  title: string
  caption: string
  taken_at: string // YYYY-MM-DD
  width: number
  height: number
  duration: number // seconds (0 for static image)
  has_audio: boolean
  thumb_path: string
  preview_path: string
  orig_path: string
  thumbhash: string
  stack_id: string | null
  process_state: ProcessState
  process_error: string | null
  extra_meta: MediaExtraMeta
  sort_order: number
  created_at: string
  pins?: MediaCharacterPin[]
  character_ids?: number[]
}

export interface MemoryNote {
  id: number
  media_id: number
  character_id: number
  content: string
  created_at: string
}
