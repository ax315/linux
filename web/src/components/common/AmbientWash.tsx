import { useArchiveStore } from '@/stores/useArchiveStore'

/**
 * Projects an ultra-restrained (<= 8% opacity) radial glow from the current album/calendar/member accent_color
 * onto the continuous #0B0C0E canvas without ever breaking surface unity.
 */
export function AmbientWash() {
  const ambientAccent = useArchiveStore((s) => s.ambientAccent)

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[72vh] transition-opacity duration-1000 ease-out"
      style={{
        opacity: ambientAccent ? 0.08 : 0,
        background: ambientAccent
          ? `radial-gradient(ellipse 78% 60% at 50% -6%, ${ambientAccent} 0%, transparent 74%)`
          : 'none',
      }}
    />
  )
}
