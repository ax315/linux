import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, Download, RotateCw, Share2, Shuffle, X } from 'lucide-react'
import { AnimatePresence, m } from 'motion/react'
import { Link } from 'react-router-dom'
import { GalleryImage } from '@/components/common/GalleryImage'
import { getCharacterById, MOCK_CARDS } from '@/mock/data'
import { useArchiveStore } from '@/stores/useArchiveStore'
import type { MediaItem } from '@/types/archive'
import { formatFullDate, GALLERY_EASE, triggerFileDownload } from '@/utils/format'
import { exportCollectorPoster } from '@/utils/posterExport'

interface TiltCardProps {
  card: MediaItem
  index: number
  onSelect: (card: MediaItem) => void
}

function TiltCollectorCard({ card, index, onSelect }: TiltCardProps) {
  const char = getCharacterById(card.extra_meta.card_character_id ?? card.character_ids?.[0] ?? 0)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false })

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width
    const y = (e.clientY - rect.top) / rect.height
    setTilt({
      rx: (0.5 - y) * 9,
      ry: (x - 0.5) * 9,
      gx: x * 100,
      gy: y * 100,
      active: true,
    })
  }

  return (
    <m.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.48, delay: Math.min(index * 0.04, 0.28), ease: GALLERY_EASE }}
      className="perspective-1400"
    >
      <button
        type="button"
        onClick={() => onSelect(card)}
        onMouseMove={handleMove}
        onMouseLeave={() => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false })}
        style={{
          transform: tilt.active
            ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) scale(1.015)`
            : 'rotateX(0deg) rotateY(0deg) scale(1)',
          transition: tilt.active
            ? 'transform 110ms ease-out'
            : 'transform 480ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="group relative block w-full cursor-pointer text-left will-change-transform"
      >
        <div className="relative overflow-hidden rounded-sm">
          <GalleryImage
            src={card.preview_path}
            alt={card.title}
            width={2}
            height={3}
            thumbhash={card.thumbhash}
          />
          {/* Subtle restrained diagonal darkroom sheen on hover */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: tilt.active ? 0.24 : 0,
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(244,241,234,0.52) 0%, transparent 58%)`,
            }}
          />
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2">
          <span className="truncate font-serif text-[14px] font-light tracking-[0.1em] text-[#F4F1EA]/90 transition-colors group-hover:text-[#F4F1EA]">
            {card.title}
          </span>
          {char && (
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] tracking-[0.08em] text-[#8E9099]">
              <span
                className="h-2 w-[1.5px] rounded-full"
                style={{ backgroundColor: char.theme_color }}
              />
              {char.name}
            </span>
          )}
        </div>
      </button>
    </m.div>
  )
}

