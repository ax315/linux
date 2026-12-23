import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Expand, Sparkles } from 'lucide-react'
import { m } from 'motion/react'
import { Link, useParams } from 'react-router-dom'
import { GalleryImage } from '@/components/common/GalleryImage'
import { SeasonParticles } from '@/components/common/SeasonParticles'
import { BeforeAfterCompare } from '@/components/gallery/BeforeAfterCompare'
import { CharacterPinsOverlay } from '@/components/gallery/CharacterPinsOverlay'
import { MOCK_ALBUM_MEDIA, MOCK_ALBUMS, MOCK_MOMENTS } from '@/mock/data'
import { useArchiveStore } from '@/stores/useArchiveStore'
import { useAudioStore } from '@/stores/useAudioStore'
import type { ParticleKind } from '@/types/archive'
import { formatFullDate, GALLERY_EASE } from '@/utils/format'

const PARTICLE_LABEL: Record<ParticleKind, string> = {
  none: '',
  snow: '落雪微粒',
  petals: '落花微粒',
  embers: '星火微粒',
  fireflies: '流萤微粒',
}

export function AlbumDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const setAmbientAccent = useArchiveStore((s) => s.setAmbientAccent)
  const openLightbox = useArchiveStore((s) => s.openLightbox)
  const switchAlbumBgm = useAudioStore((s) => s.switchAlbumBgm)

  const album = useMemo(
    () => MOCK_ALBUMS.find((a) => a.slug === slug) ?? MOCK_ALBUMS[0],
    [slug],
  )

  const items = useMemo(() => {
    if (album.layout_mode === 'masonry') return MOCK_MOMENTS
    return MOCK_ALBUM_MEDIA.filter((m) => m.album_id === album.id)
  }, [album])

  const primaryPhoto = items[0]
  const galleryRest = items.slice(1)

  const [modeState, setModeState] = useState<{
    slug: string
    compareOn: boolean
    pinsOn: boolean
    particlesOn: boolean
  }>({
    slug: album.slug,
    compareOn: false,
    pinsOn: false,
    particlesOn: album.particle !== 'none',
  })

  const compareOn = modeState.slug === album.slug ? modeState.compareOn : false
  const pinsOn = modeState.slug === album.slug ? modeState.pinsOn : false
  const particlesOn =
    modeState.slug === album.slug ? modeState.particlesOn : album.particle !== 'none'

  const updateMode = (patch: Partial<Omit<typeof modeState, 'slug'>>) => {
    setModeState({
      slug: album.slug,
      compareOn,
      pinsOn,
      particlesOn,
      ...patch,
    })
  }

  // Project ultra-low-opacity ambient wash from album accent_color & crossfade bound BGM
  useEffect(() => {
    setAmbientAccent(album.accent_color)
    void switchAlbumBgm(album.bgm_id)
    return () => setAmbientAccent(null)
  }, [album, setAmbientAccent, switchAlbumBgm])

  const hasBefore = Boolean(primaryPhoto?.extra_meta.before_path)
  const hasPins = Boolean(primaryPhoto?.pins && primaryPhoto.pins.length > 0)

  return (
    <div className="relative mx-auto max-w-[1440px] px-6 pt-24 md:px-12 md:pt-32">
      <SeasonParticles kind={album.particle} enabled={particlesOn} />

      {/* Back link */}
      <Link
        to="/albums"
        className="inline-flex items-center gap-2 text-[12px] tracking-[0.16em] text-[#8E9099] transition-colors hover:text-[#F4F1EA]"
      >
        <ArrowLeft className="h-3.5 w-3.5 stroke-[1.4]" />
        <span>返回合照编年</span>
      </Link>

      {/* Frameless Album Header */}
      <header className="mt-8 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="text-[11px] tracking-[0.24em] text-[#C9B38C]/85 tabular-nums">
            {album.category} · {formatFullDate(album.taken_at)} · {album.member_count} 位成员
          </p>
          <h1 className="mt-3 font-serif text-[32px] font-light tracking-[0.14em] text-[#F4F1EA] md:text-[46px]">
            {album.title}
          </h1>
          <p className="mt-2.5 max-w-2xl text-[14px] leading-relaxed font-light text-[#8E9099]">
            {album.subtitle}
          </p>
        </div>

        {/* Optional subtle seasonal particle toggle */}
        {album.particle !== 'none' && (
          <button
            type="button"
            onClick={() => updateMode({ particlesOn: !particlesOn })}
            className={`relative inline-flex shrink-0 cursor-pointer items-center gap-2 self-start pb-1 text-[12px] tracking-[0.16em] transition-colors md:self-end ${
              particlesOn ? 'text-[#F4F1EA]' : 'text-[#565861] hover:text-[#8E9099]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 stroke-[1.3]" />
            <span>{PARTICLE_LABEL[album.particle]}</span>
            <span
              className={`absolute right-0 bottom-0 left-0 h-px transition-opacity ${
                particlesOn ? 'bg-[#C9B38C] opacity-100' : 'opacity-0'
              }`}
            />
          </button>
        )}
      </header>

      {/* Primary Group Photo Exhibition Stage (timeline mode) */}
      {primaryPhoto && (
        <section className="mt-10 md:mt-12">
          {/* Pure-text interactive toolbar directly above image */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4 text-[13px] tracking-[0.14em]">
            <div className="flex items-center gap-7">
              {hasBefore && (
                <button
                  type="button"
                  onClick={() =>
                    updateMode({
                      compareOn: !compareOn,
                      pinsOn: compareOn ? pinsOn : false,
                    })
                  }
                  className={`relative cursor-pointer pb-1.5 transition-colors ${
                    compareOn ? 'text-[#F4F1EA]' : 'text-[#8E9099] hover:text-[#F4F1EA]'
                  }`}
                >
                  底片对比
                  <span
                    className={`absolute right-0 bottom-0 left-0 h-px transition-opacity ${
                      compareOn ? 'bg-[#C9B38C] opacity-100' : 'bg-[#F4F1EA]/20 opacity-0'
                    }`}
                  />
                </button>
              )}

              {hasPins && (
                <button
                  type="button"
                  onClick={() =>
                    updateMode({
                      pinsOn: !pinsOn,
                      compareOn: pinsOn ? compareOn : false,
                    })
                  }
                  className={`relative cursor-pointer pb-1.5 transition-colors ${
                    pinsOn ? 'text-[#F4F1EA]' : 'text-[#8E9099] hover:text-[#F4F1EA]'
                  }`}
                >
                  人物标点
                  <span className="ml-1.5 text-[11px] text-[#565861] tabular-nums">
                    {primaryPhoto.pins?.length}
                  </span>
                  <span
                    className={`absolute right-0 bottom-0 left-0 h-px transition-opacity ${
                      pinsOn ? 'bg-[#C9B38C] opacity-100' : 'bg-[#F4F1EA]/20 opacity-0'
                    }`}
                  />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => openLightbox(items, 0)}
              className="inline-flex cursor-pointer items-center gap-2 pb-1.5 text-[12px] tracking-[0.14em] text-[#8E9099] transition-colors hover:text-[#F4F1EA]"
            >
              <Expand className="h-3.5 w-3.5 stroke-[1.4]" />
              <span>沉浸灯箱 · 记忆注脚</span>
            </button>
          </div>

          {/* Main Photo Canvas */}
          <m.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: GALLERY_EASE }}
            className="relative w-full"
          >
            {compareOn && hasBefore ? (
              <BeforeAfterCompare
                afterSrc={primaryPhoto.preview_path}
                beforeSrc={primaryPhoto.extra_meta.before_path!}
                afterThumbhash={primaryPhoto.thumbhash}
                alt={primaryPhoto.title}
                width={primaryPhoto.width}
                height={primaryPhoto.height}
                labelPlacement="bottom"
              />
            ) : (
              <div className="relative overflow-hidden rounded-sm">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    if (!pinsOn) openLightbox(items, 0)
                  }}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && !pinsOn) {
                      e.preventDefault()
                      openLightbox(items, 0)
                    }
                  }}
                  className={pinsOn ? 'cursor-default' : 'cursor-zoom-in'}
                >
                  <GalleryImage
                    src={primaryPhoto.preview_path}
                    alt={primaryPhoto.title}
                    width={primaryPhoto.width}
                    height={primaryPhoto.height}
                    thumbhash={primaryPhoto.thumbhash}
                    priority
                  />
                </div>
                {hasPins && (
                  <CharacterPinsOverlay pins={primaryPhoto.pins!} visible={pinsOn} />
                )}
              </div>
            )}
          </m.div>

          {/* Caption below primary plate */}
          <div className="mt-5 flex flex-col justify-between gap-3 md:flex-row md:items-baseline">
            <div>
              <h2 className="font-serif text-[18px] font-light tracking-[0.1em] text-[#F4F1EA]">
                {primaryPhoto.title}
              </h2>
              <p className="mt-1.5 max-w-3xl text-[13px] leading-relaxed font-light text-[#8E9099]">
                {primaryPhoto.caption}
              </p>
            </div>
            <p className="shrink-0 text-[11px] tracking-[0.14em] text-[#565861] tabular-nums">
              {primaryPhoto.width} × {primaryPhoto.height} ·{' '}
              {compareOn
                ? '拖拽或按方向键对比原图底片'
                : pinsOn
                  ? '悬停或轻点光点查看流派名片'
                  : '点击画面进入双指缩放灯箱'}
            </p>
          </div>
        </section>
      )}

      {/* Companion Frames in this Album */}
      {galleryRest.length > 0 && (
        <section className="mt-20 md:mt-28">
          <h3 className="mb-8 font-serif text-[18px] font-light tracking-[0.2em] text-[#F4F1EA]/85">
            同卷留影
          </h3>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:gap-10">
            {galleryRest.map((item, idx) => (
              <m.figure
                key={item.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.5, delay: idx * 0.05, ease: GALLERY_EASE }}
                className="group cursor-zoom-in"
                onClick={() => openLightbox(items, idx + 1)}
              >
                <div className="overflow-hidden rounded-sm">
                  <GalleryImage
                    src={item.preview_path}
                    alt={item.title}
                    width={item.width}
                    height={item.height}
                    thumbhash={item.thumbhash}
                    imgClassName="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
                  />
                </div>
                <figcaption className="mt-3.5 flex items-baseline justify-between gap-4">
                  <span className="font-serif text-[15px] font-light tracking-[0.08em] text-[#F4F1EA]/90">
                    {item.title}
                  </span>
                  <span className="shrink-0 text-[11px] tracking-[0.1em] text-[#565861] tabular-nums">
                    {formatFullDate(item.taken_at)}
                  </span>
                </figcaption>
              </m.figure>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
