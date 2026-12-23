import { useEffect, useState } from 'react'
import { CalendarDays, Compass, Film, Images, Layers, Menu, Users, X } from 'lucide-react'
import { AnimatePresence, m } from 'motion/react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AmbientWash } from '@/components/common/AmbientWash'
import { CinemaVideoModal } from '@/components/gallery/CinemaVideoModal'
import { GalleryLightbox } from '@/components/gallery/GalleryLightbox'
import { useArchiveStore } from '@/stores/useArchiveStore'
import { GALLERY_EASE } from '@/utils/format'
import { AudioMicroControl } from './AudioMicroControl'

const DESKTOP_NAV = [
  { label: '总览', to: '/' },
  { label: '合照', to: '/albums' },
  { label: '卡册', to: '/cards' },
  { label: '月历', to: '/calendar' },
  { label: '动影', to: '/motion' },
  { label: '成员', to: '/members' },
] as const

const MOBILE_BOTTOM_NAV = [
  { label: '总览', to: '/', icon: Compass },
  { label: '合照', to: '/albums', icon: Images },
  { label: '卡册', to: '/cards', icon: Layers },
  { label: '成员', to: '/members', icon: Users },
] as const

const MOBILE_MORE_LINKS = [
  { label: '光阴月历', to: '/calendar', icon: CalendarDays },
  { label: '动影集', to: '/motion', icon: Film },
  { label: '日常留影', to: '/moments', icon: Images },
] as const

function isRouteActive(pathname: string, to: string): boolean {
  if (to === '/') return pathname === '/'
  return pathname === to || pathname.startsWith(`${to}/`)
}

