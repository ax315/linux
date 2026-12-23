import { useEffect, useMemo } from 'react'
import { m } from 'motion/react'
import { Link } from 'react-router-dom'
import { GalleryImage } from '@/components/common/GalleryImage'
import { ALL_MOCK_MEDIA, MOCK_CHARACTERS } from '@/mock/data'
import { useArchiveStore } from '@/stores/useArchiveStore'
import { GALLERY_EASE } from '@/utils/format'

export function MembersPage() {
  const setAmbientAccent = useArchiveStore((s) => s.setAmbientAccent)

  useEffect(() => {
    setAmbientAccent(null)
  }, [setAmbientAccent])

  const countsByMember = useMemo(() => {
    const map = new Map<number, number>()
    for (const item of ALL_MOCK_MEDIA) {
      const ids = new Set<number>(item.character_ids ?? [])
      item.pins?.forEach((p) => ids.add(p.character_id))
      if (item.extra_meta.card_character_id) ids.add(item.extra_meta.card_character_id)
      for (const id of ids) {
        map.set(id, (map.get(id) ?? 0) + 1)
      }
    }
    return map
  }, [])

  return (
    <div className="mx-auto max-w-[1440px] px-6 pt-28 md:px-12 md:pt-36">
      <header className="max-w-2xl">
        <p className="text-[11px] tracking-[0.26em] text-[#C9B38C]/85 tabular-nums">
          FELLOWSHIP · {MOCK_CHARACTERS.length} MEMBERS
        </p>
        <h1 className="mt-3 font-serif text-[32px] font-light tracking-[0.18em] text-[#F4F1EA] md:text-[42px]">
          结义成员
        </h1>
        <p className="mt-3 text-[13px] leading-relaxed tracking-[0.08em] text-[#8E9099]">
          十四位同袍，各执流派微光。点入任一成员，可跨合集按时间倒序回溯 Ta 在历年大合照、典藏卡、月历与日常中的所有身影。
        </p>
      </header>

      {/* Frameless Member Roster Grid */}
      <div className="mt-14 grid grid-cols-2 gap-x-6 gap-y-12 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-x-8 lg:gap-y-14">
        {MOCK_CHARACTERS.map((char, idx) => {
          const appearances = countsByMember.get(char.id) ?? 0
          return (
            <m.article
              key={char.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.48,
                delay: Math.min(idx * 0.03, 0.3),
                ease: GALLERY_EASE,
              }}
            >
              <Link to={`/members/${char.id}`} className="group block">
                <div className="overflow-hidden rounded-sm">
                  <GalleryImage
                    src={char.avatar_path}
                    alt={`${char.name} · ${char.class_name}`}
                    width={1}
                    height={1}
                    thumbhash={char.avatar_thumbhash}
                    imgClassName="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                  />
                </div>

                <div className="mt-4 flex items-start gap-2.5">
                  {/* 1.5px exclusive sect signature hairline */}
                  <span
                    className="mt-1 h-8 w-[1.5px] shrink-0 rounded-full transition-opacity duration-300 group-hover:opacity-100"
                    style={{ backgroundColor: char.theme_color, opacity: 0.85 }}
                  />
                  <div className="min-w-0">
                    <h2 className="truncate font-serif text-[16px] font-light tracking-[0.12em] text-[#F4F1EA]/92 transition-colors group-hover:text-[#F4F1EA]">
                      {char.name}
                    </h2>
                    <p className="mt-0.5 text-[12px] tracking-[0.1em] text-[#8E9099] tabular-nums">
                      <span>{char.class_name}</span>
                      <span className="mx-1.5 text-[#565861]">·</span>
                      <span className="text-[#565861]">出镜 {appearances} 次</span>
                    </p>
                  </div>
                </div>
              </Link>
            </m.article>
          )
        })}
      </div>
    </div>
  )
}
