// Use stable ordering in the callback. Query errors must not look like an empty
// or complete history. Pages can show their retry boundary instead.
export async function readAllRows<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = []
  const size = 500
  for (let offset = 0; offset < 100000; offset += size) {
    const { data, error } = await page(offset, offset + size - 1)
    if (error || !data) throw new Error('Your history could not be loaded. Please try again.')
    rows.push(...data)
    if (data.length < size) return rows
  }
  throw new Error('This history is too large to display at once. Please contact support.')
}

export type PhotoHistoryRow = { id: string; taken_at: string; angle: string; storage_path: string }

export function photoHistoryRanges(photos: PhotoHistoryRow[]) {
  const ranges: Record<string, { first: PhotoHistoryRow; latest: PhotoHistoryRow; count: number }> = Object.create(null)
  for (const photo of photos) {
    const range = ranges[photo.angle]
    if (!range) { ranges[photo.angle] = { first: photo, latest: photo, count: 1 }; continue }
    range.count++
    if (Date.parse(photo.taken_at) < Date.parse(range.first.taken_at)) range.first = photo
    if (Date.parse(photo.taken_at) > Date.parse(range.latest.taken_at)) range.latest = photo
  }
  return ranges
}
