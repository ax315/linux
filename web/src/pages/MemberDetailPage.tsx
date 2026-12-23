import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { m } from 'motion/react'
import { Link, useParams } from 'react-router-dom'
import { GalleryImage } from '@/components/common/GalleryImage'
import { ALL_MOCK_MEDIA, getCharacterById, MOCK_CHARACTERS } from '@/mock/data'
import { useArchiveStore } from '@/stores/useArchiveStore'
import type { MediaItem } from '@/types/archive'
import { formatDuration, formatFullDate, GALLERY_EASE } from '@/utils/format'

const MEMBER_TABS = [
  { key: 'all', label: '全部' },
  { key: 'group', label: '大合照' },
  { key: 'card', label: '典藏卡' },
  { key: 'calendar', label: '月历' },
  { key: 'daily', label: '日常' },
] as const

type MemberTab = (typeof MEMBER_TABS)[number]['key']

function classifyMedia(item: MediaItem): Exclude<MemberTab, 'all'> {
  if (item.album_category === '典藏') return 'card'
  if (item.album_category === '月历') return 'calendar'
  if (item.album_category === '日常') return 'daily'
  return 'group'
}

export function MemberDetailPage() {
  const { id } = useParams<{ id: string }>()
  const setAmbientAccent = useArchiveStore((s) => s.setAmbientAccent)
  const openLightbox = useArchiveStore((s) => s.openLightbox)
  const openCinemaVideo = useArchiveStore((s) => s.openCinemaVideo)

  const char = useMemo(
    () => getCharacterById(Number(id)) ?? MOCK_CHARACTERS[0],
    [id],
  )

  const [tabState, setTabState] = useState<{ charId: number; tab: MemberTab }>({
    charId: char.id,
    tab: 'all',
  })
  const tab = tabState.charId === char.id ? tabState.tab : 'all'
  const setTab = (next: MemberTab) => setTabState({ charId: char.id, tab: next })

  // Project this character's exclusive sect color as <= 8% ambient wash
  useEffect(() => {
    setAmbientAccent(char.theme_color)
    return () => setAmbientAccent(null)
  }, [char, setAmbientAccent])

  // Aggregate all appearances across albums, cards, calendar, moments & motion chronologically descending
  const appearances = useMemo(() => {
    return ALL_MOCK_MEDIA.filter((item) => {
      if (item.extra_meta.card_character_id === char.id) return true
      if (item.character_ids?.includes(char.id)) return true
      if (item.pins?.some((p) => p.character_id === char.id)) return true
      return false
    }).sort((a, b) => b.taken_at.localeCompare(a.taken_at))
  }, [char.id])

  const festivalCount = useMemo(() => {
    const slugs = new Set<string>()
    for (const item of appearances) {
      if (classifyMedia(item) === 'group') slugs.add(item.album_slug)
    }
    return slugs.size
  }, [appearances])

  const filteredItems = useMemo(() => {
    if (tab === 'all') return appearances
    return appearances.filter((item) => classifyMedia(item) === tab)
  }, [appearances, tab])

  const imageOnlyItems = useMemo(
    () => filteredItems.filter((i) => i.media_type === 'image'),
    [filteredItems],
  )

  return (
    <div className="mx-auto max-w-[1440px] px-6 pt-24 md:px-12 md:pt-32">
      <Link
        to="/members"
        className="inline-flex items-center gap-2 text-[12px] tracking-[0.16em] text-[#8E9099] transition-colors hover:text-[#F4F1EA]"
      >
        <ArrowLeft className="h-3.5 w-3.5 stroke-[1.4]" />
        <span>返回结义成员</span>
      </Link>

      {/* Profile Header bathed in <= 8% sect-color ambient wash */}
      <header className="mt-10 flex flex-col gap-7 sm:flex-row sm:items-end">
        <div className="w-28 shrink-0 overflow-hidden rounded-sm sm:w-36">
          <GalleryImage
            src={char.avatar_path}
            alt={char.name}
            width={1}
            height={1}
            thumbhash={char.avatar_thumbhash}
            priority
          />
        </div>

        <div className="flex items-start gap-4">
          <span
            className="mt-1.5 h-16 w-[2px] shrink-0 rounded-full"
            style={{ backgroundColor: char.theme_color }}
          />
          <div>
            <div className="flex flex-wrap items-baseline gap-3.5">
              <h1 className="font-serif text-[32px] font-light tracking-[0.16em] text-[#F4F1EA] md:text-[42px]">
                {char.name}
              </h1>
              <span
                className="text-[13px] tracking-[0.2em]"
                style={{ color: char.theme_color }}
              >
                {char.class_name}
              </span>
            </div>
            <p className="mt-2 font-serif text-[14px] font-light tracking-[0.08em] text-[#F4F1EA]/75">
              {char.signature_line}
            </p>
            <p className="mt-2.5 text-[12px] tracking-[0.14em] text-[#8E9099] tabular-nums">
              参与 {festivalCount} 个节日 · 历年出镜 {appearances.length} 次
            </p>
          </div>
        </div>
      </header>

      {/* Pure-text Category Filter */}
      <div className="no-scrollbar mt-12 flex items-center gap-8 overflow-x-auto pb-2 md:mt-16 md:gap-10">
        {MEMBER_TABS.map((t) => {
          const active = t.key === tab
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`relative shrink-0 cursor-pointer pb-2 text-[14px] tracking-[0.16em] transition-colors ${
                active ? 'text-[#F4F1EA]' : 'text-[#8E9099] hover:text-[#F4F1EA]'
              }`}
            >
              {t.label}
              {active && (
                <m.span
                  layoutId="member-filter-underline"
                  transition={{ duration: 0.32, ease: GALLERY_EASE }}
                  className="absolute right-0 bottom-0 left-0 h-px bg-[#C9B38C]"
                />
              )}
            </button>
          )
        })}
      </div>

      {/* Cross-album Chronological Appearances Grid */}
      {filteredItems.length === 0 ? (
        <p className="py-24 text-center text-[13px] tracking-[0.14em] text-[#565861]">
          该分类下暂无归档留影
        </p>
      ) : (
        <div className="mt-10 columns-1 gap-6 space-y-8 sm:columns-2 lg:columns-3 lg:gap-8">
          {filteredItems.map((item, idx) => {
            const isVideo = item.media_type === 'video' || item.media_type === 'gif_video'
            return (
              <m.figure
                key={`${item.id}-${tab}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.45,
                  delay: Math.min(idx * 0.03, 0.24),
                  ease: GALLERY_EASE,
                }}
                className="group break-inside-avoid cursor-pointer"
                onClick={() => {
                  if (isVideo) {
                    openCinemaVideo(item)
                  } else {
                    const pos = imageOnlyItems.findIndex((x) => x.id === item.id)
                    openLightbox(imageOnlyItems, Math.max(0, pos))
                  }
                }}
              >
                <div className="relative overflow-hidden rounded-sm">
                  <GalleryImage
                    src={item.thumb_path}
                    alt={item.title}
                    width={item.width}
                    height={item.height}
                    thumbhash={item.thumbhash}
                    imgClassName="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
                  />

                  {isVideo && (
                    <>
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <svg viewBox="0 0 36 42" fill="none" className="h-8 w-7">
                          <polygon
                            points="3,2.5 33,21 3,39.5"
                            stroke="#F4F1EA"
                            strokeWidth="1.25"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                      <span
                        className="pointer-events-none absolute right-3 bottom-2.5 text-[11px] tracking-[0.12em] text-[#F4F1EA]/85 tabular-nums"
                        style={{ textShadow: '0 1px 10px rgba(0,0,0,0.9)' }}
                      >
                        {formatDuration(item.duration)}
                      </span>
                    </>
                  )}
                </div>

                <figcaption className="mt-3 flex items-baseline justify-between gap-4">
                  <span className="truncate font-serif text-[14px] font-light tracking-[0.08em] text-[#F4F1EA]/90 transition-colors group-hover:text-[#F4F1EA]">
                    {item.title}
                  </span>
                  <span className="shrink-0 text-[11px] tracking-[0.1em] text-[#565861] tabular-nums">
                    {formatFullDate(item.taken_at)} · {item.album_category}
                  </span>
                </figcaption>
              </m.figure>
            )
          })}
        </div>
      )}
    </div>
  )
}