export function CardsPage() {
  const setAmbientAccent = useArchiveStore((s) => s.setAmbientAccent)

  const [selectedCharFilter, setSelectedCharFilter] = useState<number | 'all'>('all')
  const [stageCard, setStageCard] = useState<MediaItem | null>(null)
  const [flipped, setFlipped] = useState(false)
  const [exporting, setExporting] = useState(false)

  // Characters who have cards in this collection
  const filterMembers = useMemo(() => {
    const ids = new Set<number>()
    for (const c of MOCK_CARDS) {
      const cid = c.extra_meta.card_character_id ?? c.character_ids?.[0]
      if (cid) ids.add(cid)
    }
    return Array.from(ids)
      .map((id) => getCharacterById(id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
  }, [])

  const visibleCards = useMemo(() => {
    if (selectedCharFilter === 'all') return MOCK_CARDS
    return MOCK_CARDS.filter(
      (c) => (c.extra_meta.card_character_id ?? c.character_ids?.[0]) === selectedCharFilter,
    )
  }, [selectedCharFilter])

  const stageCharacter = stageCard
    ? getCharacterById(stageCard.extra_meta.card_character_id ?? stageCard.character_ids?.[0] ?? 0)
    : undefined

  useEffect(() => {
    setAmbientAccent(stageCharacter?.theme_color ?? null)
    return () => setAmbientAccent(null)
  }, [stageCharacter, setAmbientAccent])

  useEffect(() => {
    if (!stageCard) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStageCard(null)
        setFlipped(false)
      } else if (e.key === ' ' || e.key === 'Enter') {
        if ((e.target as HTMLElement)?.tagName !== 'BUTTON') {
          e.preventDefault()
          setFlipped((v) => !v)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [stageCard])

  const handleOpenRandom = () => {
    const pool = visibleCards.length > 0 ? visibleCards : MOCK_CARDS
    const pick = pool[Math.floor(Math.random() * pool.length)]
    if (pick) {
      setStageCard(pick)
      setFlipped(false)
    }
  }

  const handleExportPoster = async () => {
    if (!stageCard || exporting) return
    setExporting(true)
    try {
      await exportCollectorPoster(stageCard, stageCharacter)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1440px] px-6 pt-28 md:px-12 md:pt-36">
      {/* Header */}
      <header className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="text-[11px] tracking-[0.26em] text-[#C9B38C]/85">COLLECTOR EDITION</p>
          <h1 className="mt-3 font-serif text-[32px] font-light tracking-[0.18em] text-[#F4F1EA] md:text-[42px]">
            典藏卡册
          </h1>
          <p className="mt-3 text-[13px] tracking-[0.08em] text-[#8E9099]">
            单人竖版精修典藏卡面。点开可于暗调舞台翻转背面查阅穿搭与寄语，或一键合成 9:16 分享海报。
          </p>
        </div>

        {/* Pure-text random flip trigger */}
        <button
          type="button"
          onClick={handleOpenRandom}
          className="group relative inline-flex cursor-pointer items-center gap-2 self-start pb-1.5 text-[13px] tracking-[0.16em] text-[#F4F1EA]/85 transition-colors hover:text-[#C9B38C] md:self-end"
        >
          <Shuffle className="h-3.5 w-3.5 stroke-[1.4]" />
          <span>随机翻一张</span>
          <span className="absolute right-0 bottom-0 left-0 h-px bg-[#C9B38C]/50 transition-colors group-hover:bg-[#C9B38C]" />
        </button>
      </header>

      {/* Pure-text member filter bar */}
      <div className="no-scrollbar mt-10 flex items-center gap-7 overflow-x-auto pb-2 md:mt-12 md:gap-9">
        <button
          type="button"
          onClick={() => setSelectedCharFilter('all')}
          className={`relative shrink-0 cursor-pointer pb-2 text-[13px] tracking-[0.14em] transition-colors ${
            selectedCharFilter === 'all' ? 'text-[#F4F1EA]' : 'text-[#8E9099] hover:text-[#F4F1EA]'
          }`}
        >
          全部成员
          {selectedCharFilter === 'all' && (
            <m.span
              layoutId="cards-member-underline"
              transition={{ duration: 0.32, ease: GALLERY_EASE }}
              className="absolute right-0 bottom-0 left-0 h-px bg-[#C9B38C]"
            />
          )}
        </button>

        {filterMembers.map((char) => {
          const active = selectedCharFilter === char.id
          return (
            <button
              key={char.id}
              type="button"
              onClick={() => setSelectedCharFilter(char.id)}
              className={`relative shrink-0 cursor-pointer pb-2 text-[13px] tracking-[0.12em] transition-colors ${
                active ? 'text-[#F4F1EA]' : 'text-[#8E9099] hover:text-[#F4F1EA]'
              }`}
            >
              {char.name}
              {active && (
                <m.span
                  layoutId="cards-member-underline"
                  transition={{ duration: 0.32, ease: GALLERY_EASE }}
                  className="absolute right-0 bottom-0 left-0 h-px bg-[#C9B38C]"
                />
              )}
            </button>
          )
        })}
      </div>

      {/* Uniform 2:3 Borderless Vertical Collector Grid */}
      <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-7 lg:gap-y-12">
        {visibleCards.map((card, idx) => (
          <TiltCollectorCard
            key={card.id}
            card={card}
            index={idx}
            onSelect={(c) => {
              setStageCard(c)
              setFlipped(false)
            }}
          />
        ))}
      </div>

      {/* Centered Obsidian 3D Flip Stage Modal (portaled to body above fixed header) */}
      {createPortal(
        <AnimatePresence>
          {stageCard && (
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: GALLERY_EASE }}
              onClick={() => {
                setStageCard(null)
                setFlipped(false)
              }}
              className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#07080A]/94 px-6 py-8 backdrop-blur-2xl"
            >
              {/* Close button top right */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setStageCard(null)
                  setFlipped(false)
                }}
                aria-label="关闭卡面舞台"
                className="fixed top-6 right-6 z-[70] flex h-10 w-10 cursor-pointer items-center justify-center text-[#8E9099] transition-colors hover:text-[#F4F1EA] md:top-8 md:right-10"
              >
                <X className="h-5 w-5 stroke-[1.3]" />
              </button>

              {/* 3D Flip Card Stage */}
              <div
                className="perspective-1400 relative w-full max-w-[340px] sm:max-w-[380px]"
                style={{ aspectRatio: '2 / 3' }}
                onClick={(e) => {
                  e.stopPropagation()
                  setFlipped((v) => !v)
                }}
              >
                <m.div
                  animate={{ rotateY: flipped ? 180 : 0 }}
                  transition={{ duration: 0.72, ease: GALLERY_EASE }}
                  className="preserve-3d relative h-full w-full cursor-pointer"
                >
                  {/* FRONT FACE: Pure vertical artwork */}
                  <div
                    className="backface-hidden absolute inset-0 overflow-hidden rounded-sm bg-[#0F1014]"
                    style={{ boxShadow: '0 34px 90px rgba(0, 0, 0, 0.8)' }}
                  >
                    <GalleryImage
                      src={stageCard.orig_path || stageCard.preview_path}
                      alt={stageCard.title}
                      fill
                      thumbhash={stageCard.thumbhash}
                    />
                  </div>

                  {/* BACK FACE: Minimal dark exhibition metadata plate */}
                  <div
                    className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between overflow-hidden rounded-sm bg-[#101216] p-8 sm:p-10"
                    style={{ boxShadow: '0 34px 90px rgba(0, 0, 0, 0.8)' }}
                  >
                    {/* Subtle top ambient sect wash */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-44"
                      style={{
                        background: `radial-gradient(ellipse 90% 80% at 50% 0%, ${
                          stageCharacter?.theme_color ?? '#C9B38C'
                        }1A 0%, transparent 72%)`,
                      }}
                    />

                    <div className="relative z-10 flex items-center justify-between text-[11px] tracking-[0.22em] text-[#565861] tabular-nums">
                      <span>岁时 · 典藏背面</span>
                      <span>{formatFullDate(stageCard.taken_at)}</span>
                    </div>

                    <div className="relative z-10 my-auto space-y-6">
                      <div className="flex items-start gap-4">
                        <span
                          className="mt-1 h-12 w-[2px] shrink-0 rounded-full"
                          style={{ backgroundColor: stageCharacter?.theme_color ?? '#C9B38C' }}
                        />
                        <div>
                          <h2 className="font-serif text-[26px] font-light tracking-[0.14em] text-[#F4F1EA]">
                            {stageCharacter?.name ?? stageCard.title}
                          </h2>
                          <p className="mt-1 text-[12px] tracking-[0.16em] text-[#8E9099]">
                            {stageCharacter?.class_name} · {stageCard.title}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-4 pt-2 text-[13px] leading-relaxed">
                        <div>
                          <p className="text-[10px] tracking-[0.22em] text-[#565861]">套系主题</p>
                          <p className="mt-1 font-light text-[#F4F1EA]/85">
                            {stageCard.extra_meta.card_theme || stageCard.album_title}
                          </p>
                        </div>

                        {stageCard.extra_meta.card_outfit && (
                          <div>
                            <p className="text-[10px] tracking-[0.22em] text-[#565861]">穿搭记录</p>
                            <p className="mt-1 font-light text-[#8E9099]">
                              {stageCard.extra_meta.card_outfit}
                            </p>
                          </div>
                        )}

                        <div>
                          <p className="text-[10px] tracking-[0.22em] text-[#565861]">岁时寄语</p>
                          <p className="mt-1.5 font-serif text-[14px] leading-loose font-light text-[#F4F1EA]/90">
                            「{stageCard.extra_meta.card_quote || stageCard.caption}」
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="relative z-10 flex items-center justify-between pt-4">
                      <span className="h-px w-8 bg-[#C9B38C]/45" />
                      {stageCharacter && (
                        <Link
                          to={`/members/${stageCharacter.id}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            setStageCard(null)
                          }}
                          className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.14em] text-[#C9B38C] transition-opacity hover:opacity-80"
                        >
                          <span>个人档案</span>
                          <ArrowRight className="h-3 w-3 stroke-[1.4]" />
                        </Link>
                      )}
                    </div>
                  </div>
                </m.div>
              </div>

              {/* Stage bottom pure-text micro-actions */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="mt-8 flex flex-wrap items-center justify-center gap-8 text-[13px] tracking-[0.16em]"
              >
                <button
                  type="button"
                  onClick={() => setFlipped((v) => !v)}
                  className="relative inline-flex cursor-pointer items-center gap-2 pb-1 text-[#F4F1EA]/85 transition-colors hover:text-[#F4F1EA]"
                >
                  <RotateCw className="h-3.5 w-3.5 stroke-[1.4]" />
                  <span>{flipped ? '翻回正面' : '翻转背面'}</span>
                  <span className="absolute right-0 bottom-0 left-0 h-px bg-[#F4F1EA]/25" />
                </button>

                <button
                  type="button"
                  onClick={() => void handleExportPoster()}
                  disabled={exporting}
                  className="relative inline-flex cursor-pointer items-center gap-2 pb-1 text-[#C9B38C] transition-opacity hover:opacity-85 disabled:opacity-50"
                >
                  <Share2 className="h-3.5 w-3.5 stroke-[1.4]" />
                  <span>{exporting ? '正在合成海报...' : '导出 9:16 分享海报'}</span>
                  <span className="absolute right-0 bottom-0 left-0 h-px bg-[#C9B38C]/60" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    triggerFileDownload(
                      stageCard.orig_path || stageCard.preview_path,
                      `${stageCharacter?.name ?? '典藏'}-${stageCard.title}.webp`,
                    )
                  }
                  className="relative inline-flex cursor-pointer items-center gap-2 pb-1 text-[#8E9099] transition-colors hover:text-[#F4F1EA]"
                >
                  <Download className="h-3.5 w-3.5 stroke-[1.4]" />
                  <span>下载原图</span>
                </button>
              </div>
            </m.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  )
}
