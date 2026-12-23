import { useEffect, useMemo } from 'react'
import { m } from 'motion/react'
import { Link } from 'react-router-dom'
import { GalleryImage } from '@/components/common/GalleryImage'
import { MOCK_MOMENTS } from '@/mock/data'
import { useArchiveStore } from '@/stores/useArchiveStore'
import type { MediaItem } from '@/types/archive'
import { formatFullDate, GALLERY_EASE } from '@/utils/format'

interface MomentEntry {
  key: string
  cover: MediaItem
  items: MediaItem[]
}

export function MomentsPage() {
  const setAmbientAccent = useArchiveStore((s) => s.setAmbientAccent)
  const openLightbox = useArchiveStore((s) => s.openLightbox)

  useEffect(() => {
    setAmbientAccent(null)
  }, [setAmbientAccent])

  // Collapse identical stack_id burst captures into a single cover entry with bare +N indicator
  const entries = useMemo<MomentEntry[]>(() => {
    const result: MomentEntry[] = []
    const stackMap = new Map<string, MomentEntry>()

    for (const item of MOCK_MOMENTS) {
      if (item.stack_id) {
        const existing = stackMap.get(item.stack_id)
        if (existing) {
          existing.items.push(item)
        } else {
          const entry: MomentEntry = {
            key: `stack-${item.stack_id}`,
            cover: item,
            items: [item],
          }
          stackMap.set(item.stack_id, entry)
          result.push(entry)
        }
      } else {
        result.push({
          key: `item-${item.id}`,
          cover: item,
          items: [item],
        })
      }
    }
    return result
  }, [])

  return (
    <div className="mx-auto max-w-[1440px] px-6 pt-28 md:px-12 md:pt-36">
      <header className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="text-[11px] tracking-[0.26em] text-[#C9B38C]/85">DAILY MOMENTS</p>
          <h1 className="mt-3 font-serif text-[32px] font-light tracking-[0.18em] text-[#F4F1EA] md:text-[42px]">
            日常留影
          </h1>
          <p className="mt-3 text-[13px] tracking-[0.08em] text-[#8E9099]">
            原生比例锁定的无边框轻瀑布流，同场连拍自动折叠为一叠，点击即可在灯箱左右翻看整组记忆。
          </p>
        </div>

        <Link
          to="/motion"
          className="relative self-start pb-1 text-[13px] tracking-[0.16em] text-[#8E9099] transition-colors hover:text-[#F4F1EA] md:self-end"
        >
          切换至动影集 →
        </Link>
      </header>

      {/* Borderless Aspect-Locked Masonry with Stacked Bursts */}
      <div className="mt-12 columns-1 gap-6 space-y-8 sm:columns-2 lg:columns-3 lg:gap-8">
        {entries.map((entry, idx) => {
          const isStack = entry.items.length > 1
          const cover = entry.cover
          return (
            <m.figure
              key={entry.key}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.5, delay: Math.min(idx * 0.04, 0.24), ease: GALLERY_EASE }}
              className="group break-inside-avoid cursor-zoom-in"
              onClick={() => {
                if (isStack) {
                  openLightbox(entry.items, 0)
                } else {
                  const singleList = entries.filter((e) => e.items.length === 1).map((e) => e.cover)
                  const pos = singleList.findIndex((x) => x.id === cover.id)
                  openLightbox(singleList, Math.max(0, pos))
                }
              }}
            >
              {/* Subtle stepped-layer silhouette for stacked bursts (zero harsh boxes) */}
              <div className="relative">
                {isStack && (
                  <>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-2 right-3 left-3 h-3 rounded-t-sm bg-[#1A1C22]/80 transition-transform duration-500 group-hover:-translate-y-0.5"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-1 right-1.5 left-1.5 h-3 rounded-t-sm bg-[#14161B]/95"
                    />
                  </>
                )}

                <div className="relative overflow-hidden rounded-sm">
                  <GalleryImage
                    src={cover.preview_path}
                    alt={cover.title}
                    width={cover.width}
                    height={cover.height}
                    thumbhash={cover.thumbhash}
                    imgClassName="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
                  />

                  {/* Bare minimal +N text in top-right corner (no heavy badge box) */}
                  {isStack && (
                    <span
                      className="pointer-events-none absolute top-3.5 right-4 text-[13px] font-light tracking-[0.08em] text-[#F4F1EA] tabular-nums"
                      style={{ textShadow: '0 2px 12px rgba(0,0,0,0.92)' }}
                    >
                      +{entry.items.length}
                    </span>
                  )}
                </div>
              </div>

              <figcaption className="mt-3 flex items-baseline justify-between gap-4">
                <span className="font-serif text-[14px] font-light tracking-[0.08em] text-[#F4F1EA]/90 transition-colors group-hover:text-[#F4F1EA]">
                  {cover.title}
                </span>
                <span className="shrink-0 text-[11px] tracking-[0.1em] text-[#565861] tabular-nums">
                  {formatFullDate(cover.taken_at)}
                </span>
              </figcaption>
            </m.figure>
          )
        })}
      </div>
    </div>
  )
}
