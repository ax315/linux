import { useEffect, useRef, useState } from 'react'
import { Download, MessageSquareText, Send, X } from 'lucide-react'
import { AnimatePresence, m } from 'motion/react'
import PhotoSwipe from 'photoswipe'
import { Link } from 'react-router-dom'
import { getCharacterById, MOCK_CHARACTERS } from '@/mock/data'
import { useArchiveStore } from '@/stores/useArchiveStore'
import type { MediaItem } from '@/types/archive'
import { formatFullDate, GALLERY_EASE, triggerFileDownload } from '@/utils/format'

function shouldShowPortraitRotateHint(item?: MediaItem): boolean {
  if (!item || typeof window === 'undefined') return false
  const isPortraitPhone = window.innerWidth < 768 && window.innerHeight > window.innerWidth
  const isWidePhoto = item.width / Math.max(1, item.height) >= 1.35
  return isPortraitPhone && isWidePhoto
}

function LightboxSession({
  items,
  startIndex,
  onClose,
}: {
  items: MediaItem[]
  startIndex: number
  onClose: () => void
}) {
  const notes = useArchiveStore((s) => s.notes)
  const addNote = useArchiveStore((s) => s.addNote)

  const pswpRef = useRef<PhotoSwipe | null>(null)
  const [currentIdx, setCurrentIdx] = useState(startIndex)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [rotateHintDismissedFor, setRotateHintDismissedFor] = useState<number | null>(null)
  const [selectedCharId, setSelectedCharId] = useState<number>(MOCK_CHARACTERS[0]?.id ?? 1)
  const [noteInput, setNoteInput] = useState('')

  const currentItem = items[currentIdx] ?? items[0]
  const currentNotes = currentItem ? notes.filter((n) => n.media_id === currentItem.id) : []
  const showRotateHint =
    Boolean(currentItem) &&
    shouldShowPortraitRotateHint(currentItem) &&
    rotateHintDismissedFor !== currentItem.id

  useEffect(() => {
    let disposed = false
    const pswp = new PhotoSwipe({
      dataSource: items.map((item) => ({
        src: item.orig_path || item.preview_path,
        msrc: item.thumb_path,
        width: item.width || 1600,
        height: item.height || 900,
        alt: item.title,
      })),
      index: startIndex,
      bgOpacity: 0.96,
      showHideAnimationType: 'fade',
      wheelToZoom: true,
      pinchToClose: true,
      closeOnVerticalDrag: true,
      padding: { top: 64, bottom: 72, left: 24, right: 24 },
      arrowPrevTitle: '上一张',
      arrowNextTitle: '下一张',
      closeTitle: '关闭 (Esc)',
      zoomTitle: '缩放',
    })

    pswp.on('change', () => {
      if (!disposed) setCurrentIdx(pswp.currIndex)
    })

    pswp.on('destroy', () => {
      pswpRef.current = null
      if (!disposed) onClose()
    })

    pswp.init()
    pswpRef.current = pswp

    return () => {
      disposed = true
      if (pswpRef.current) {
        const inst = pswpRef.current
        pswpRef.current = null
        inst.destroy()
        // Remove any lingering PhotoSwipe root immediately on StrictMode teardown
        inst.element?.remove()
      }
    }
  }, [items, startIndex, onClose])

  // Auto-fade portrait mobile landscape hint after 3 seconds
  useEffect(() => {
    if (!showRotateHint || !currentItem) return
    const timer = window.setTimeout(() => {
      setRotateHintDismissedFor(currentItem.id)
    }, 3000)
    return () => window.clearTimeout(timer)
  }, [showRotateHint, currentItem])

  const handleSubmitNote = (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentItem || !noteInput.trim()) return
    addNote(currentItem.id, selectedCharId, noteInput)
    setNoteInput('')
  }

  if (!currentItem) return null

  return (
    <>
      {/* 3s auto-fading portrait mobile rotate hint */}
      <AnimatePresence>
        {showRotateHint && (
          <m.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: GALLERY_EASE }}
            className="pointer-events-none fixed bottom-20 left-1/2 z-[100005] -translate-x-1/2 text-[11px] tracking-[0.22em] text-[#F4F1EA]/75"
            style={{ textShadow: '0 2px 12px rgba(0,0,0,0.9)' }}
          >
            横屏观赏更佳
          </m.div>
        )}
      </AnimatePresence>

      {/* Whisper bottom caption & Memory Notes drawer trigger */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[100002] flex items-end justify-between px-6 pb-6 md:px-12 md:pb-7">
        <div
          className="pointer-events-auto max-w-xl pr-4"
          style={{ textShadow: '0 2px 14px rgba(0,0,0,0.9)' }}
        >
          <p className="font-serif text-[15px] font-light tracking-[0.1em] text-[#F4F1EA]">
            {currentItem.title}
          </p>
          <p className="mt-0.5 text-[11px] tracking-[0.12em] text-[#8E9099] tabular-nums">
            {formatFullDate(currentItem.taken_at)} · {currentItem.album_title}
          </p>
        </div>

        <div className="pointer-events-auto flex items-center gap-6 text-[12px] tracking-[0.14em]">
          <button
            type="button"
            onClick={() =>
              triggerFileDownload(
                currentItem.orig_path || currentItem.preview_path,
                `${currentItem.title.replace(/\s+/g, '_')}.webp`,
              )
            }
            className="hidden cursor-pointer items-center gap-1.5 text-[#8E9099] transition-colors hover:text-[#F4F1EA] sm:inline-flex"
          >
            <Download className="h-3.5 w-3.5 stroke-[1.4]" />
            <span>原图</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            className="group relative inline-flex cursor-pointer items-center gap-2 py-1 text-[#F4F1EA]/90 transition-colors hover:text-[#C9B38C]"
          >
            <MessageSquareText className="h-3.5 w-3.5 stroke-[1.4]" />
            <span>记忆注脚</span>
            {currentNotes.length > 0 && (
              <span className="text-[11px] text-[#C9B38C] tabular-nums">
                {currentNotes.length}
              </span>
            )}
            <span className="absolute right-0 bottom-0 left-0 h-px bg-[#C9B38C]/50 transition-opacity group-hover:bg-[#C9B38C]" />
          </button>
        </div>
      </div>

      {/* Slide-over「记忆注脚」Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <m.aside
            initial={{ opacity: 0, x: 32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 28 }}
            transition={{ duration: 0.3, ease: GALLERY_EASE }}
            className="fixed inset-y-0 right-0 z-[100010] flex w-full max-w-md flex-col bg-[#0C0D10]/96 px-7 py-7 backdrop-blur-2xl"
            style={{ boxShadow: '-24px 0 70px rgba(0, 0, 0, 0.78)' }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] tracking-[0.22em] text-[#C9B38C]/85">记忆注脚</p>
                <h3 className="mt-1.5 font-serif text-[20px] font-light tracking-[0.08em] text-[#F4F1EA]">
                  {currentItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="收起记忆注脚"
                className="flex h-8 w-8 cursor-pointer items-center justify-center text-[#8E9099] transition-colors hover:text-[#F4F1EA]"
              >
                <X className="h-4 w-4 stroke-[1.4]" />
              </button>
            </div>

            <div className="mt-5 space-y-3 text-[13px] leading-relaxed text-[#8E9099]">
              <div className="flex items-center justify-between text-[12px] tracking-[0.1em] text-[#565861] tabular-nums">
                <span>
                  {formatFullDate(currentItem.taken_at)} · {currentItem.width} ×{' '}
                  {currentItem.height}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    triggerFileDownload(
                      currentItem.orig_path || currentItem.preview_path,
                      `${currentItem.title.replace(/\s+/g, '_')}.webp`,
                    )
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 text-[#F4F1EA]/80 transition-colors hover:text-[#C9B38C]"
                >
                  <Download className="h-3.5 w-3.5 stroke-[1.4]" />
                  <span>下载无损原图</span>
                </button>
              </div>
              {currentItem.caption && (
                <p className="font-light text-[#F4F1EA]/80">{currentItem.caption}</p>
              )}

              {currentItem.character_ids && currentItem.character_ids.length > 0 && (
                <div className="pt-2">
                  <p className="mb-2 text-[11px] tracking-[0.18em] text-[#565861]">出镜结义</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {currentItem.character_ids.map((cid) => {
                      const ch = getCharacterById(cid)
                      if (!ch) return null
                      return (
                        <Link
                          key={cid}
                          to={`/members/${cid}`}
                          onClick={() => {
                            setDrawerOpen(false)
                            pswpRef.current?.close()
                          }}
                          className="inline-flex items-center gap-1.5 text-[12px] text-[#8E9099] transition-colors hover:text-[#F4F1EA]"
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: ch.theme_color }}
                          />
                          <span>{ch.name}</span>
                        </Link>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-8 flex min-h-0 flex-1 flex-col">
              <div className="mb-4 flex items-baseline justify-between">
                <span className="text-[11px] tracking-[0.2em] text-[#565861]">结义便签</span>
                <span className="text-[11px] text-[#565861] tabular-nums">
                  {currentNotes.length} 条留念
                </span>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto pr-1">
                {currentNotes.length === 0 ? (
                  <p className="py-8 text-[13px] font-light text-[#565861]">
                    尚无留念便签，选个身份留下第一句记忆吧。
                  </p>
                ) : (
                  currentNotes.map((note) => {
                    const author = getCharacterById(note.character_id)
                    return (
                      <div key={note.id} className="flex gap-3">
                        <span
                          className="mt-1.5 h-8 w-[1.5px] shrink-0 rounded-full"
                          style={{ backgroundColor: author?.theme_color ?? '#C9B38C' }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-[12px] tracking-[0.08em] text-[#F4F1EA]">
                              {author?.name ?? '结义成员'}
                              <span className="ml-2 text-[11px] text-[#565861]">
                                {author?.class_name}
                              </span>
                            </span>
                            <span className="text-[10px] text-[#565861] tabular-nums">
                              {formatFullDate(note.created_at.slice(0, 10))}
                            </span>
                          </div>
                          <p className="mt-1 text-[13px] leading-relaxed font-light text-[#8E9099]">
                            {note.content}
                          </p>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              <form onSubmit={handleSubmitNote} className="mt-6 pt-4">
                <div className="mb-3">
                  <p className="mb-2 text-[11px] tracking-[0.16em] text-[#565861]">
                    点选你的角色身份（免登录留言）
                  </p>
                  <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
                    {MOCK_CHARACTERS.map((char) => {
                      const active = char.id === selectedCharId
                      return (
                        <button
                          key={char.id}
                          type="button"
                          onClick={() => setSelectedCharId(char.id)}
                          className={`relative shrink-0 cursor-pointer pb-1 text-[12px] tracking-[0.06em] transition-colors ${
                            active ? 'text-[#F4F1EA]' : 'text-[#565861] hover:text-[#8E9099]'
                          }`}
                        >
                          {char.name}
                          {active && (
                            <span
                              className="absolute right-0 bottom-0 left-0 h-px"
                              style={{ backgroundColor: char.theme_color }}
                            />
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-3 border-b border-[#F4F1EA]/15 pb-2 focus-within:border-[#C9B38C]">
                  <input
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="写下一句此刻的吐槽或留念..."
                    maxLength={180}
                    className="w-full bg-transparent text-[13px] text-[#F4F1EA] placeholder-[#565861] outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!noteInput.trim()}
                    aria-label="发送便签"
                    className="cursor-pointer text-[#C9B38C] transition-opacity hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-25"
                  >
                    <Send className="h-3.5 w-3.5 stroke-[1.5]" />
                  </button>
                </div>
              </form>
            </div>
          </m.aside>
        )}
      </AnimatePresence>
    </>
  )
}

export function GalleryLightbox() {
  const lightboxOpen = useArchiveStore((s) => s.lightboxOpen)
  const lightboxItems = useArchiveStore((s) => s.lightboxItems)
  const lightboxIndex = useArchiveStore((s) => s.lightboxIndex)
  const closeLightbox = useArchiveStore((s) => s.closeLightbox)

  if (!lightboxOpen || lightboxItems.length === 0) return null

  const sessionKey = `${lightboxItems.map((i) => i.id).join('-')}:${lightboxIndex}`

  return (
    <LightboxSession
      key={sessionKey}
      items={lightboxItems}
      startIndex={lightboxIndex}
      onClose={closeLightbox}
    />
  )
}
