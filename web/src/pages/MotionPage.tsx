import { useEffect, useMemo, useRef, useState } from 'react'
import { m } from 'motion/react'
import { Link } from 'react-router-dom'
import { GalleryImage } from '@/components/common/GalleryImage'
import { MOCK_MOTION_ITEMS } from '@/mock/data'
import { useArchiveStore } from '@/stores/useArchiveStore'
import type { MediaItem } from '@/types/archive'
import { formatDuration, formatFullDate, GALLERY_EASE } from '@/utils/format'

const MOTION_TABS = [
  { key: 'all', label: '全部' },
  { key: 'gif_video', label: '动图' },
  { key: 'video', label: '短视频' },
] as const

type MotionFilter = (typeof MOTION_TABS)[number]['key']

/**
 * Silent looping GIF-video card using IntersectionObserver to auto-pause when scrolled offscreen.
 */
function AutoPauseGifCard({ item, index }: { item: MediaItem; index: number }) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const wrapperRef = useRef<HTMLElement | null>(null)
  const openCinemaVideo = useArchiveStore((s) => s.openCinemaVideo)

  useEffect(() => {
    const el = wrapperRef.current
    const vid = videoRef.current
    if (!el || !vid) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? false
        if (visible) {
          void vid.play().catch(() => {})
        } else {
          vid.pause()
        }
      },
      { threshold: 0.25 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <m.article
      ref={wrapperRef}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.48, delay: Math.min(index * 0.05, 0.24), ease: GALLERY_EASE }}
      className="group"
    >
      <button
        type="button"
        onClick={() => openCinemaVideo(item)}
        className="relative block w-full cursor-pointer overflow-hidden rounded-sm bg-[#101114] text-left"
        style={{ aspectRatio: `${item.width} / ${item.height}` }}
      >
        <video
          ref={videoRef}
          src={item.preview_path}
          poster={item.thumb_path}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
        />
        <span
          className="pointer-events-none absolute right-3.5 bottom-3 text-[10px] tracking-[0.2em] text-[#F4F1EA]/75"
          style={{ textShadow: '0 1px 10px rgba(0,0,0,0.9)' }}
        >
          循环动影
        </span>
      </button>

      <h2 className="mt-3.5 font-serif text-[16px] font-light tracking-[0.1em] text-[#F4F1EA]/92">
        {item.title}
      </h2>
      <p className="mt-1 text-[12px] tracking-[0.08em] text-[#8E9099] tabular-nums">
        {formatFullDate(item.taken_at)} · {item.album_title} · 无声循环
      </p>
    </m.article>
  )
}

/**
 * Short video poster card: strictly renders WebP poster + hollow triangle + bare duration.
 * Never preloads video stream in grid view.
 */
function ShortVideoCard({ item, index }: { item: MediaItem; index: number }) {
  const openCinemaVideo = useArchiveStore((s) => s.openCinemaVideo)

  return (
    <m.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.48, delay: Math.min(index * 0.05, 0.24), ease: GALLERY_EASE }}
      className="group"
    >
      <button
        type="button"
        onClick={() => openCinemaVideo(item)}
        aria-label={`点播短视频：${item.title}`}
        className="relative block w-full cursor-pointer overflow-hidden rounded-sm text-left"
      >
        <GalleryImage
          src={item.thumb_path}
          alt={item.title}
          width={item.width}
          height={item.height}
          thumbhash={item.thumbhash}
          imgClassName="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.025]"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#0B0C0E]/20 transition-colors duration-500 group-hover:bg-[#0B0C0E]/8"
        />

        {/* Thin hollow white play triangle outline (strictly zero heavy circular backdrop) */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <svg
            viewBox="0 0 36 42"
            fill="none"
            className="h-9 w-8 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110"
          >
            <polygon
              points="3,2.5 33,21 3,39.5"
              stroke="#F4F1EA"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Bare tiny duration in bottom-right corner */}
        <span
          className="pointer-events-none absolute right-3.5 bottom-3 text-[11px] tracking-[0.14em] text-[#F4F1EA]/88 tabular-nums"
          style={{ textShadow: '0 1px 10px rgba(0,0,0,0.92)' }}
        >
          {formatDuration(item.duration)}
        </span>
      </button>

      <h2 className="mt-3.5 font-serif text-[16px] font-light tracking-[0.1em] text-[#F4F1EA]/92 transition-colors group-hover:text-[#F4F1EA]">
        {item.title}
      </h2>
      <p className="mt-1 text-[12px] tracking-[0.08em] text-[#8E9099] tabular-nums">
        {formatFullDate(item.taken_at)} · {item.album_title} · 有声短片
      </p>
    </m.article>
  )
}

export function MotionPage() {
  const setAmbientAccent = useArchiveStore((s) => s.setAmbientAccent)
  const [filter, setFilter] = useState<MotionFilter>('all')

  useEffect(() => {
    setAmbientAccent(null)
  }, [setAmbientAccent])

  const visibleItems = useMemo(() => {
    if (filter === 'all') return MOCK_MOTION_ITEMS
    return MOCK_MOTION_ITEMS.filter((i) => i.media_type === filter)
  }, [filter])

  return (
    <div className="mx-auto max-w-[1440px] px-6 pt-28 md:px-12 md:pt-36">
      <header className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="text-[11px] tracking-[0.26em] text-[#C9B38C]/85">MOTION ARCHIVE</p>
          <h1 className="mt-3 font-serif text-[32px] font-light tracking-[0.18em] text-[#F4F1EA] md:text-[42px]">
            动影集
          </h1>
          <p className="mt-3 max-w-2xl text-[13px] leading-relaxed tracking-[0.08em] text-[#8E9099]">
            动图由后端转码为低流量无声循环 MP4 并随视口自动启停；短视频列表仅载入首帧封面，点播进入纯黑影院并自动柔滑避让全局背景配乐。
          </p>
        </div>

        <Link
          to="/moments"
          className="relative self-start pb-1 text-[13px] tracking-[0.16em] text-[#8E9099] transition-colors hover:text-[#F4F1EA] md:self-end"
        >
          浏览日常留影 →
        </Link>
      </header>

      {/* Pure-text frameless filter bar */}
      <div className="mt-10 flex items-center gap-9 md:mt-12">
        {MOTION_TABS.map((tab) => {
          const active = tab.key === filter
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`relative cursor-pointer pb-2 text-[14px] tracking-[0.16em] transition-colors ${
                active ? 'text-[#F4F1EA]' : 'text-[#8E9099] hover:text-[#F4F1EA]'
              }`}
            >
              {tab.label}
              {active && (
                <m.span
                  layoutId="motion-filter-underline"
                  transition={{ duration: 0.32, ease: GALLERY_EASE }}
                  className="absolute right-0 bottom-0 left-0 h-px bg-[#C9B38C]"
                />
              )}
            </button>
          )
        })}
      </div>

      {/* Motion Grid */}
      <div className="mt-10 grid grid-cols-1 gap-x-7 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
        {visibleItems.map((item, idx) =>
          item.media_type === 'gif_video' ? (
            <AutoPauseGifCard key={item.id} item={item} index={idx} />
          ) : (
            <ShortVideoCard key={item.id} item={item} index={idx} />
          ),
        )}
      </div>
    </div>
  )
}
