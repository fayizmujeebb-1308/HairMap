import type { PhotoOverview } from '@/lib/photo-overview'

// At most fourteen first/latest candidates, never a full private photo history.
export function selectAnalysisPhotos(overview: PhotoOverview[]) {
  const unique = new Map<string, PhotoOverview['first'] & { angle: string }>()
  for (const range of overview) for (const photo of [range.first, range.latest]) {
    if (!unique.has(photo.id)) unique.set(photo.id, { ...photo, angle: range.angle })
  }
  const photos = Array.from(unique.values()).sort((a, b) => {
    const first = a.taken_at === null ? Infinity : Date.parse(a.taken_at)
    const second = b.taken_at === null ? Infinity : Date.parse(b.taken_at)
    return (first - second || a.id.localeCompare(b.id))
  })
  if (photos.length <= 6) return photos
  return Array.from({ length: 6 }, (_, index) => photos[Math.round(index * (photos.length - 1) / 5)])
}
