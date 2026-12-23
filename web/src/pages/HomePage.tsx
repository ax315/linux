import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { m } from 'motion/react'
import { Link } from 'react-router-dom'
import { GalleryImage } from '@/components/common/GalleryImage'
import { BeforeAfterCompare } from '@/components/gallery/BeforeAfterCompare'
import { CharacterPinsOverlay } from '@/components/gallery/CharacterPinsOverlay'
import {
  MOCK_ALBUM_MEDIA,
  MOCK_ALBUMS,
  MOCK_CALENDAR_ITEMS,
  MOCK_CARDS,
  MOCK_MOTION_ITEMS,
  MOCK_SETTINGS,
} from '@/mock/data'
import { useArchiveStore } from '@/stores/useArchiveStore'
import {
  findOnThisDayAlbum,
  formatDuration,
  formatMediaStats,
  formatYearMonth,
  GALLERY_EASE,
} from '@/utils/format'

/**
 * Computes the exact rendered pixel box of an object-cover image inside its container
 * so character pin percentages align pixel-accurately across every screen ratio.
 */
function useCoverImageBounds(
  containerRef: React.RefObject<HTMLDivElement | null>,
  imgW: number,
  imgH: number,
  posX = 0.5,
  posY = 0.38,
) {
  const [box, setBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el || !imgW || !imgH) return

    const compute = () => {
      const cw = el.clientWidth
      const ch = el.clientHeight
      if (!cw || !ch) return
      const scale = Math.max(cw / imgW, ch / imgH)
      const rw = imgW * scale
      const rh = imgH * scale
      const left = (cw - rw) * posX
      const top = (ch - rh) * posY
      setBox({ left, top, width: rw, height: rh })
    }

    compute()
    const ro = new ResizeObserver(compute)
    ro.observe(el)
    return () => ro.disconnect()
  }, [containerRef, imgW, imgH, posX, posY])

  return box
}

