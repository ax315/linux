import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { AnimatePresence, m } from 'motion/react'
import { Link } from 'react-router-dom'
import { getCharacterById } from '@/mock/data'
import type { MediaCharacterPin } from '@/types/archive'
import { GALLERY_EASE } from '@/utils/format'

interface CharacterPinsOverlayProps {
  pins: MediaCharacterPin[]
  visible: boolean
}

export function CharacterPinsOverlay({ pins, visible }: CharacterPinsOverlayProps) {
  const [activeCharId, setActiveCharId] = useState<number | null>(null)
  const [lockedCharId, setLockedCharId] = useState<number | null>(null)

  if (!visible || pins.length === 0) return null

  const currentId = lockedCharId ?? activeCharId

  return (
    <div
      className="pointer-events-none absolute inset-0 z-20"
      onClick={() => setLockedCharId(null)}
    >
      {pins.map((pin) => {
        const char = getCharacterById(pin.character_id)
        if (!char) return null

        const isActive = currentId === char.id
        // Flip card direction automatically if near right/bottom edge
        const alignRight = pin.pos_x > 64
        const alignAbove = pin.pos_y > 68

        return (
          <div
            key={`${pin.media_id}-${pin.character_id}`}
            className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${pin.pos_x}%`,
              top: `${pin.pos_y}%`,
              zIndex: isActive ? 40 : 25,
            }}
            onMouseEnter={() => setActiveCharId(char.id)}
            onMouseLeave={() => setActiveCharId((prev) => (prev === char.id ? null : prev))}
            onClick={(e) => {
              e.stopPropagation()
              setLockedCharId((prev) => (prev === char.id ? null : char.id))
            }}
          >
            {/* Subtle luminous breathing micro-dot */}
            <button
              type="button"
              aria-label={`${char.name} · ${char.class_name}`}
              className="group relative flex h-7 w-7 cursor-pointer items-center justify-center focus:outline-none"
            >
              <span
                className="animate-pin-breathe absolute h-4 w-4 rounded-full"
                style={{ backgroundColor: `${char.theme_color}55` }}
              />
              <span
                className={`relative h-2 w-2 rounded-full transition-transform duration-300 ${
                  isActive ? 'scale-125 bg-[#F4F1EA]' : 'bg-[#F4F1EA]/90 group-hover:scale-125'
                }`}
                style={{
                  boxShadow: `0 0 10px ${char.theme_color}, 0 0 2px rgba(0,0,0,0.9)`,
                }}
              />
            </button>

            {/* Frameless dark translucent sect nameplate */}
            <AnimatePresence>
              {isActive && (
                <m.div
                  initial={{ opacity: 0, y: alignAbove ? 6 : -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: alignAbove ? 4 : -4, scale: 0.98 }}
                  transition={{ duration: 0.22, ease: GALLERY_EASE }}
                  className={`absolute w-52 rounded-sm bg-[#0D0F13]/92 px-3.5 py-3 backdrop-blur-xl ${
                    alignRight ? 'right-4' : 'left-4'
                  } ${alignAbove ? 'bottom-4' : 'top-4'}`}
                  style={{ boxShadow: '0 18px 46px rgba(0, 0, 0, 0.72)' }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-start gap-3">
                    {/* 2px exclusive sect color vertical hairline */}
                    <span
                      className="mt-0.5 h-10 w-[2px] shrink-0 rounded-full"
                      style={{ backgroundColor: char.theme_color }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate font-serif text-[15px] font-normal tracking-[0.08em] text-[#F4F1EA]">
                          {char.name}
                        </span>
                        <span
                          className="shrink-0 text-[11px] tracking-[0.14em]"
                          style={{ color: char.theme_color }}
                        >
                          {char.class_name}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-1 text-[11px] text-[#8E9099]">
                        {char.signature_line}
                      </p>
                      <Link
                        to={`/members/${char.id}`}
                        className="group/link mt-2.5 inline-flex items-center gap-1.5 text-[11px] tracking-[0.1em] text-[#C9B38C]/90 transition-colors hover:text-[#F4F1EA]"
                      >
                        <span>查看 Ta 的全部身影</span>
                        <ArrowRight className="h-3 w-3 stroke-[1.5] transition-transform duration-200 group-hover/link:translate-x-0.5" />
                      </Link>
                    </div>
                  </div>
                </m.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}
