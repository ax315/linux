import { thumbHashToDataURL } from 'thumbhash'

const decodedCache = new Map<string, string>()

export function decodeThumbHashToDataURL(base64?: string): string | undefined {
  if (!base64) return undefined
  const cached = decodedCache.get(base64)
  if (cached) return cached
  try {
    const binary = atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i)
    }
    const dataUrl = thumbHashToDataURL(bytes)
    decodedCache.set(base64, dataUrl)
    return dataUrl
  } catch {
    return undefined
  }
}
