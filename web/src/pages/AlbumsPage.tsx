import { useEffect, useMemo } from 'react'
import { m } from 'motion/react'
import { Link } from 'react-router-dom'
import { GalleryImage } from '@/components/common/GalleryImage'
import { MOCK_ALBUMS } from '@/mock/data'
import { useArchiveStore } from '@/stores/useArchiveStore'
import type { Album } from '@/types/archive'
import { formatFullDate, formatMediaStats, GALLERY_EASE } from '@/utils/format'

export function AlbumsPage() {
  const setAmbientAccent = useArchiveStore((s) => s.setAmbientAccent)

  useEffect(() => {
    setAmbientAccent(null)
  }, [setAmbientAccent])

  // Group timeline albums vertically by year (descending)
  const groupedByYear = useMemo(() => {
    const map = new Map<string, Album[]>()
    const sorted = [...MOCK_ALBUMS]
      .filter((a) => a.layout_mode === 'timeline')
      .sort((a, b) => b.taken_at.localeCompare(a.taken_at))

    for (const album of sorted) {
      const year = album.taken_at.slice(0, 4)
      const list = map.get(year) ?? []
      list.push(album)
      map.set(year, list)
    }
    return Array.from(map.entries())
  }, [])

  return (
    <div className="mx-auto max-w-[1440px] px-6 pt-28 md:px-12 md:pt-36">
      <header className="max-w-2xl">
        <p className="text-[11px] tracking-[0.26em] text-[#C9B38C]/85">CHRONICLE</p>
        <h1 className="mt-3 font-serif text-[32px] font-light tracking-[0.18em] text-[#F4F1EA] md:text-[42px]">
          合照编年
        </h1>
        <p className="mt-3 text-[13px] leading-relaxed tracking-[0.08em] text-[#8E9099]">
          按岁序纵向收存历年结义大合照。每一幅宽幅画卷皆可进入沉浸页开启底片对比、点亮人物标点，或留下一枚结义便签。
        </p>
      </header>

      <div className="mt-16 space-y-24 md:mt-24 md:space-y-32">
        {groupedByYear.map(([year, albums]) => (
          <section
            key={year}
            className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-12"
          >
            {/* Left sticky ultra-light serif year column */}
            <div className="md:col-span-3">
              <div className="md:sticky md:top-28">
                <h2 className="font-serif text-[48px] leading-none font-light tracking-[-0.02em] text-[#F4F1EA]/90 tabular-nums md:text-[68px]">
                  {year}
                </h2>
                <p className="mt-3 text-[12px] tracking-[0.16em] text-[#565861] tabular-nums">
                  {albums.length} 卷节庆大合照
                </p>
              </div>
            </div>

            {/* Right borderless widescreen photo stream */}
            <div className="space-y-16 md:col-span-9 md:space-y-20">
              {albums.map((album, idx) => (
                <m.article
                  key={album.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-80px' }}
                  transition={{ duration: 0.6, delay: idx * 0.05, ease: GALLERY_EASE }}
                >
                  <Link to={`/albums/${album.slug}`} className="group block">
                    <div className="overflow-hidden rounded-sm">
                      <GalleryImage
                        src={album.cover_path}
                        alt={album.title}
                        width={16}
                        height={9}
                        thumbhash={album.cover_thumbhash}
                        imgClassName="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.018]"
                      />
                    </div>
                    <div className="mt-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
                      <div>
                        <h3 className="font-serif text-[20px] font-light tracking-[0.12em] text-[#F4F1EA] transition-colors group-hover:text-[#C9B38C] md:text-[23px]">
                          {album.title}
                        </h3>
                        <p className="mt-1.5 text-[13px] font-light text-[#8E9099]">
                          {album.subtitle}
                        </p>
                      </div>
                      <div className="shrink-0 text-[12px] tracking-[0.12em] text-[#565861] tabular-nums">
                        {formatFullDate(album.taken_at)} · {album.member_count} 位成员 ·{' '}
                        {formatMediaStats(album.image_count, album.video_count)}
                      </div>
                    </div>
                  </Link>
                </m.article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
