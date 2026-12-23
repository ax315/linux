import { useEffect, useRef, useState } from 'react'
import { Download, Maximize2, Pause, Play, Volume2, VolumeX, X } from 'lucide-react'
import { AnimatePresence, m } from 'motion/react'
import { useArchiveStore } from '@/stores/useArchiveStore'
import { useAudioStore } from '@/stores/useAudioStore'
import type { MediaItem } from '@/types/archive'
import { formatDuration, formatFullDate, GALLERY_EASE, triggerFileDownload } from '@/utils/format'

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5] as const

function CinemaVideoStage({
  video,
  onClose,
}: {
  video: MediaItem
  onClose: () => void
}) {
  const duckForVideo = useAudioStore((s) => s.duckForVideo)
  const restoreAfterVideo = useAudioStore((s) => s.restoreAfterVideo)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const [playing, setPlaying] = useState(true)
  const [muted, setMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(video.duration || 0)
  const [rateIndex, setRateIndex] = useState(1)

  // Trigger 400ms global BGM ducking whenever a video with has_audio = true mounts
  useEffect(() => {
    if (video.has_audio) {
      void duckForVideo()
    }

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      } else if (e.key === ' ') {
        e.preventDefault()
        const v = videoRef.current
        if (!v) return
        if (v.paused) {
          void v.play()
        } else {
          v.pause()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
      if (video.has_audio) {
        void restoreAfterVideo()
      }
    }
  }, [video.has_audio, onClose, duckForVideo, restoreAfterVideo])

  const togglePlay = () => {
    const v = videoRef.current
    if (!v) return
    if (v.paused) {
      void v.play()
    } else {
      v.pause()
    }
  }

  const cycleRate = () => {
    const nextIdx = (rateIndex + 1) % PLAYBACK_RATES.length
    setRateIndex(nextIdx)
    if (videoRef.current) {
      videoRef.current.playbackRate = PLAYBACK_RATES[nextIdx]
    }
  }

  const toggleFullscreen = async () => {
    const el = stageRef.current
    if (!el) return
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch {
      // Ignore fullscreen denial
    }
  }

  return (
    <m.div
      ref={stageRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease: GALLERY_EASE }}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#050608]/98 px-6 py-6 backdrop-blur-md md:px-14 md:py-9"
      onClick={onClose}
    >
      {/* Top bar */}
      <div
        className="flex items-start justify-between gap-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <h2 className="font-serif text-[18px] font-light tracking-[0.12em] text-[#F4F1EA] md:text-[21px]">
            {video.title}
          </h2>
          <p className="mt-1 text-[12px] tracking-[0.1em] text-[#8E9099] tabular-nums">
            {formatFullDate(video.taken_at)} · {video.album_title}
            {video.has_audio ? ' · 已自动避让背景配乐' : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭影院播放"
          className="flex h-9 w-9 cursor-pointer items-center justify-center text-[#8E9099] transition-colors hover:text-[#F4F1EA]"
        >
          <X className="h-5 w-5 stroke-[1.3]" />
        </button>
      </div>

      {/* Center Cinema Viewport */}
      <div
        className="relative mx-auto flex min-h-0 w-full max-w-5xl flex-1 items-center justify-center py-6"
        onClick={(e) => e.stopPropagation()}
      >
        <video
          ref={videoRef}
          src={video.preview_path}
          poster={video.thumb_path}
          autoPlay
          playsInline
          muted={muted}
          onClick={togglePlay}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || video.duration)}
          className="max-h-full max-w-full cursor-pointer rounded-sm object-contain"
          style={{ boxShadow: '0 32px 90px rgba(0, 0, 0, 0.85)' }}
        />
      </div>

      {/* Minimal Bottom Hairline Controls */}
      <div
        className="mx-auto w-full max-w-5xl space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.05}
          value={Math.min(currentTime, duration || 1)}
          onChange={(e) => {
            const next = Number(e.target.value)
            setCurrentTime(next)
            if (videoRef.current) videoRef.current.currentTime = next
          }}
          aria-label="视频进度"
          className="gallery-slider block w-full"
        />

        <div className="flex flex-wrap items-center justify-between gap-4 text-[12px] tracking-[0.12em] text-[#8E9099]">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={togglePlay}
              className="flex cursor-pointer items-center gap-2 text-[#F4F1EA] transition-opacity hover:opacity-80"
            >
              {playing ? (
                <Pause className="h-4 w-4 stroke-[1.4]" />
              ) : (
                <Play className="h-4 w-4 stroke-[1.4]" />
              )}
              <span>{playing ? '暂停' : '播放'}</span>
            </button>

            <span className="tabular-nums text-[#8E9099]">
              {formatDuration(currentTime)} / {formatDuration(duration)}
            </span>

            <button
              type="button"
              onClick={() => setMuted((v) => !v)}
              className="cursor-pointer transition-colors hover:text-[#F4F1EA]"
              aria-label={muted ? '取消静音' : '静音'}
            >
              {muted ? (
                <VolumeX className="h-4 w-4 stroke-[1.4]" />
              ) : (
                <Volume2 className="h-4 w-4 stroke-[1.4]" />
              )}
            </button>
          </div>

          <div className="flex items-center gap-7">
            <button
              type="button"
              onClick={cycleRate}
              className="cursor-pointer tabular-nums transition-colors hover:text-[#F4F1EA]"
            >
              {PLAYBACK_RATES[rateIndex]}x
            </button>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="flex cursor-pointer items-center gap-1.5 transition-colors hover:text-[#F4F1EA]"
            >
              <Maximize2 className="h-3.5 w-3.5 stroke-[1.4]" />
              <span>全屏</span>
            </button>
            <button
              type="button"
              onClick={() =>
                triggerFileDownload(
                  video.orig_path,
                  `${video.title.replace(/\s+/g, '_')}.mp4`,
                )
              }
              className="flex cursor-pointer items-center gap-1.5 transition-colors hover:text-[#C9B38C]"
            >
              <Download className="h-3.5 w-3.5 stroke-[1.4]" />
              <span>下载原视频</span>
            </button>
          </div>
        </div>
      </div>
    </m.div>
  )
}

export function CinemaVideoModal() {
  const activeVideo = useArchiveStore((s) => s.activeVideo)
  const closeCinemaVideo = useArchiveStore((s) => s.closeCinemaVideo)

  return (
    <AnimatePresence>
      {activeVideo && (
        <CinemaVideoStage key={activeVideo.id} video={activeVideo} onClose={closeCinemaVideo} />
      )}
    </AnimatePresence>
  )
}
