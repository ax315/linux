import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Download, Expand } from 'lucide-react'
import { AnimatePresence, m } from 'motion/react'
import { GalleryImage } from '@/components/common/GalleryImage'
import { MOCK_CALENDAR_ITEMS } from '@/mock/data'
import { useArchiveStore } from '@/stores/useArchiveStore'
import { useAudioStore } from '@/stores/useAudioStore'
import { GALLERY_EASE, triggerFileDownload } from '@/utils/format'

export function CalendarPage() {
  const setAmbientAccent = useArchiveStore((s) => s.setAmbientAccent)
  const openLightbox = useArchiveStore((s) => s.openLightbox)
  const switchAlbumBgm = useAudioStore((s) => s.switchAlbumBgm)

  const years = useMemo(() => {
    const set = new Set<number>()
    for (const item of MOCK_CALENDAR_ITEMS) {
      if (item.extra_meta.calendar_year) set.add(item.extra_meta.calendar_year)
    }
    return Array.from(set).sort((a, b) => b - a)
  }, [])

  const [selectedYear, setSelectedYear] = useState<number>(years[0] ?? 2026)

  const yearItems = useMemo(
    () =>
      MOCK_CALENDAR_ITEMS.filter((i) => i.extra_meta.calendar_year === selectedYear).sort(
        (a, b) => (a.extra_meta.calendar_month ?? 0) - (b.extra_meta.calendar_month ?? 0),
      ),
    [selectedYear],
  )

  // Default to December (latest month of current year)
  const [activeIdx, setActiveIdx] = useState<number>(() => Math.max(0, yearItems.length - 1))
  const [direction, setDirection] = useState<number>(1)

  const handleSelectYear = (yr: number) => {
    const nextCount = MOCK_CALENDAR_ITEMS.filter((i) => i.extra_meta.calendar_year === yr).length
    setSelectedYear(yr)
    setActiveIdx(Math.max(0, nextCount - 1))
  }

  const activeItem = yearItems[activeIdx] ?? yearItems[0]

  // Project monthly accent color (<= 8%) & softly crossfade bound BGM
  useEffect(() => {
    if (!activeItem) return
    setAmbientAccent(activeItem.extra_meta.accent_color ?? '#C9B38C')
    if (activeItem.extra_meta.bgm_id) {
      void switchAlbumBgm(activeItem.extra_meta.bgm_id)
    }
    return () => setAmbientAccent(null)
  }, [activeItem, setAmbientAccent, switchAlbumBgm])

  const stepIndex = useCallback(
    (delta: number) => {
      if (yearItems.length <= 1) return
      setDirection(delta >= 0 ? 1 : -1)
      setActiveIdx((prev) => (prev + delta + yearItems.length) % yearItems.length)
    },
    [yearItems.length],
  )

  // Wheel & Keyboard navigation with gentle cooldown
  const wheelLockRef = useRef<number>(0)
  const touchStartYRef = useRef<number | null>(null)
  const touchStartXRef = useRef<number | null>(null)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault()
        stepIndex(1)
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault()
        stepIndex(-1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [stepIndex])

  const handleWheel = (e: React.WheelEvent) => {
    const now = performance.now()
    if (now - wheelLockRef.current < 480) return
    if (Math.abs(e.deltaY) < 18 && Math.abs(e.deltaX) < 18) return
    wheelLockRef.current = now
    const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX
    stepIndex(delta > 0 ? 1 : -1)
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null
    touchStartXRef.current = e.touches[0]?.clientX ?? null
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null || touchStartXRef.current === null) return
    const dy = (e.changedTouches[0]?.clientY ?? 0) - touchStartYRef.current
    const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current
    touchStartYRef.current = null
    touchStartXRef.current = null
    if (Math.max(Math.abs(dy), Math.abs(dx)) < 42) return
    if (Math.abs(dy) >= Math.abs(dx)) {
      stepIndex(dy < 0 ? 1 : -1)
    } else {
      stepIndex(dx < 0 ? 1 : -1)
    }
  }

  if (!activeItem) return null

  const monthNum = String(activeItem.extra_meta.calendar_month ?? activeIdx + 1).padStart(2, '0')

  return (
    <div
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative flex h-dvh w-full flex-col justify-between overflow-hidden px-6 pt-20 pb-20 select-none md:px-12 md:pt-24 md:pb-10"
    >
      {/* Top-left Year Switcher & Subtitle */}
      <div className="relative z-20 mx-auto flex w-full max-w-[1440px] items-baseline justify-between">
        <div className="flex items-baseline gap-7">
          <span className="hidden text-[11px] tracking-[0.26em] text-[#565861] sm:inline">
            光阴有色
          </span>
          <div className="flex items-center gap-6">
            {years.map((yr) => {
              const active = yr === selectedYear
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => handleSelectYear(yr)}
                  className={`relative cursor-pointer pb-1 text-[14px] tracking-[0.16em] tabular-nums transition-colors ${
                    active ? 'text-[#F4F1EA]' : 'text-[#565861] hover:text-[#8E9099]'
                  }`}
                >
                  {yr}
                  {active && (
                    <m.span
                      layoutId="calendar-year-underline"
                      transition={{ duration: 0.3, ease: GALLERY_EASE }}
                      className="absolute right-0 bottom-0 left-0 h-px bg-[#C9B38C]"
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <p className="hidden text-[11px] tracking-[0.18em] text-[#565861] md:block">
          滚轮或方向键翻阅流年
        </p>
      </div>

      {/* Main Single-Page Curatorial Exhibition Plate */}
      <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-[1320px] flex-1 items-center justify-center py-6 pr-6 md:py-8 md:pr-12">
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={activeItem.id}
            initial={{ opacity: 0, y: direction > 0 ? 18 : -18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: direction > 0 ? -18 : 18 }}
            transition={{ duration: 0.52, ease: GALLERY_EASE }}
            className="relative grid w-full max-w-[1180px] grid-cols-1 items-center gap-6 md:grid-cols-12 md:gap-10"
          >
            {/* Oversized ultra-light serif month numeral & poetic column */}
            <div className="order-2 flex flex-col justify-center md:order-1 md:col-span-4">
              <div
                className="font-serif text-[82px] leading-[0.88] font-light tracking-[-0.04em] text-[#F4F1EA]/92 tabular-nums sm:text-[108px] md:text-[138px]"
              >
                {monthNum}
              </div>

              <div className="mt-4 flex items-center gap-3">
                <span
                  className="h-px w-7"
                  style={{ backgroundColor: activeItem.extra_meta.accent_color ?? '#C9B38C' }}
                />
                <span className="font-serif text-[17px] font-light tracking-[0.26em] text-[#F4F1EA]/90">
                  {activeItem.extra_meta.lunar_label}
                </span>
              </div>

              <h1 className="mt-5 font-serif text-[22px] font-light tracking-[0.14em] text-[#F4F1EA] md:text-[26px]">
                {activeItem.title}
              </h1>
              <p className="mt-3 max-w-sm text-[13px] leading-relaxed font-light text-[#8E9099]">
                {activeItem.caption}
              </p>

              {/* Pure-text actions */}
              <div className="mt-7 flex items-center gap-7 text-[12px] tracking-[0.16em]">
                <button
                  type="button"
                  onClick={() =>
                    triggerFileDownload(
                      activeItem.orig_path || activeItem.preview_path,
                      `光阴有色-${selectedYear}-${monthNum}-${activeItem.title}.webp`,
                    )
                  }
                  className="relative inline-flex cursor-pointer items-center gap-1.5 pb-1 text-[#F4F1EA]/85 transition-colors hover:text-[#C9B38C]"
                >
                  <Download className="h-3.5 w-3.5 stroke-[1.4]" />
                  <span>下载原图</span>
                  <span className="absolute right-0 bottom-0 left-0 h-px bg-[#F4F1EA]/25" />
                </button>

                <button
                  type="button"
                  onClick={() => openLightbox(yearItems, activeIdx)}
                  className="inline-flex cursor-pointer items-center gap-1.5 pb-1 text-[#8E9099] transition-colors hover:text-[#F4F1EA]"
                >
                  <Expand className="h-3.5 w-3.5 stroke-[1.4]" />
                  <span>灯箱细赏</span>
                </button>
              </div>
            </div>

            {/* Borderless Monthly Artwork Plate */}
            <div className="order-1 md:order-2 md:col-span-8">
              <div
                onClick={() => openLightbox(yearItems, activeIdx)}
                className="group relative cursor-zoom-in overflow-hidden rounded-sm"
                style={{ boxShadow: '0 32px 84px rgba(0, 0, 0, 0.6)' }}
              >
                <GalleryImage
                  src={activeItem.preview_path}
                  alt={`${activeItem.extra_meta.lunar_label} · ${activeItem.title}`}
                  width={activeItem.width}
                  height={activeItem.height}
                  thumbhash={activeItem.thumbhash}
                  priority
                  imgClassName="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.015]"
                />
              </div>
            </div>
          </m.div>
        </AnimatePresence>
      </div>

      {/* Bottom Whisper Counter */}
      <div className="relative z-20 mx-auto flex w-full max-w-[1440px] items-center justify-between text-[11px] tracking-[0.2em] text-[#565861] tabular-nums">
        <span>
          {String(activeIdx + 1).padStart(2, '0')} / {String(yearItems.length).padStart(2, '0')}
        </span>
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => stepIndex(-1)}
            className="cursor-pointer transition-colors hover:text-[#F4F1EA]"
          >
            上一月
          </button>
          <button
            type="button"
            onClick={() => stepIndex(1)}
            className="cursor-pointer transition-colors hover:text-[#F4F1EA]"
          >
            下一月
          </button>
        </div>
      </div>

      {/* Far-Right Ultra-Slender Vertical Month Ruler */}
      <nav
        aria-label="月份微标尺"
        className="fixed top-1/2 right-4 z-30 flex -translate-y-1/2 flex-col items-end gap-3 md:right-8"
      >
        {yearItems.map((item, idx) => {
          const active = idx === activeIdx
          const label = String(item.extra_meta.calendar_month ?? idx + 1).padStart(2, '0')
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setDirection(idx >= activeIdx ? 1 : -1)
                setActiveIdx(idx)
              }}
              aria-label={`切换到 ${label} 月`}
              className="group flex cursor-pointer items-center gap-2.5 py-0.5 focus:outline-none"
            >
              <span
                className={`hidden text-[10px] tracking-[0.14em] tabular-nums transition-opacity duration-200 md:inline ${
                  active
                    ? 'text-[#C9B38C] opacity-100'
                    : 'text-[#565861] opacity-0 group-hover:opacity-80'
                }`}
              >
                {label}
              </span>
              <span
                className={`block transition-all duration-300 ${
                  active
                    ? 'h-px w-5 bg-[#C9B38C]'
                    : 'h-[3px] w-[3px] rounded-full bg-[#565861] group-hover:bg-[#F4F1EA]/70'
                }`}
              />
            </button>
          )
        })}
      </nav>
    </div>
  )
}
