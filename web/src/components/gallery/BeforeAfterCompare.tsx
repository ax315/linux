import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { decodeThumbHashToDataURL } from '@/utils/thumbhash'

interface BeforeAfterCompareProps {
  afterSrc: string
  beforeSrc: string
  afterThumbhash?: string
  alt: string
  width?: number
  height?: number
  fill?: boolean
  objectPosition?: string
  initialPosition?: number // 0..100
  labelPlacement?: 'top' | 'bottom'
  className?: string
}

export function BeforeAfterCompare({
  afterSrc,
  beforeSrc,
  afterThumbhash,
  alt,
  width,
  height,
  fill = false,
  objectPosition = 'center center',
  initialPosition = 50,
  labelPlacement = 'top',
  className = '',
}: BeforeAfterCompareProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [position, setPosition] = useState(initialPosition)
  const [dragging, setDragging] = useState(false)
  const placeholder = decodeThumbHashToDataURL(afterThumbhash)

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0) return
    const pct = ((clientX - rect.left) / rect.width) * 100
    setPosition(Math.max(2, Math.min(98, pct)))
  }, [])

  useEffect(() => {
    if (!dragging) return
    const onPointerMove = (e: PointerEvent) => {
      e.preventDefault()
      updateFromClientX(e.clientX)
    }
    const onPointerUp = () => setDragging(false)
    window.addEventListener('pointermove', onPointerMove, { passive: false })
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
    }
  }, [dragging, updateFromClientX])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 3
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      setPosition((p) => Math.max(2, p - step))
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      setPosition((p) => Math.min(98, p + step))
    } else if (e.key === 'Home') {
      e.preventDefault()
      setPosition(5)
    } else if (e.key === 'End') {
      e.preventDefault()
      setPosition(95)
    }
  }

  const aspectStyle =
    !fill && width && height ? { aspectRatio: `${width} / ${height}` } : undefined

  return (
    <div
      ref={containerRef}
      role="slider"
      tabIndex={0}
      aria-label="底片与精修对比滑块，使用左右方向键或拖拽调节"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(position)}
      onKeyDown={handleKeyDown}
      onPointerDown={(e) => {
        setDragging(true)
        updateFromClientX(e.clientX)
      }}
      style={aspectStyle}
      className={`group relative select-none touch-none overflow-hidden bg-[#101114] outline-none focus-visible:ring-1 focus-visible:ring-[#C9B38C]/60 ${
        fill ? 'h-full w-full' : 'w-full rounded-sm'
      } ${dragging ? 'cursor-ew-resize' : 'cursor-col-resize'} ${className}`}
    >
      {placeholder && (
        <img
          src={placeholder}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover blur-md"
        />
      )}

      {/* Right side: Refined darkroom final ("精修成片") */}
      <img
        src={afterSrc}
        alt={`${alt} - 精修成片`}
        draggable={false}
        style={{ objectPosition }}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />

      {/* Left side: Raw game engine capture ("实机底片") clipped to slider position */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        <img
          src={beforeSrc}
          alt={`${alt} - 实机原图底片`}
          draggable={false}
          style={{ objectPosition }}
          className="h-full w-full object-cover"
        />
      </div>

      {/* Whisper labels (no boxed pill badges, pure text with subtle shadow) */}
      <div
        className={`pointer-events-none absolute inset-x-5 z-20 flex items-center justify-between text-[11px] tracking-[0.2em] text-[#F4F1EA]/80 ${
          labelPlacement === 'top' ? 'top-20 md:top-20' : 'bottom-5'
        }`}
        style={{ textShadow: '0 1px 10px rgba(0,0,0,0.85)' }}
      >
        <span className={`transition-opacity duration-200 ${position < 16 ? 'opacity-0' : 'opacity-90'}`}>
          实机底片
        </span>
        <span className={`transition-opacity duration-200 ${position > 84 ? 'opacity-0' : 'opacity-90'}`}>
          暗房精修
        </span>
      </div>

      {/* 1px pure white vertical hairline & ultra-minimal handle */}
      <div
        className="pointer-events-none absolute inset-y-0 z-20 w-px bg-[#F4F1EA]/90"
        style={{
          left: `${position}%`,
          boxShadow: '0 0 12px rgba(0, 0, 0, 0.7)',
        }}
      >
        <div
          className="absolute top-1/2 left-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#0B0C0E]/72 text-[#F4F1EA] backdrop-blur-md transition-transform duration-150 group-hover:scale-105"
          style={{ boxShadow: '0 4px 18px rgba(0,0,0,0.6)' }}
        >
          <ChevronLeft className="h-3 w-3 -mr-0.5 stroke-[1.6]" />
          <ChevronRight className="h-3 w-3 -ml-0.5 stroke-[1.6]" />
        </div>
      </div>
    </div>
  )
}
