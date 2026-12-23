import { create } from 'zustand'
import { DEMO_GATE_PASSPHRASES, MOCK_INITIAL_NOTES, MOCK_SETTINGS } from '@/mock/data'
import type { MediaItem, MemoryNote, SiteSettings } from '@/types/archive'

const GATE_STORAGE_KEY = 'suishi_gate_unlocked_v1'

function readInitialGateUnlocked(): boolean {
  try {
    return window.sessionStorage.getItem(GATE_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

interface ArchiveState {
  settings: SiteSettings
  gateUnlocked: boolean
  ambientAccent: string | null
  notes: MemoryNote[]

  // Cinema video modal (triggers BGM audio ducking when has_audio = true)
  activeVideo: MediaItem | null

  // PhotoSwipe + Memory Notes drawer state
  lightboxItems: MediaItem[]
  lightboxIndex: number
  lightboxOpen: boolean

  unlockGate: (passphrase: string) => boolean
  lockGateForPreview: () => void
  setAmbientAccent: (hex: string | null) => void
  addNote: (mediaId: number, characterId: number, content: string) => MemoryNote
  openCinemaVideo: (item: MediaItem) => void
  closeCinemaVideo: () => void
  openLightbox: (items: MediaItem[], startIndex?: number) => void
  closeLightbox: () => void
}

export const useArchiveStore = create<ArchiveState>((set) => ({
  settings: MOCK_SETTINGS,
  gateUnlocked: readInitialGateUnlocked(),
  ambientAccent: null,
  notes: MOCK_INITIAL_NOTES,
  activeVideo: null,
  lightboxItems: [],
  lightboxIndex: 0,
  lightboxOpen: false,

  unlockGate: (passphrase) => {
    const cleaned = passphrase.trim().toLowerCase()
    const ok = DEMO_GATE_PASSPHRASES.some((p) => p.toLowerCase() === cleaned)
    if (ok) {
      try {
        window.sessionStorage.setItem(GATE_STORAGE_KEY, '1')
      } catch {
        // Ignore storage error
      }
      set({ gateUnlocked: true })
    }
    return ok
  },

  lockGateForPreview: () => {
    try {
      window.sessionStorage.removeItem(GATE_STORAGE_KEY)
    } catch {
      // Ignore
    }
    set({ gateUnlocked: false })
  },

  setAmbientAccent: (hex) => set({ ambientAccent: hex }),

  addNote: (mediaId, characterId, content) => {
    const next: MemoryNote = {
      id: Date.now(),
      media_id: mediaId,
      character_id: characterId,
      content: content.trim(),
      created_at: new Date().toISOString(),
    }
    set((state) => ({ notes: [next, ...state.notes] }))
    return next
  },

  openCinemaVideo: (item) => set({ activeVideo: item }),
  closeCinemaVideo: () => set({ activeVideo: null }),

  openLightbox: (items, startIndex = 0) =>
    set({
      lightboxItems: items,
      lightboxIndex: Math.max(0, Math.min(items.length - 1, startIndex)),
      lightboxOpen: true,
    }),

  closeLightbox: () => set({ lightboxOpen: false }),
}))