export function GlobalShell() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const siteName = useArchiveStore((s) => s.settings.site_name)
  const lockGateForPreview = useArchiveStore((s) => s.lockGateForPreview)

  const [scrolled, setScrolled] = useState(false)
  const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null)
  const mobileMenuOpen = menuOpenPath === pathname

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Scroll to top on navigation
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])

  const isCalendarPage = pathname === '/calendar'

  return (
    <div className="relative min-h-dvh bg-[#0B0C0E] text-[#F4F1EA]">
      <AmbientWash />

      {/* Top transparent floating navigation (64px, zero border, soft feather on scroll) */}
      <header
        className="fixed inset-x-0 top-0 z-40 h-16 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          background: scrolled
            ? 'linear-gradient(to bottom, rgba(11,12,14,0.92) 0%, rgba(11,12,14,0.52) 62%, transparent 100%)'
            : 'linear-gradient(to bottom, rgba(11,12,14,0.48) 0%, transparent 100%)',
        }}
      >
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-6 md:px-12">
          {/* Left: slender serif brand mark */}
          <Link
            to="/"
            className="font-serif text-[20px] font-light tracking-[0.26em] text-[#F4F1EA] transition-opacity duration-200 hover:opacity-80"
          >
            {siteName}
          </Link>

          {/* Center: Desktop pure-text spacious navigation (no dots, no borders) */}
          <nav aria-label="主导航" className="hidden items-center gap-10 md:flex">
            {DESKTOP_NAV.map((item) => {
              const active =
                isRouteActive(pathname, item.to) ||
                (item.to === '/motion' && pathname === '/moments')
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative py-1.5 text-[13px] tracking-[0.14em] transition-colors duration-200 ${
                    active ? 'text-[#F4F1EA]' : 'text-[#8E9099] hover:text-[#F4F1EA]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <m.span
                      layoutId="desktop-nav-underline"
                      transition={{ duration: 0.34, ease: GALLERY_EASE }}
                      className="absolute right-0.5 -bottom-0.5 left-0.5 h-px bg-[#C9B38C]"
                    />
                  )}
                </Link>
              )
            })}
          </nav>

          {/* Right: Desktop audio micro-control */}
          <div className="hidden md:flex md:items-center">
            <AudioMicroControl />
          </div>

          {/* Right: Mobile audio icon + slide-down text menu */}
          <div className="flex items-center gap-3 md:hidden">
            <AudioMicroControl compact />
            <button
              type="button"
              onClick={() => setMenuOpenPath((prev) => (prev === pathname ? null : pathname))}
              aria-label="更多展厅菜单"
              className="flex h-8 w-8 cursor-pointer items-center justify-center text-[#F4F1EA]/80"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4 stroke-[1.4]" />
              ) : (
                <Menu className="h-4 w-4 stroke-[1.4]" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile frameless translucent dropdown for secondary exhibitions */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <m.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: GALLERY_EASE }}
              className="bg-[#0B0C0E]/95 px-6 pt-3 pb-7 backdrop-blur-xl md:hidden"
            >
              <div className="flex flex-col gap-4">
                {MOBILE_MORE_LINKS.map((item) => {
                  const Icon = item.icon
                  const active = isRouteActive(pathname, item.to)
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`flex items-center gap-3 py-1 text-[14px] tracking-[0.14em] ${
                        active ? 'text-[#C9B38C]' : 'text-[#8E9099]'
                      }`}
                    >
                      <Icon className="h-4 w-4 stroke-[1.3]" />
                      <span>{item.label}</span>
                    </Link>
                  )
                })}
                <button
                  type="button"
                  onClick={() => {
                    lockGateForPreview()
                    navigate('/gate')
                  }}
                  className="pt-2 text-left text-[12px] tracking-[0.16em] text-[#565861]"
                >
                  预览暗号门禁页 →
                </button>
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Exhibition Canvas (no z-index stacking trap so page modals layer above header) */}
      <main className="relative min-h-dvh">
        <Outlet />
      </main>

      {/* Quiet Archival Footer (hidden on full-viewport Calendar exhibition) */}
      {!isCalendarPage && (
        <footer className="relative z-10 mx-auto mt-28 max-w-[1440px] px-6 pb-28 md:px-12 md:pb-16">
          <div className="flex flex-col items-start justify-between gap-6 pt-12 text-[12px] tracking-[0.12em] text-[#565861] sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <span className="font-serif text-[14px] font-light tracking-[0.26em] text-[#8E9099]">
                岁时 · ARCHIVE
              </span>
              <span className="hidden sm:inline">四季岁时编年史 · 结义私有纪念画廊</span>
            </div>

            <div className="flex flex-wrap items-center gap-7">
              <Link
                to="/moments"
                className="transition-colors duration-200 hover:text-[#F4F1EA]"
              >
                日常留影
              </Link>
              <Link
                to="/motion"
                className="transition-colors duration-200 hover:text-[#F4F1EA]"
              >
                动影集
              </Link>
              <button
                type="button"
                onClick={() => {
                  lockGateForPreview()
                  navigate('/gate')
                }}
                className="cursor-pointer transition-colors duration-200 hover:text-[#C9B38C]"
              >
                暗号门禁预览
              </button>
            </div>
          </div>
        </footer>
      )}

      {/* Mobile bottom frameless hairline navigation */}
      <nav
        aria-label="移动端底部导航"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 flex items-center justify-around pt-3 md:hidden"
        style={{
          background:
            'linear-gradient(to top, rgba(11,12,14,0.96) 52%, rgba(11,12,14,0.7) 82%, transparent 100%)',
        }}
      >
        {MOBILE_BOTTOM_NAV.map((item) => {
          const Icon = item.icon
          const active = isRouteActive(pathname, item.to)
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`relative flex flex-col items-center gap-1 px-4 py-1 text-[10px] tracking-[0.14em] transition-colors ${
                active ? 'text-[#F4F1EA]' : 'text-[#565861]'
              }`}
            >
              <Icon className="h-[18px] w-[18px] stroke-[1.35]" />
              <span>{item.label}</span>
              {active && (
                <span className="absolute -bottom-0.5 h-px w-4 bg-[#C9B38C]" />
              )}
            </Link>
          )
        })}
      </nav>

      {/* Global Overlays */}
      <CinemaVideoModal />
      <GalleryLightbox />
    </div>
  )
}
