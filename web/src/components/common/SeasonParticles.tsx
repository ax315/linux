import { useEffect, useRef } from 'react'
import type { ParticleKind } from '@/types/archive'

interface SeasonParticlesProps {
  kind: ParticleKind
  enabled: boolean
}

interface Particle {
  x: number
  y: number
  r: number
  vx: number
  vy: number
  alpha: number
  phase: number
}

export function SeasonParticles({ kind, enabled }: SeasonParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!enabled || kind === 'none') return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let width = window.innerWidth
    let height = window.innerHeight

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const count = Math.min(28, Math.max(14, Math.floor(width / 58)))
    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: kind === 'petals' ? 1.8 + Math.random() * 2.2 : 1.0 + Math.random() * 1.8,
      vx: (Math.random() - 0.5) * 0.28,
      vy:
        kind === 'embers'
          ? -(0.22 + Math.random() * 0.42)
          : kind === 'fireflies'
            ? (Math.random() - 0.5) * 0.25
            : 0.25 + Math.random() * 0.45,
      alpha: 0.14 + Math.random() * 0.28,
      phase: Math.random() * Math.PI * 2,
    }))

    const colorMap: Record<Exclude<ParticleKind, 'none'>, string> = {
      snow: '244, 241, 234',
      petals: '228, 198, 190',
      embers: '226, 178, 118',
      fireflies: '204, 224, 174',
    }
    const rgb = colorMap[kind]

    const tick = (now: number) => {
      ctx.clearRect(0, 0, width, height)
      const t = now * 0.001
      for (const p of particles) {
        p.x += p.vx + Math.sin(t * 0.7 + p.phase) * 0.18
        p.y += p.vy

        if (p.y > height + 10) {
          p.y = -10
          p.x = Math.random() * width
        } else if (p.y < -10) {
          p.y = height + 10
          p.x = Math.random() * width
        }
        if (p.x > width + 10) p.x = -10
        if (p.x < -10) p.x = width + 10

        const shimmer =
          kind === 'fireflies' || kind === 'embers'
            ? 0.55 + 0.45 * Math.sin(t * 2.1 + p.phase)
            : 1
        ctx.fillStyle = `rgba(${rgb}, ${(p.alpha * shimmer).toFixed(3)})`
        ctx.beginPath()
        if (kind === 'petals') {
          ctx.ellipse(p.x, p.y, p.r * 1.4, p.r * 0.7, p.phase + t * 0.4, 0, Math.PI * 2)
        } else {
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        }
        ctx.fill()
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [kind, enabled])

  if (!enabled || kind === 'none') return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 h-full w-full"
    />
  )
}
