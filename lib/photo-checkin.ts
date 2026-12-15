import type { PhotoOverview } from './photo-overview'
import { calendarDay, shiftDay } from './calendar'

export const CHECKIN_ANGLES = ['front', 'top', 'crown', 'hairline', 'left', 'right'] as const

function recordedDay(value: string | null, timezone: string): string | null {
  if (!value || !Number.isFinite(Date.parse(value))) return null
  return calendarDay(value, timezone)
}

// Dates describe saved records, not an inferred capture time or a hair-growth score.
export function photoCheckin(photos: PhotoOverview[], cadence: string | null, today: string, timezone: string) {
  const angles = CHECKIN_ANGLES.map(angle => {
    const record = photos.find(photo => photo.angle === angle)
    const first = recordedDay(record?.first.taken_at ?? null, timezone)
    const latest = recordedDay(record?.latest.taken_at ?? null, timezone)
    const comparable = !!record && record.first.id !== record.latest.id && !!first && !!latest && first < latest && latest <= today
    let next: string | null = null
    if (latest && latest <= today) {
      if (cadence === 'Every week') next = shiftDay(latest, 7)
      if (cadence === 'Every two weeks') next = shiftDay(latest, 14)
      if (cadence === 'Every month') {
        const [year, month, day] = latest.split('-').map(Number)
        const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
        next = new Date(Date.UTC(year, month, Math.min(day, last))).toISOString().slice(0, 10)
      }
    }
    return { angle, missing: !record, first, latest, comparable, next, due: !!next && next <= today }
  })
  return { angles, missing: angles.filter(a => a.missing), due: angles.filter(a => a.due), comparable: angles.filter(a => a.comparable) }
}
