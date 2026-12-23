import { useEffect, useRef } from 'react'
import { Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { AnimatePresence, m } from 'motion/react'
import { useAudioProgressStore, useAudioStore } from '@/stores/useAudioStore'
import { formatDuration, GALLERY_EASE } from '@/utils/format'

/**
 * Isolated progress scrubber subscribing to 250ms audio ticks so parent/gallery never re-render.
 */
function AudioScrubber() {
  const currentTime = useAudioProgressStore((s) => s.currentTime)
  const duration = useAudioProgressStore((s) => s.duration)
  const seekTo = useAudioStore((s) => s.seekTo)
  const currentTrack = useAudioStore((s) => s.tracks.find((t) => t.id === s.currentTrackId))

  const total = duration || currentTrack?.duration || 1

  return (
    <div className="space-y-2 pt-3">
      <input
        type="range"
        min={0}
        max={total}
        step={0.1}
        value={Math.min(currentTime, total)}
        onChange={(e) => seekTo(Number(e.target.value))}
        aria-label="音频播放进度"
        className="gallery-slider block w-full"
      />
      <div className="flex items-center justify-between text-[11px] tracking-wider text-[#565861] tabular-nums">
        <span>{formatDuration(currentTime)}</span>
        <span>{formatDuration(total)}</span>
      </div>
    </div>
  )
}

export function AudioMicroControl({ compact = false }: { compact?: boolean }) {
  const tracks = useAudioStore((s) => s.tracks)
  const currentTrackId = useAudioStore((s) => s.currentTrackId)
  const isPlaying = useAudioStore((s) => s.isPlaying)
  const isDucking = useAudioStore((s) => s.isDucking)
  const volume = useAudioStore((s) => s.volume)
  const isDrawerOpen = useAudioStore((s) => s.isDrawerOpen)
  const togglePlay = useAudioStore((s) => s.togglePlay)
  const playTrack = useAudioStore((s) => s.playTrack)
  const setVolume = useAudioStore((s) => s.setVolume)
  const setDrawerOpen = useAudioStore((s) => s.setDrawerOpen)

  const containerRef = useRef<HTMLDivElement | null>(null)
  const currentTrack = tracks.find((t) => t.id === currentTrackId) ?? tracks[0]

  useEffect(() => {
    if (!isDrawerOpen) return
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDrawerOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isDrawerOpen, setDrawerOpen])

  return (
    <div ref={containerRef} className="relative flex items-center">
      {/* Frameless single-line audio trigger */}
      <div className="flex items-center gap-2.5 text-[13px] tracking-wide">
        <button
          type="button"
          onClick={() => void togglePlay()}
          aria-label={isPlaying ? '暂停背景配乐' : '播放背景配乐'}
          className="flex h-7 w-7 cursor-pointer items-center justify-center text-[#F4F1EA]/80 transition-colors duration-200 hover:text-[#F4F1EA]"
        >
          {isPlaying ? (
            <Pause className="h-3.5 w-3.5 stroke-[1.4]" />
          ) : (
            <Play className="h-3.5 w-3.5 translate-x-[0.5px] stroke-[1.4]" />
          )}
        </button>

        {!compact && currentTrack && (
          <button
            type="button"
            onClick={() => setDrawerOpen(!isDrawerOpen)}
            aria-expanded={isDrawerOpen}
            className="group relative flex cursor-pointer items-center gap-2 py-1 text-left text-[#F4F1EA]/75 transition-colors duration-200 hover:text-[#F4F1EA]"
          >
            <span className="max-w-[110px] truncate font-light tracking-[0.06em]">
              {currentTrack.title}
            </span>
            {isDucking && (
              <span className="text-[10px] tracking-widest text-[#C9B38C]/75">避让</span>
            )}
            <span
              className={`absolute inset-x-0 bottom-0 h-px transition-opacity duration-300 ${
                isDrawerOpen
                  ? 'bg-[#C9B38C] opacity-100'
                  : 'bg-[#F4F1EA]/30 opacity-0 group-hover:opacity-60'
              }`}
            />
          </button>
        )}

        {compact && (
          <button
            type="button"
            onClick={() => setDrawerOpen(!isDrawerOpen)}
            aria-label="展开配乐曲目"
            className="cursor-pointer text-[12px] tracking-[0.08em] text-[#8E9099] transition-colors hover:text-[#F4F1EA]"
          >
            {currentTrack?.title}
          </button>
        )}
      </div>

      {/* Frameless translucent track dropdown */}
      <AnimatePresence>
        {isDrawerOpen && (
          <m.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: GALLERY_EASE }}
            className="absolute top-11 right-0 z-50 w-64 rounded-sm bg-[#0E1014]/92 p-5 backdrop-blur-xl"
            style={{
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
            }}
          >
            <div className="mb-3 flex items-center justify-between text-[11px] tracking-[0.18em] text-[#565861]">
              <span>岁时配乐</span>
              <span className="tabular-nums">{tracks.length} 首</span>
            </div>

            <ul className="space-y-1">
              {tracks.map((track) => {
                const active = track.id === currentTrackId
                return (
                  <li key={track.id}>
                    <button
                      type="button"
                      onClick={() => void playTrack(track.id, true)}
                      className="group flex w-full cursor-pointer items-baseline justify-between py-2 text-left transition-colors"
                    >
                      <div className="min-w-0 pr-3">
                        <div
                          className={`relative inline-block truncate text-[13px] tracking-[0.06em] transition-colors ${
                            active
                              ? 'text-[#F4F1EA]'
                              : 'text-[#8E9099] group-hover:text-[#F4F1EA]'
                          }`}
                        >
                          {track.title}
                          {active && (
                            <span className="absolute right-0 -bottom-0.5 left-0 h-px bg-[#C9B38C]" />
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-[#565861]">
                          {track.artist}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] text-[#565861] tabular-nums">
                        {formatDuration(track.duration)}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>

            <AudioScrubber />

            {/* Minimal hairline volume slider */}
            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setVolume(volume > 0 ? 0 : 0.65)}
                aria-label={volume > 0 ? '静音' : '恢复音量'}
                className="cursor-pointer text-[#8E9099] transition-colors hover:text-[#F4F1EA]"
              >
                {volume === 0 ? (
                  <VolumeX className="h-3.5 w-3.5 stroke-[1.4]" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 stroke-[1.4]" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="音量调节"
                className="gallery-slider flex-1"
              />
              <span className="w-7 text-right text-[11px] text-[#565861] tabular-nums">
                {Math.round(volume * 100)}
              </span>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