export function HomePage() {
  const setAmbientAccent = useArchiveStore((s) => s.setAmbientAccent)
  const openCinemaVideo = useArchiveStore((s) => s.openCinemaVideo)

  const [activeCategory, setActiveCategory] = useState<string>('全部')
  const [heroMode, setHeroMode] = useState<'default' | 'compare' | 'pins'>('default')
  const heroStageRef = useRef<HTMLDivElement | null>(null)

  const featuredAlbum = useMemo(
    () => MOCK_ALBUMS.find((a) => a.is_featured) ?? MOCK_ALBUMS[0],
    [],
  )
  const heroMedia = useMemo(
    () => MOCK_ALBUM_MEDIA.find((m) => m.id === featuredAlbum?.cover_id) ?? MOCK_ALBUM_MEDIA[0],
    [featuredAlbum],
  )

  const coverBox = useCoverImageBounds(
    heroStageRef,
    heroMedia.width,
    heroMedia.height,
    0.5,
    0.34,
  )

  // Clear album-specific ambient wash on overview (keeps pure charcoal #0B0C0E)
  useEffect(() => {
    setAmbientAccent(null)
  }, [setAmbientAccent])

  const onThisDayAlbum = useMemo(() => findOnThisDayAlbum(MOCK_ALBUMS), [])

  const filteredAlbums = useMemo(() => {
    if (activeCategory === '全部') return MOCK_ALBUMS
    return MOCK_ALBUMS.filter((a) => a.category === activeCategory)
  }, [activeCategory])

  // Featured Trio for「珍藏」asymmetric section
  const featuredCard = MOCK_CARDS[0]
  const featuredCalendar =
    MOCK_CALENDAR_ITEMS.find(
      (c) => c.extra_meta.calendar_year === 2026 && c.extra_meta.calendar_month === 12,
    ) ?? MOCK_CALENDAR_ITEMS[MOCK_CALENDAR_ITEMS.length - 1]
  const featuredVideo =
    MOCK_MOTION_ITEMS.find((v) => v.media_type === 'video') ?? MOCK_MOTION_ITEMS[0]

  const hasBeforeImage = Boolean(heroMedia.extra_meta.before_path)
  const hasPins = Boolean(heroMedia.pins && heroMedia.pins.length > 0)

  return (
    <div className="w-full">
      {/* ===================================================================
          SECTION 1: Full-Bleed Seamless Dissolve Hero (Anti-face-obscuring)
      =================================================================== */}
      <section className="relative w-full">
        <div
          ref={heroStageRef}
          className="relative h-[82svh] min-h-[540px] max-h-[900px] w-full overflow-hidden bg-[#0B0C0E]"
        >
          {/* Layer A: Standard image or live Before/After Split Comparison */}
          {heroMode === 'compare' && hasBeforeImage ? (
            <BeforeAfterCompare
              afterSrc={heroMedia.preview_path}
              beforeSrc={heroMedia.extra_meta.before_path!}
              afterThumbhash={heroMedia.thumbhash}
              alt={heroMedia.title}
              fill
              objectPosition="50% 34%"
              labelPlacement="top"
            />
          ) : (
            <GalleryImage
              src={heroMedia.preview_path}
              alt={heroMedia.title}
              width={heroMedia.width}
              height={heroMedia.height}
              thumbhash={heroMedia.thumbhash}
              fill
              priority
              objectPosition="50% 34%"
            />
          )}

          {/* Layer B: Pixel-aligned Character Pins when toggled on Hero */}
          {heroMode === 'pins' && hasPins && coverBox && (
            <div
              className="pointer-events-none absolute z-20"
              style={{
                left: coverBox.left,
                top: coverBox.top,
                width: coverBox.width,
                height: coverBox.height,
              }}
            >
              <CharacterPinsOverlay pins={heroMedia.pins!} visible />
            </div>
          )}

          {/* Top gentle vignette to support transparent floating nav */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-36"
            style={{
              background:
                'linear-gradient(to bottom, rgba(11,12,14,0.58) 0%, rgba(11,12,14,0.16) 55%, transparent 100%)',
            }}
          />

          {/* Bottom seamless multi-stop feather strictly kept in bottom ~22% so kneeling faces stay 100% unobstructed */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[32%]"
            style={{
              background:
                'linear-gradient(to top, #0B0C0E 0%, rgba(11,12,14,0.92) 26%, rgba(11,12,14,0.52) 56%, rgba(11,12,14,0.14) 80%, transparent 100%)',
            }}
          />

          {/* Bottom Dissolve Editorial Overlay (Left: Serif Title + Micro-sub | Right: 2 Frameless Micro-actions) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30">
            <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-5 px-6 pb-8 sm:flex-row sm:items-end md:px-12 md:pb-11">
              {/* Left */}
              <m.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: GALLERY_EASE }}
                className="pointer-events-auto"
              >
                <Link to={`/albums/${featuredAlbum.slug}`} className="group block">
                  <h1 className="font-serif text-[32px] font-light tracking-[0.16em] text-[#F4F1EA] transition-opacity duration-300 group-hover:opacity-90 sm:text-[42px] md:text-[52px]">
                    四季 · 岁时
                  </h1>
                  <p className="mt-2 text-[12px] tracking-[0.16em] text-[#8E9099] tabular-nums md:text-[13px]">
                    {featuredAlbum.member_count} 位成员 · 2026 岁末珍藏 · {featuredAlbum.title}
                  </p>
                </Link>
              </m.div>

              {/* Right: ONLY two frameless pure-text micro-actions with faint underline hint */}
              <m.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.08, ease: GALLERY_EASE }}
                className="pointer-events-auto flex items-center gap-8 text-[13px] tracking-[0.16em]"
              >
                {hasBeforeImage && (
                  <button
                    type="button"
                    onClick={() =>
                      setHeroMode((prev) => (prev === 'compare' ? 'default' : 'compare'))
                    }
                    className={`relative cursor-pointer pb-1.5 transition-colors duration-200 ${
                      heroMode === 'compare'
                        ? 'text-[#F4F1EA]'
                        : 'text-[#F4F1EA]/75 hover:text-[#F4F1EA]'
                    }`}
                  >
                    底片对比
                    <span
                      className={`absolute right-0 bottom-0 left-0 h-px transition-all duration-300 ${
                        heroMode === 'compare'
                          ? 'bg-[#C9B38C] opacity-100'
                          : 'bg-[#F4F1EA]/28 opacity-75'
                      }`}
                    />
                  </button>
                )}

                {hasPins && (
                  <button
                    type="button"
                    onClick={() =>
                      setHeroMode((prev) => (prev === 'pins' ? 'default' : 'pins'))
                    }
                    className={`relative cursor-pointer pb-1.5 transition-colors duration-200 ${
                      heroMode === 'pins'
                        ? 'text-[#F4F1EA]'
                        : 'text-[#F4F1EA]/75 hover:text-[#F4F1EA]'
                    }`}
                  >
                    人物标点
                    <span
                      className={`absolute right-0 bottom-0 left-0 h-px transition-all duration-300 ${
                        heroMode === 'pins'
                          ? 'bg-[#C9B38C] opacity-100'
                          : 'bg-[#F4F1EA]/28 opacity-75'
                      }`}
                    />
                  </button>
                )}
              </m.div>
            </div>
          </div>
        </div>

        {/* "那年今日" whisper micro-echo (only rendered when prior-year +/-3d archive exists; zero banner box) */}
        {onThisDayAlbum && (
          <div className="mx-auto max-w-[1440px] px-6 pt-5 md:px-12 md:pt-7">
            <Link
              to={`/albums/${onThisDayAlbum.slug}`}
              className="group inline-flex items-center gap-2 text-[12px] tracking-[0.16em] text-[#8E9099]/80 transition-colors duration-300 hover:text-[#C9B38C] tabular-nums"
            >
              <span className="text-[#565861]">那年今日</span>
              <span className="text-[#565861]">·</span>
              <span>
                {formatYearMonth(onThisDayAlbum.taken_at)} {onThisDayAlbum.title}
              </span>
              <ArrowRight className="h-3 w-3 stroke-[1.4] transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        )}
      </section>

      {/* ===================================================================
          SECTION 2: Pure-Text Frameless Festival Filter + 4-Col Album Flow
      =================================================================== */}
      <section className="mx-auto mt-14 max-w-[1440px] px-6 md:mt-20 md:px-12">
        {/* Frameless pure-text category tabs with gliding layoutId champagne hairline */}
        <div
          role="tablist"
          aria-label="节日合集筛选"
          className="no-scrollbar flex items-center gap-7 overflow-x-auto pb-2 md:gap-10"
        >
          {MOCK_SETTINGS.categories.map((cat) => {
            const active = cat === activeCategory
            return (
              <button
                key={cat}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`relative shrink-0 cursor-pointer pb-2 text-[14px] tracking-[0.16em] transition-colors duration-200 ${
                  active ? 'text-[#F4F1EA]' : 'text-[#8E9099] hover:text-[#F4F1EA]'
                }`}
              >
                {cat}
                {active && (
                  <m.span
                    layoutId="home-category-underline"
                    transition={{ duration: 0.34, ease: GALLERY_EASE }}
                    className="absolute right-0 bottom-0 left-0 h-px bg-[#C9B38C]"
                  />
                )}
              </button>
            )
          })}
        </div>

        {/* 4-column borderless equal-height cover exhibition (zero card container boxes) */}
        <div className="mt-9 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4 lg:gap-x-7 lg:gap-y-12">
          {filteredAlbums.map((album, idx) => (
            <m.article
              key={album.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: Math.min(idx * 0.04, 0.24), ease: GALLERY_EASE }}
            >
              <Link
                to={album.layout_mode === 'masonry' ? '/moments' : `/albums/${album.slug}`}
                className="group block"
              >
                <div className="overflow-hidden rounded-sm">
                  <GalleryImage
                    src={album.cover_path}
                    alt={album.title}
                    width={16}
                    height={10}
                    thumbhash={album.cover_thumbhash}
                    imgClassName="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.025]"
                  />
                </div>
                {/* Naked 2-line minimal typography directly on obsidian canvas */}
                <h2 className="mt-3.5 font-serif text-[15px] font-light tracking-[0.1em] text-[#F4F1EA]/92 transition-colors duration-200 group-hover:text-[#F4F1EA] md:text-[16px]">
                  {album.title}
                </h2>
                <p className="mt-1 text-[12px] tracking-[0.08em] text-[#8E9099] tabular-nums">
                  {formatYearMonth(album.taken_at)} ·{' '}
                  {formatMediaStats(album.image_count, album.video_count)}
                </p>
              </Link>
            </m.article>
          ))}
        </div>
      </section>

      {/* ===================================================================
          SECTION 3: 「珍藏」Asymmetric Seamless Curated Showcase
      =================================================================== */}
      <section className="mx-auto mt-24 max-w-[1440px] px-6 md:mt-32 md:px-12">
        <div className="mb-9 flex items-baseline justify-between">
          <h2 className="font-serif text-[20px] font-light tracking-[0.26em] text-[#F4F1EA]/88">
            珍藏
          </h2>
          <Link
            to="/cards"
            className="text-[12px] tracking-[0.14em] text-[#565861] transition-colors hover:text-[#C9B38C]"
          >
            浏览全部展陈 →
          </Link>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-7 md:grid-cols-12 md:gap-8">
          {/* 1. Left: Latest vertical collector card ("典藏") */}
          <Link
            to="/cards"
            className="group relative block overflow-hidden rounded-sm md:col-span-3"
          >
            <GalleryImage
              src={featuredCard.preview_path}
              alt={featuredCard.title}
              width={2}
              height={3}
              thumbhash={featuredCard.thumbhash}
              imgClassName="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5"
              style={{
                background:
                  'linear-gradient(to top, rgba(11,12,14,0.88) 0%, rgba(11,12,14,0.32) 55%, transparent 100%)',
              }}
            />
            <div className="absolute inset-x-5 bottom-5 flex items-end justify-between">
              <div>
                <p className="font-serif text-[20px] font-light tracking-[0.22em] text-[#F4F1EA]">
                  典藏
                </p>
                <p className="mt-1 text-[11px] tracking-[0.12em] text-[#8E9099]">
                  {featuredCard.title} · 单人卡册
                </p>
              </div>
              <ArrowRight className="h-3.5 w-3.5 stroke-[1.3] text-[#8E9099] transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[#F4F1EA]" />
            </div>
          </Link>

          {/* 2. Center: Current month calendar plate (Oversized ultra-light serif 12 & 拾贰月) */}
          <Link
            to="/calendar"
            className="group relative block overflow-hidden rounded-sm md:col-span-5"
          >
            <div className="h-full min-h-[280px]">
              <GalleryImage
                src={featuredCalendar.preview_path}
                alt={featuredCalendar.title}
                width={featuredCalendar.width}
                height={featuredCalendar.height}
                thumbhash={featuredCalendar.thumbhash}
                fill
                imgClassName="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
              />
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(100deg, rgba(11,12,14,0.78) 0%, rgba(11,12,14,0.28) 46%, rgba(11,12,14,0.18) 100%)',
              }}
            />
            <div className="absolute inset-y-0 left-6 flex flex-col justify-between py-6 md:left-8 md:py-8">
              <p className="text-[11px] tracking-[0.22em] text-[#C9B38C]/85">光阴有色 · 月历</p>
              <div>
                <div className="font-serif text-[72px] leading-none font-light tracking-[-0.04em] text-[#F4F1EA]/95 tabular-nums md:text-[92px]">
                  12
                </div>
                <p className="mt-2 font-serif text-[16px] font-light tracking-[0.28em] text-[#F4F1EA]/85">
                  拾贰月
                </p>
                <p className="mt-1 text-[12px] tracking-[0.1em] text-[#8E9099]">
                  {featuredCalendar.extra_meta.lunar_label} · {featuredCalendar.title}
                </p>
              </div>
            </div>
          </Link>

          {/* 3. Right: Latest short video cover (ONLY thin hollow white triangle + bare 00:12) */}
          <div className="flex flex-col justify-between md:col-span-4">
            <button
              type="button"
              onClick={() => openCinemaVideo(featuredVideo)}
              aria-label={`播放短视频：${featuredVideo.title}`}
              className="group relative block h-full min-h-[260px] w-full cursor-pointer overflow-hidden rounded-sm text-left"
            >
              <GalleryImage
                src={featuredVideo.thumb_path}
                alt={featuredVideo.title}
                width={featuredVideo.width}
                height={featuredVideo.height}
                thumbhash={featuredVideo.thumbhash}
                fill
                imgClassName="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[#0B0C0E]/24 transition-colors duration-500 group-hover:bg-[#0B0C0E]/12"
              />

              {/* Razor-thin hollow white play triangle outline ONLY (strictly zero circular button disc) */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <svg
                  viewBox="0 0 36 42"
                  fill="none"
                  className="h-10 w-9 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110"
                >
                  <polygon
                    points="3,2.5 33,21 3,39.5"
                    stroke="#F4F1EA"
                    strokeWidth="1.25"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              {/* Bare tiny duration at bottom-right + quiet title at bottom-left */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
                style={{
                  background:
                    'linear-gradient(to top, rgba(11,12,14,0.86) 0%, transparent 100%)',
                }}
              />
              <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] tracking-[0.2em] text-[#8E9099]">动影 · 短片</p>
                  <p className="mt-1 font-serif text-[15px] font-light tracking-[0.1em] text-[#F4F1EA]">
                    {featuredVideo.title}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] tracking-[0.14em] text-[#F4F1EA]/85 tabular-nums">
                  {formatDuration(featuredVideo.duration)}
                </span>
              </div>
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
