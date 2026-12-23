import { create } from 'zustand'
import { MOCK_AUDIO_TRACKS } from '@/mock/data'
import type { AudioTrack } from '@/types/archive'

/**
 * Isolated progress store so 250ms timeupdate ticks NEVER re-render gallery grids or navigation.
 */
interface AudioProgressState {
  currentTime: number
  duration: number
  setProgress: (currentTime: number, duration: number) => void
}

export const useAudioProgressStore = create<AudioProgressState>((set) => ({
  currentTime: 0,
  duration: 0,
  setProgress: (currentTime, duration) => set({ currentTime, duration }),
}))

interface AudioState {
  tracks: AudioTrack[]
  currentTrackId: number
  isPlaying: boolean
  volume: number // 0..1
  isDucking: boolean
  wasPlayingBeforeDuck: boolean
  isDrawerOpen: boolean

  togglePlay: () => Promise<void>
  playTrack: (trackId: number, autoPlay?: boolean) => Promise<void>
  switchAlbumBgm: (trackId: number | null) => Promise<void>
  setVolume: (vol: number) => void
  seekTo: (seconds: number) => void
  setDrawerOpen: (open: boolean) => void
  /**
   * Video audio ducking: smoothly fades global BGM out over 400ms and pauses.
   */
  duckForVideo: () => Promise<void>
  /**
   * Smoothly fades global BGM back in over 400ms if it was playing before video started.
   */
  restoreAfterVideo: () => Promise<void>
}

// Singleton HTMLAudioElement owned outside React render lifecycle
let audioEl: HTMLAudioElement | null = null
let activeFadeRaf = 0

function ensureAudioElement(): HTMLAudioElement {
  if (!audioEl) {
    audioEl = new Audio()
    audioEl.loop = true
    audioEl.preload = 'metadata'
    const first = MOCK_AUDIO_TRACKS[0]
    if (first) {
      audioEl.src = first.file_path
    }
    audioEl.addEventListener('timeupdate', () => {
      if (!audioEl) return
      useAudioProgressStore.getState().setProgress(
        audioEl.currentTime || 0,
        Number.isFinite(audioEl.duration) ? audioEl.duration : 0,
      )
    })
    audioEl.addEventListener('loadedmetadata', () => {
      if (!audioEl) return
      useAudioProgressStore.getState().setProgress(
        audioEl.currentTime || 0,
        Number.isFinite(audioEl.duration) ? audioEl.duration : 0,
      )
    })
  }
  return audioEl
}

function fadeAudioVolume(el: HTMLAudioElement, targetVol: number, durationMs = 400): Promise<void> {
  if (activeFadeRaf) {
    cancelAnimationFrame(activeFadeRaf)
    activeFadeRaf = 0
  }
  const startVol = el.volume
  const clampedTarget = Math.max(0, Math.min(1, targetVol))
  if (durationMs <= 0 || Math.abs(startVol - clampedTarget) < 0.004) {
    el.volume = clampedTarget
    return Promise.resolve()
  }

  return new Promise((resolve) => {
    const startTime = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs)
      // Smooth cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3)
      el.volume = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * eased))
      if (t < 1) {
        activeFadeRaf = requestAnimationFrame(step)
      } else {
        activeFadeRaf = 0
        el.volume = clampedTarget
        resolve()
      }
    }
    activeFadeRaf = requestAnimationFrame(step)
  })
}

export const useAudioStore = create<AudioState>((set, get) => ({
  tracks: MOCK_AUDIO_TRACKS,
  currentTrackId: MOCK_AUDIO_TRACKS[0]?.id ?? 1,
  isPlaying: false,
  volume: 0.65,
  isDucking: false,
  wasPlayingBeforeDuck: false,
  isDrawerOpen: false,

  setDrawerOpen: (open) => set({ isDrawerOpen: open }),

  togglePlay: async () => {
    const el = ensureAudioElement()
    const { isPlaying, volume, tracks, currentTrackId } = get()
    const current = tracks.find((t) => t.id === currentTrackId) ?? tracks[0]
    if (!current) return

    if (!el.src || !el.src.endsWith(current.file_path)) {
      el.src = current.file_path
    }

    if (isPlaying) {
      await fadeAudioVolume(el, 0, 260)
      el.pause()
      set({ isPlaying: false, isDucking: false, wasPlayingBeforeDuck: false })
    } else {
      el.volume = 0
      try {
        await el.play()
        set({ isPlaying: true, isDucking: false })
        await fadeAudioVolume(el, volume, 360)
      } catch {
        set({ isPlaying: false })
      }
    }
  },

  playTrack: async (trackId, autoPlay = true) => {
    const el = ensureAudioElement()
    const { tracks, currentTrackId, isPlaying, volume } = get()
    const target = tracks.find((t) => t.id === trackId)
    if (!target) return

    if (currentTrackId === trackId && isPlaying) return

    if (isPlaying) {
      await fadeAudioVolume(el, 0, 320)
      el.pause()
    }

    el.src = target.file_path
    el.currentTime = 0
    useAudioProgressStore.getState().setProgress(0, target.duration)
    set({ currentTrackId: trackId })

    if (autoPlay) {
      el.volume = 0
      try {
        await el.play()
        set({ isPlaying: true, isDucking: false })
        await fadeAudioVolume(el, volume, 420)
      } catch {
        set({ isPlaying: false })
      }
    }
  },

  switchAlbumBgm: async (trackId) => {
    if (!trackId) return
    const { currentTrackId, isPlaying, isDucking } = get()
    if (currentTrackId === trackId) return
    if (isDucking) {
      set({ currentTrackId: trackId })
      return
    }
    // If BGM is already playing, smoothly crossfade to album's bound BGM; otherwise queue silently
    await get().playTrack(trackId, isPlaying)
  },

  setVolume: (vol) => {
    const clamped = Math.max(0, Math.min(1, vol))
    const el = ensureAudioElement()
    if (!get().isDucking) {
      el.volume = clamped
    }
    set({ volume: clamped })
  },

  seekTo: (seconds) => {
    const el = ensureAudioElement()
    const duration = Number.isFinite(el.duration) ? el.duration : 0
    const next = Math.max(0, Math.min(duration || seconds, seconds))
    el.currentTime = next
    useAudioProgressStore.getState().setProgress(next, duration)
  },

  duckForVideo: async () => {
    const el = ensureAudioElement()
    const { isPlaying, isDucking } = get()
    if (isDucking) return

    if (isPlaying) {
      set({ isDucking: true, wasPlayingBeforeDuck: true })
      await fadeAudioVolume(el, 0, 400)
      el.pause()
      set({ isPlaying: false })
    } else {
      set({ isDucking: true, wasPlayingBeforeDuck: false })
    }
  },

  restoreAfterVideo: async () => {
    const el = ensureAudioElement()
    const { isDucking, wasPlayingBeforeDuck, volume, tracks, currentTrackId } = get()
    if (!isDucking) return

    set({ isDucking: false, wasPlayingBeforeDuck: false })
    if (!wasPlayingBeforeDuck) return

    const current = tracks.find((t) => t.id === currentTrackId)
    if (current && !el.src.endsWith(current.file_path)) {
      el.src = current.file_path
    }

    el.volume = 0
    try {
      await el.play()
      set({ isPlaying: true })
      await fadeAudioVolume(el, volume, 420)
    } catch {
      set({ isPlaying: false })
    }
  },
}))
