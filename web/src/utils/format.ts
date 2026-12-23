import type { Album } from '@/types/archive'

export const GALLERY_EASE = [0.22, 1, 0.36, 1] as const

export const CHINESE_MONTHS = [
  '壹月',
  '贰月',
  '叁月',
  '肆月',
  '伍月',
  '陆月',
  '柒月',
  '捌月',
  '玖月',
  '拾月',
  '拾壹月',
  '拾贰月',
] as const

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds))
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function formatYearMonth(dateStr: string): string {
  const [y, m] = dateStr.split('-')
  if (!y || !m) return dateStr
  return `${y}.${m}`
}

export function formatFullDate(dateStr: string): string {
  return dateStr.replaceAll('-', '.')
}

export function formatMediaStats(imageCount: number, videoCount: number): string {
  const parts: string[] = []
  if (imageCount > 0) parts.push(`${imageCount} 图`)
  if (videoCount > 0) parts.push(`${videoCount} 视频`)
  return parts.join(' ') || '珍藏'
}

/**
 * Find a prior-year album whose taken_at is within +/- 3 calendar days of today.
 */
export function findOnThisDayAlbum(albums: Album[], referenceDate = new Date()): Album | null {
  const currentYear = referenceDate.getFullYear()
  const refMonth = referenceDate.getMonth()
  const refDay = referenceDate.getDate()
  const refNormalized = Date.UTC(2024, refMonth, refDay) // leap-year safe month-day reference
  const threeDaysMs = 3 * 24 * 60 * 60 * 1000

  let best: { album: Album; diff: number } | null = null

  for (const album of albums) {
    const parts = album.taken_at.split('-').map(Number)
    if (parts.length < 3) continue
    const [y, m, d] = parts
    if (!y || y >= currentYear) continue
    const cand = Date.UTC(2024, m - 1, d)
    let diff = Math.abs(cand - refNormalized)
    // Handle year boundary (Dec 30 <-> Jan 2)
    const yearMs = 366 * 24 * 60 * 60 * 1000
    diff = Math.min(diff, yearMs - diff)
    if (diff <= threeDaysMs && (!best || diff < best.diff)) {
      best = { album, diff }
    }
  }
  return best?.album ?? null
}

export function triggerFileDownload(url: string, filename: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
}
