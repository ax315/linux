import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { m } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { ASSET_MANIFEST } from '@/mock/assetManifest'
import { useArchiveStore } from '@/stores/useArchiveStore'
import { GALLERY_EASE } from '@/utils/format'

export function GatePage() {
  const navigate = useNavigate()
  const settings = useArchiveStore((s) => s.settings)
  const unlockGate = useArchiveStore((s) => s.unlockGate)

  const [code, setCode] = useState('')
  const [error, setError] = useState(false)
  const [shakeKey, setShakeKey] = useState(0)
  const [exiting, setExiting] = useState(false)

  const bgUrl = ASSET_MANIFEST['hero-winter']?.url ?? '/mock/images/hero-winter.webp'

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim()) {
      setError(true)
      setShakeKey((k) => k + 1)
      return
    }
    const ok = unlockGate(code)
    if (ok) {
      setError(false)
      setExiting(true)
      window.setTimeout(() => {
        navigate('/', { replace: true })
      }, 480)
    } else {
      setError(true)
      setShakeKey((k) => k + 1)
    }
  }

  return (
    <m.div
      initial={{ opacity: 0 }}
      animate={{ opacity: exiting ? 0 : 1 }}
      transition={{ duration: 0.48, ease: GALLERY_EASE }}
      className="relative flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden bg-[#0B0C0E] px-6"
    >
      {/* Full-viewport heavily darkened & high-blur latest group portrait atmosphere */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={bgUrl}
          alt=""
          aria-hidden="true"
          className="h-full w-full scale-110 object-cover opacity-28 blur-2xl"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 70% 60% at 50% 42%, rgba(11,12,14,0.45) 0%, rgba(11,12,14,0.94) 82%, #0B0C0E 100%)',
          }}
        />
      </div>

      {/* Frameless centered typography & single 1px bottom-line input */}
      <m.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: exiting ? 0 : 1, y: exiting ? -10 : 0 }}
        transition={{ duration: 0.72, ease: GALLERY_EASE }}
        className="relative z-10 flex w-full max-w-md flex-col items-center text-center"
      >
        <h1 className="font-serif text-[44px] font-light tracking-[0.38em] text-[#F4F1EA] pl-[0.38em] md:text-[54px]">
          {settings.site_name}
        </h1>
        <p className="mt-5 font-serif text-[14px] font-light tracking-[0.22em] text-[#8E9099] md:text-[15px]">
          {settings.gate_epigraph}
        </p>

        <form onSubmit={handleSubmit} className="mt-16 w-full max-w-[300px]">
          <div
            key={shakeKey}
            className={`relative flex items-center border-b pb-2.5 transition-colors duration-300 ${
              error
                ? 'animate-gate-shake border-[#C76B6B]/80'
                : 'border-[#F4F1EA]/22 focus-within:border-[#C9B38C]'
            }`}
          >
            <input
              type="password"
              value={code}
              onChange={(e) => {
                setCode(e.target.value)
                if (error) setError(false)
              }}
              placeholder="输入结义暗号"
              autoFocus
              aria-label="输入结义暗号"
              className="w-full bg-transparent text-center text-[14px] tracking-[0.26em] text-[#F4F1EA] placeholder-[#565861] outline-none pl-6"
            />
            <button
              type="submit"
              aria-label="进入画廊"
              className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center text-[#8E9099] transition-colors duration-200 hover:text-[#C9B38C]"
            >
              <ArrowRight className="h-4 w-4 stroke-[1.3]" />
            </button>
          </div>

          <div className="mt-4 h-5 text-center">
            {error ? (
              <p className="text-[12px] tracking-[0.14em] text-[#D17B7B]/90">
                暗号未合，请再试一次（原型体验暗号：岁时）
              </p>
            ) : (
              <p className="text-[11px] tracking-[0.18em] text-[#565861]/75">
                原型体验暗号 · 岁时
              </p>
            )}
          </div>
        </form>
      </m.div>
    </m.div>
  )
}
