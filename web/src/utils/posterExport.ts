import type { Character, MediaItem } from '@/types/archive'
import { formatFullDate } from './format'

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('无法加载卡面原图'))
    img.src = src
  })
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function wrapChineseLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const lines: string[] = []
  let current = ''
  for (const ch of text) {
    const candidate = current + ch
    if (ctx.measureText(candidate).width > maxWidth && current.length > 0) {
      lines.push(current)
      current = ch
      if (lines.length === maxLines - 1) break
    } else {
      current = candidate
    }
  }
  if (current) lines.push(current)
  return lines.slice(0, maxLines)
}

/**
 * Render a 1080x1920 (9:16) darkroom exhibition share poster via HTML5 Canvas
 * and immediately trigger PNG download.
 */
export async function exportCollectorPoster(
  card: MediaItem,
  character?: Character,
): Promise<void> {
  const W = 1080
  const H = 1920
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D 上下文不可用')

  // Wait for custom fonts if available
  if ('fonts' in document) {
    try {
      await document.fonts.ready
    } catch {
      // Fallback to system serif seamlessly
    }
  }

  // 1. Deep obsidian base canvas
  ctx.fillStyle = '#0B0C0E'
  ctx.fillRect(0, 0, W, H)

  // 2. Subtle ambient top wash (<= 8% opacity) from character sect color
  const accent = character?.theme_color ?? card.extra_meta.accent_color ?? '#C9B38C'
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.16, 40, W * 0.5, H * 0.25, W * 0.85)
  glow.addColorStop(0, `${accent}16`) // ~8.5% hex alpha
  glow.addColorStop(1, 'rgba(11, 12, 14, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  // 3. Top whisper colophon
  ctx.fillStyle = 'rgba(244, 241, 234, 0.45)'
  ctx.font = '300 26px "Noto Serif SC", "Songti SC", serif'
  ctx.textAlign = 'left'
  ctx.fillText('岁时 · 典藏', 96, 124)

  ctx.fillStyle = 'rgba(142, 144, 153, 0.55)'
  ctx.font = '400 22px "Inter Variable", Inter, sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText(formatFullDate(card.taken_at), W - 96, 124)

  // 4. Centered 2:3 collector artwork (borderless, subtle 8px radius, feathered bottom melt)
  const img = await loadImage(card.orig_path || card.preview_path)
  const frameX = 96
  const frameY = 176
  const frameW = W - 192 // 888
  const frameH = Math.round(frameW * 1.42) // ~1260

  ctx.save()
  drawRoundedRectPath(ctx, frameX, frameY, frameW, frameH, 8)
  ctx.clip()

  // Object-cover fit preserving aspect ratio
  const imgRatio = img.naturalWidth / img.naturalHeight
  const boxRatio = frameW / frameH
  let drawW = frameW
  let drawH = frameH
  let drawX = frameX
  let drawY = frameY
  if (imgRatio > boxRatio) {
    drawW = frameH * imgRatio
    drawX = frameX - (drawW - frameW) / 2
  } else {
    drawH = frameW / imgRatio
    drawY = frameY - (drawH - frameH) * 0.22
  }
  ctx.drawImage(img, drawX, drawY, drawW, drawH)

  // Bottom seamless feather gradient into #0B0C0E
  const melt = ctx.createLinearGradient(0, frameY + frameH * 0.72, 0, frameY + frameH)
  melt.addColorStop(0, 'rgba(11, 12, 14, 0)')
  melt.addColorStop(0.65, 'rgba(11, 12, 14, 0.58)')
  melt.addColorStop(1, 'rgba(11, 12, 14, 0.98)')
  ctx.fillStyle = melt
  ctx.fillRect(frameX, frameY + frameH * 0.7, frameW, frameH * 0.32)
  ctx.restore()

  // 5. Exhibition metadata block beneath artwork
  const infoY = frameY + frameH + 68

  // 2px vertical sect color hairline
  ctx.fillStyle = accent
  ctx.fillRect(96, infoY - 34, 4, 88)

  // Character name + sect
  ctx.textAlign = 'left'
  ctx.fillStyle = '#F4F1EA'
  ctx.font = '300 54px "Noto Serif SC", "Songti SC", serif'
  ctx.fillText(character?.name ?? card.title, 124, infoY + 12)

  ctx.fillStyle = '#8E9099'
  ctx.font = '400 26px "Inter Variable", Inter, sans-serif'
  const metaSub = [character?.class_name, card.extra_meta.card_theme || card.title]
    .filter(Boolean)
    .join('  ·  ')
  ctx.fillText(metaSub, 124, infoY + 56)

  // Poetic inscription
  const quote = card.extra_meta.card_quote || card.caption
  if (quote) {
    ctx.fillStyle = 'rgba(244, 241, 234, 0.72)'
    ctx.font = '300 30px "Noto Serif SC", "Songti SC", serif'
    const lines = wrapChineseLines(ctx, quote, W - 220, 2)
    lines.forEach((line, idx) => {
      ctx.fillText(line, 96, infoY + 132 + idx * 46)
    })
  }

  // Outfit note
  if (card.extra_meta.card_outfit) {
    ctx.fillStyle = '#565861'
    ctx.font = '400 22px "Inter Variable", Inter, sans-serif'
    ctx.fillText(`穿搭 · ${card.extra_meta.card_outfit}`, 96, H - 156)
  }

  // Champagne hairline & bottom archival colophon
  ctx.fillStyle = 'rgba(201, 179, 140, 0.45)'
  ctx.fillRect(96, H - 114, 48, 2)

  ctx.fillStyle = 'rgba(142, 144, 153, 0.55)'
  ctx.font = '400 20px "Inter Variable", Inter, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('SUISHI ARCHIVE  ·  四季岁时编年史', 96, H - 74)

  ctx.textAlign = 'right'
  ctx.fillText('PRIVATE COLLECTION', W - 96, H - 74)

  // Trigger download
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png', 0.96))
  if (!blob) throw new Error('海报导出失败')
  const objectUrl = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = objectUrl
  const safeName = `${character?.name ?? '岁时'}-${card.title}-9x16.png`.replace(/\s+/g, '_')
  a.download = safeName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500)
}
