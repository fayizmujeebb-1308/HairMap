import { THEMES, normalizeTheme } from './themes'
import type { JournalSummary } from './prepared-result'

export async function buildJournalShareCard(summary: JournalSummary, theme: unknown, collage?: Blob): Promise<File> {
  const palette = THEMES.find(item => item.id === normalizeTheme(theme))!
  const canvas = document.createElement('canvas')
  canvas.width = 1080; canvas.height = collage ? 1440 : 1080
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This device could not create a share card.')
  ctx.fillStyle = palette.preview; ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = palette.accent; ctx.font = '600 34px sans-serif'; ctx.fillText('HairMap', 64, 88)
  ctx.fillStyle = palette.text; ctx.font = '600 60px sans-serif'; ctx.fillText('My haircare journal', 64, 194)
  ctx.font = '28px sans-serif'; ctx.fillText('A little consistency. A clearer record.', 64, 246)
  if (collage) {
    const image = await createImageBitmap(collage)
    try {
      const scale = Math.min(952 / image.width, 700 / image.height)
      ctx.drawImage(image, 64 + (952 - image.width * scale) / 2, 292, image.width * scale, image.height * scale)
    } finally { image.close() }
  }
  const y = collage ? 1092 : 450
  const stats = [[summary.photoCount, 'photos recorded'], [summary.daysCovered, 'days covered'], [summary.angleCount, 'angles recorded']] as const
  stats.forEach(([value, label], index) => {
    const x = 64 + index * 324
    ctx.fillStyle = palette.accent; ctx.font = '600 70px sans-serif'; ctx.fillText(String(value), x, y)
    ctx.fillStyle = palette.text; ctx.font = '24px sans-serif'; ctx.fillText(label, x, y + 48)
  })
  ctx.fillStyle = palette.text; ctx.font = '25px sans-serif'; ctx.fillText('Photos. Routines. Your journey, together.', 64, canvas.height - 176)
  ctx.fillStyle = palette.accent; ctx.font = '600 30px sans-serif'; ctx.fillText('hair-map.vercel.app', 64, canvas.height - 118)
  ctx.fillStyle = palette.text; ctx.font = '20px sans-serif'; ctx.fillText('Personal tracking records · Not a measure of hair growth', 64, canvas.height - 62)
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', .9))
  if (!blob) throw new Error('The share card could not be created. Please try again.')
  return new File([blob], 'hairmap-journal-card.jpg', { type: 'image/jpeg' })
}

export async function shareJournalCard(file: File): Promise<'shared' | 'unsupported' | 'cancelled'> {
  if (!navigator.share || !navigator.canShare?.({ files: [file] })) return 'unsupported'
  try {
    await navigator.share({ files: [file], title: 'My HairMap journal', text: 'My haircare journal, made with HairMap. https://hair-map.vercel.app' })
    return 'shared'
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') return 'cancelled'
    throw new Error('Sharing could not open. You can save the card instead.')
  }
}
