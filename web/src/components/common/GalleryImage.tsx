import { useMemo, useState } from 'react'
import { decodeThumbHashToDataURL } from '@/utils/thumbhash'

interface GalleryImageProps {
  src: string
  alt: string
  width?: number
  height?: number
  thumbhash?: string
  fill?: boolean
  priority?: boolean
  className?: string
  imgClassName?: string
  objectPosition?: string
  onLoad?: () => void
}

export function GalleryImage({
  src,
  alt,
  width,
  height,
  thumbhash,
  fill = false,
  priority = false,
  className = '',
  imgClassName = '',
  objectPosition,
  onLoad,
}: GalleryImageProps) {
  const [loaded, setLoaded] = useState(false)
  const placeholderUrl = useMemo(() => decodeThumbHashToDataURL(thumbhash), [thumbhash])

  const aspectStyle =
    !fill && width && height
      ? { aspectRatio: `${width} / ${height}` }
      : undefined

  return (
    <div
      className={`relative overflow-hidden bg-[#101114] ${fill ? 'h-full w-full' : 'w-full'} ${className}`}
      style={aspectStyle}
    >
      {placeholderUrl && (
        <img
          src={placeholderUrl}
          alt=""
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover blur-md transition-opacity duration-700 ease-out ${
            loaded ? 'opacity-0' : 'opacity-100'
          }`}
        />
      )}
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        onLoad={() => {
          setLoaded(true)
          onLoad?.()
        }}
        style={objectPosition ? { objectPosition } : undefined}
        className={`h-full w-full object-cover transition-opacity duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${imgClassName}`}
      />
    </div>
  )
}
